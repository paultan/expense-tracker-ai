'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { generateId } from '@/lib/storage';
import { monthKey, toDateKey } from '@/lib/format';
import { INTEGRATIONS, INTEGRATION_ORDER, destinationName, isIntegration } from '@/lib/cloud/integrations';
import { FORMATS, byteLength, renderReport } from '@/lib/cloud/render';
import { nextRun } from '@/lib/cloud/schedule';
import { TEMPLATES, buildReport } from '@/lib/cloud/templates';
import type {
  Connection,
  DestinationId,
  HistoryEntry,
  IntegrationId,
  Job,
  JobSpec,
  Schedule,
  ShareEntry,
  TemplateId,
  TemplateParams,
} from '@/lib/cloud/types';
import { useExpenses } from './ExpensesContext';
import { useToast } from './ToastContext';

const STORAGE_KEY = 'expense-tracker.cloud.v1';
const HISTORY_LIMIT = 100;
const SHARES_LIMIT = 50;

export interface CloudState {
  connections: Partial<Record<IntegrationId, Connection>>;
  schedules: Schedule[];
  history: HistoryEntry[];
  shares: ShareEntry[];
  lastBackupAt: string | null;
}

const EMPTY: CloudState = { connections: {}, schedules: [], history: [], shares: [], lastBackupAt: null };

function loadState(): CloudState {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return EMPTY;
    return {
      connections: raw.connections ?? {},
      schedules: Array.isArray(raw.schedules) ? raw.schedules : [],
      history: Array.isArray(raw.history) ? raw.history : [],
      shares: Array.isArray(raw.shares) ? raw.shares : [],
      lastBackupAt: typeof raw.lastBackupAt === 'string' ? raw.lastBackupAt : null,
    };
  } catch {
    return EMPTY;
  }
}

export type SyncStatus = 'never' | 'synced' | 'stale' | 'syncing' | 'error';

export interface SyncInfo {
  status: SyncStatus;
  lastBackupAt: string | null;
  /** Expenses added or edited since the last off-device backup. */
  pendingChanges: number;
  backupTarget: Connection | null;
}

export type ScheduleDraft = Pick<Schedule, 'name' | 'templateId' | 'format' | 'destination' | 'rule' | 'enabled' | 'recipients'> & { id?: string };

interface CloudContextValue {
  state: CloudState;
  hydrated: boolean;
  jobs: Job[];
  sync: SyncInfo;
  connect: (id: IntegrationId, account: string) => void;
  disconnect: (id: IntegrationId) => void;
  runExport: (spec: JobSpec) => Promise<HistoryEntry | null>;
  backupNow: () => boolean;
  saveSchedule: (draft: ScheduleDraft) => Schedule;
  deleteSchedule: (id: string) => void;
  setScheduleEnabled: (id: string, enabled: boolean) => void;
  runScheduleNow: (id: string) => void;
  addShare: (entry: ShareEntry, spec: JobSpec, sizeBytes: number, recordCount: number) => void;
  removeShare: (id: string) => void;
  clearHistory: () => void;
  dismissJob: (id: string) => void;
}

const CloudContext = createContext<CloudContextValue | null>(null);

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Parameters a scheduled run uses: monthly reports cover the previous full month. */
export function scheduledParams(templateId: TemplateId, now: Date): TemplateParams {
  if (templateId === 'monthly-summary') return { month: monthKey(toDateKey(new Date(now.getFullYear(), now.getMonth() - 1, 1))) };
  if (templateId === 'tax-report') return { year: now.getFullYear() };
  return {};
}

export function destinationLabel(d: DestinationId, connections: CloudState['connections']): string {
  if (isIntegration(d)) {
    const c = connections[d];
    return c ? `${INTEGRATIONS[d].name} › ${c.target}` : INTEGRATIONS[d].name;
  }
  return destinationName(d);
}

export function CloudProvider({ children }: { children: ReactNode }) {
  const { expenses, isLoaded } = useExpenses();
  const { toast } = useToast();
  const [state, setState] = useState<CloudState>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const stateRef = useRef(state);
  const expensesRef = useRef(expenses);
  expensesRef.current = expenses;

  // ── Persistence (client-only, synced across tabs) ────────────────────────
  useEffect(() => {
    const s = loadState();
    stateRef.current = s;
    setState(s);
    setHydrated(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next = loadState();
      stateRef.current = next;
      setState(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const update = useCallback((fn: (s: CloudState) => CloudState) => {
    const next = fn(stateRef.current);
    stateRef.current = next;
    setState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (err) {
      console.error('Could not persist cloud state', err);
    }
  }, []);

  // ── Jobs ─────────────────────────────────────────────────────────────────
  const patchJob = useCallback((id: string, patch: Partial<Job>) => {
    setJobs((list) => list.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }, []);

  const dismissJob = useCallback((id: string) => setJobs((list) => list.filter((j) => j.id !== id)), []);

  /** Animates progress between two points so long-running stages feel alive. */
  const animate = useCallback(
    async (id: string, stage: string, from: number, to: number, ms: number) => {
      patchJob(id, { stage, progress: from });
      const steps = Math.max(1, Math.round(ms / 120));
      for (let i = 1; i <= steps; i++) {
        await sleep(ms / steps);
        patchJob(id, { progress: from + ((to - from) * i) / steps });
      }
    },
    [patchJob],
  );

  const runExport = useCallback(
    async (spec: JobSpec): Promise<HistoryEntry | null> => {
      const id = generateId();
      const def = TEMPLATES[spec.templateId];
      const label = destinationLabel(spec.destination, stateRef.current.connections);
      setJobs((list) => [
        ...list,
        { id, spec, title: def.name, destinationLabel: label, stage: 'Queued', progress: 0, status: 'running', startedAt: Date.now() },
      ]);

      let model = null;
      let fileName = '';
      let sizeBytes = 0;
      try {
        if (isIntegration(spec.destination) && !stateRef.current.connections[spec.destination]) {
          throw new Error(`${INTEGRATIONS[spec.destination].name} is not connected.`);
        }
        await animate(id, 'Collecting expenses', 0, 0.12, 300);
        model = buildReport(spec.templateId, expensesRef.current, spec.params);
        patchJob(id, { title: `${model.title} · ${model.period}` });
        await animate(id, `Rendering ${FORMATS[spec.format].label}`, 0.12, 0.25, 300);
        const file = renderReport(model, spec.format);
        fileName = spec.sheet?.name ?? file.fileName;
        sizeBytes = byteLength(file.content);

        switch (spec.destination) {
          case 'download': {
            const url = URL.createObjectURL(new Blob([file.content], { type: file.mimeType }));
            const a = Object.assign(document.createElement('a'), { href: url, download: file.fileName });
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            await animate(id, 'Saved to Downloads', 0.25, 1, 200);
            break;
          }
          case 'email':
            await animate(id, `Sending to ${spec.email?.to.length ?? 0} recipient(s)`, 0.25, 1, 1400);
            break;
          case 'google-sheets':
            await animate(id, 'Creating spreadsheet', 0.25, 0.45, 700);
            await animate(id, `Writing ${model.recordCount} rows`, 0.45, 0.85, 900);
            await animate(id, 'Applying formatting', 0.85, 1, 500);
            break;
          default: {
            const name = isIntegration(spec.destination) ? INTEGRATIONS[spec.destination].name : 'cloud';
            const ms = Math.min(2600, 900 + sizeBytes / 20);
            await animate(id, `Uploading to ${name}`, 0.25, 1, ms);
          }
        }
        patchJob(id, { status: 'done', progress: 1, stage: spec.destination === 'download' ? 'Downloaded' : 'Delivered' });
        setTimeout(() => dismissJob(id), 7000);

        const entry: HistoryEntry = {
          id,
          at: new Date().toISOString(),
          title: model.title,
          period: model.period,
          spec,
          destinationLabel: label,
          status: 'success',
          sizeBytes,
          recordCount: model.recordCount,
          fileName,
        };
        const isBackup = isIntegration(spec.destination) && INTEGRATIONS[spec.destination].isBackup;
        update((s) => ({
          ...s,
          history: [entry, ...s.history].slice(0, HISTORY_LIMIT),
          lastBackupAt: isBackup ? entry.at : s.lastBackupAt,
          schedules: spec.scheduleId
            ? s.schedules.map((x) => (x.id === spec.scheduleId ? { ...x, lastRunAt: entry.at, lastStatus: 'success' } : x))
            : s.schedules,
        }));
        const prefix = spec.trigger === 'schedule' ? 'Scheduled export: ' : '';
        if (spec.destination === 'download') toast(`${prefix}Downloaded ${file.fileName}`);
        else if (spec.destination === 'email') toast(`${prefix}Emailed ${model.title} to ${spec.email?.to.join(', ')} (simulated)`);
        else toast(`${prefix}${model.title} delivered to ${destinationName(spec.destination)} (simulated)`);
        return entry;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Export failed.';
        patchJob(id, { status: 'failed', stage: 'Failed', error: message });
        const entry: HistoryEntry = {
          id,
          at: new Date().toISOString(),
          title: model?.title ?? def.name,
          period: model?.period ?? '',
          spec,
          destinationLabel: label,
          status: 'failed',
          sizeBytes,
          recordCount: model?.recordCount ?? 0,
          fileName,
          error: message,
        };
        update((s) => ({
          ...s,
          history: [entry, ...s.history].slice(0, HISTORY_LIMIT),
          schedules: spec.scheduleId
            ? s.schedules.map((x) => (x.id === spec.scheduleId ? { ...x, lastRunAt: entry.at, lastStatus: 'failed' } : x))
            : s.schedules,
        }));
        toast(`${def.name} export failed: ${message}`, { kind: 'error' });
        return null;
      }
    },
    [animate, dismissJob, patchJob, toast, update],
  );

  // ── Scheduler: runs due schedules while any tab is open; one tab at a time ──
  useEffect(() => {
    if (!hydrated || !isLoaded) return;
    const tick = () => {
      const work = async () => {
        const now = new Date();
        // Re-read storage so another tab's claim is respected.
        const fresh = loadState();
        const due = fresh.schedules.filter((s) => s.enabled && new Date(s.nextRunAt) <= now);
        if (!due.length) return;
        stateRef.current = fresh;
        // Claim the runs by advancing nextRunAt before doing any work (missed runs collapse into one).
        update((s) => ({
          ...s,
          schedules: s.schedules.map((x) => (due.some((d) => d.id === x.id) ? { ...x, nextRunAt: nextRun(x.rule, now).toISOString() } : x)),
        }));
        for (const s of due) {
          void runExport({
            templateId: s.templateId,
            params: scheduledParams(s.templateId, now),
            format: s.format,
            destination: s.destination,
            trigger: 'schedule',
            scheduleId: s.id,
            email: s.destination === 'email' ? { to: s.recipients ?? [], subject: `${s.name}`, message: 'Your scheduled report is attached.' } : undefined,
          });
        }
      };
      const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
      if (locks) void locks.request('expense-tracker-scheduler', { ifAvailable: true }, async (lock) => (lock ? work() : undefined));
      else void work();
    };
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, [hydrated, isLoaded, runExport, update]);

  // ── Connections ──────────────────────────────────────────────────────────
  const connect = useCallback(
    (id: IntegrationId, account: string) =>
      update((s) => ({
        ...s,
        connections: { ...s.connections, [id]: { id, account, connectedAt: new Date().toISOString(), target: INTEGRATIONS[id].defaultTarget } },
      })),
    [update],
  );
  const disconnect = useCallback(
    (id: IntegrationId) =>
      update((s) => {
        const connections = { ...s.connections };
        delete connections[id];
        return { ...s, connections };
      }),
    [update],
  );

  const backupTarget = useMemo(
    () => INTEGRATION_ORDER.filter((i) => INTEGRATIONS[i].isBackup && i !== 'google-sheets').map((i) => state.connections[i]).find(Boolean) ?? null,
    [state.connections],
  );

  const backupNow = useCallback(() => {
    if (!backupTarget) return false;
    void runExport({ templateId: 'full-ledger', params: {}, format: 'json', destination: backupTarget.id, trigger: 'backup' });
    return true;
  }, [backupTarget, runExport]);

  // ── Schedules ────────────────────────────────────────────────────────────
  const saveSchedule = useCallback(
    ({ id: draftId, ...fields }: ScheduleDraft): Schedule => {
      const existing = draftId ? stateRef.current.schedules.find((s) => s.id === draftId) : undefined;
      // Spread the draft first so an undefined `id` can never overwrite the generated one.
      const schedule: Schedule = {
        ...fields,
        id: existing?.id ?? generateId(),
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        lastRunAt: existing?.lastRunAt ?? null,
        lastStatus: existing?.lastStatus ?? null,
        nextRunAt: nextRun(fields.rule, new Date()).toISOString(),
      };
      update((s) => ({
        ...s,
        schedules: existing ? s.schedules.map((x) => (x.id === schedule.id ? schedule : x)) : [...s.schedules, schedule],
      }));
      return schedule;
    },
    [update],
  );
  const deleteSchedule = useCallback((id: string) => update((s) => ({ ...s, schedules: s.schedules.filter((x) => x.id !== id) })), [update]);
  const setScheduleEnabled = useCallback(
    (id: string, enabled: boolean) =>
      update((s) => ({
        ...s,
        schedules: s.schedules.map((x) => (x.id === id ? { ...x, enabled, nextRunAt: enabled ? nextRun(x.rule, new Date()).toISOString() : x.nextRunAt } : x)),
      })),
    [update],
  );
  const runScheduleNow = useCallback(
    (id: string) => {
      const s = stateRef.current.schedules.find((x) => x.id === id);
      if (!s) return;
      void runExport({
        templateId: s.templateId,
        params: scheduledParams(s.templateId, new Date()),
        format: s.format,
        destination: s.destination,
        trigger: 'schedule',
        scheduleId: s.id,
        email: s.destination === 'email' ? { to: s.recipients ?? [], subject: s.name, message: 'Your scheduled report is attached.' } : undefined,
      });
    },
    [runExport],
  );

  // ── Shares & history ─────────────────────────────────────────────────────
  const addShare = useCallback(
    (entry: ShareEntry, spec: JobSpec, sizeBytes: number, recordCount: number) =>
      update((s) => ({
        ...s,
        shares: [entry, ...s.shares].slice(0, SHARES_LIMIT),
        history: [
          {
            id: entry.id,
            at: entry.createdAt,
            title: entry.title,
            period: entry.period,
            spec,
            destinationLabel: entry.encrypted ? 'Share link · passphrase' : 'Share link',
            status: 'success' as const,
            sizeBytes,
            recordCount,
            fileName: '',
            shareUrl: entry.url,
          },
          ...s.history,
        ].slice(0, HISTORY_LIMIT),
      })),
    [update],
  );
  const removeShare = useCallback((id: string) => update((s) => ({ ...s, shares: s.shares.filter((x) => x.id !== id) })), [update]);
  const clearHistory = useCallback(() => update((s) => ({ ...s, history: [] })), [update]);

  // ── Sync indicator ───────────────────────────────────────────────────────
  const sync = useMemo<SyncInfo>(() => {
    const last = state.lastBackupAt;
    const pendingChanges = last ? expenses.filter((e) => e.updatedAt > last).length : expenses.length;
    const lastBackupRun = state.history.find((h) => h.spec.trigger !== 'manual' && isIntegration(h.spec.destination));
    let status: SyncStatus;
    if (jobs.some((j) => j.status === 'running' && j.spec.destination !== 'download')) status = 'syncing';
    else if (lastBackupRun?.status === 'failed') status = 'error';
    else if (!last) status = 'never';
    else status = pendingChanges > 0 ? 'stale' : 'synced';
    return { status, lastBackupAt: last, pendingChanges, backupTarget };
  }, [state.lastBackupAt, state.history, expenses, jobs, backupTarget]);

  const value = useMemo<CloudContextValue>(
    () => ({
      state,
      hydrated,
      jobs,
      sync,
      connect,
      disconnect,
      runExport,
      backupNow,
      saveSchedule,
      deleteSchedule,
      setScheduleEnabled,
      runScheduleNow,
      addShare,
      removeShare,
      clearHistory,
      dismissJob,
    }),
    [state, hydrated, jobs, sync, connect, disconnect, runExport, backupNow, saveSchedule, deleteSchedule, setScheduleEnabled, runScheduleNow, addShare, removeShare, clearHistory, dismissJob],
  );

  return <CloudContext.Provider value={value}>{children}</CloudContext.Provider>;
}

export function useCloud(): CloudContextValue {
  const ctx = useContext(CloudContext);
  if (!ctx) throw new Error('useCloud must be used inside <CloudProvider>');
  return ctx;
}
