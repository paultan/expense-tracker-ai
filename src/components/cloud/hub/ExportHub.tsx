'use client';

import { useState } from 'react';
import { CloudUpload, Info, Plus, ShieldCheck } from 'lucide-react';
import { btn } from '@/components/ui/styles';
import { PageSkeleton } from '@/components/ui/Feedback';
import { useCloud } from '@/context/CloudContext';
import { useExpenses } from '@/context/ExpensesContext';
import { useToast } from '@/context/ToastContext';
import { StatusDot } from '../bits';
import { useCloudDialogs } from '../CloudDialogs';
import { describeSync } from '../SyncStatus';
import { Activity } from './Activity';
import { Overview } from './Overview';
import { SharedLinks } from './SharedLinks';

type Tab = 'overview' | 'activity' | 'shared';

export function ExportHub() {
  const { isLoaded, expenses } = useExpenses();
  const { hydrated, state, sync, backupNow } = useCloud();
  const { open } = useCloudDialogs();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>('overview');

  if (!isLoaded || !hydrated) return <PageSkeleton />;

  const d = describeSync(sync);
  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'activity', label: 'Activity', count: state.history.length },
    { id: 'shared', label: 'Shared links', count: state.shares.length },
  ];

  const onBackup = () => {
    if (!backupNow()) {
      toast('Connect Dropbox, Google Drive or OneDrive to back up off-device.', { kind: 'error' });
      open({ type: 'connect', integration: 'dropbox' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-violet-600 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-violet-400/30 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">Export Hub</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Export &amp; share</h1>
            <p className="mt-2 text-sm text-white/80">
              Send reports to the tools you use, automate backups, and share live summaries with a link or QR code. {expenses.length} expenses ready.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={() => open({ type: 'compose' })} className={`${btn.base} bg-white text-brand-700 shadow-sm hover:bg-brand-50`}>
                <Plus className="h-4 w-4" aria-hidden /> New export
              </button>
              <button type="button" onClick={() => open({ type: 'compose', templateId: 'monthly-summary', destination: 'link' })} className={`${btn.base} bg-white/10 text-white ring-1 ring-inset ring-white/30 hover:bg-white/20`}>
                Share this month
              </button>
            </div>
          </div>

          <div className="w-full rounded-2xl bg-white/10 p-4 ring-1 ring-inset ring-white/20 backdrop-blur lg:w-80" aria-live="polite">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <StatusDot tone={d.tone} pulse={sync.status === 'syncing'} />
              {d.label}
            </div>
            <p className="mt-1 text-xs text-white/75">{d.detail}</p>
            {sync.backupTarget && <p className="mt-1 truncate text-xs text-white/60">Backs up to {sync.backupTarget.target}</p>}
            <button type="button" onClick={onBackup} disabled={sync.status === 'syncing'} className={`${btn.base} mt-3 w-full bg-white/90 py-2 text-slate-900 hover:bg-white`}>
              <CloudUpload className="h-4 w-4" aria-hidden /> Back up now
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:gap-6">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden /> Downloads, share links, QR codes and encryption run for real in your browser.
        </span>
        <span className="flex items-center gap-1.5">
          <Info className="h-4 w-4 text-amber-600" aria-hidden /> App connections and email delivery are simulated in this build. No data leaves your device.
        </span>
      </div>

      <div role="tablist" aria-label="Export Hub sections" className="flex gap-1 border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            id={`hub-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`hub-panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition ${
              tab === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
            {t.count !== undefined && <span className="rounded-full bg-slate-100 px-1.5 text-xs tabular-nums text-slate-600">{t.count}</span>}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`hub-panel-${tab}`} aria-labelledby={`hub-tab-${tab}`}>
        {tab === 'overview' && <Overview />}
        {tab === 'activity' && <Activity />}
        {tab === 'shared' && <SharedLinks />}
      </div>
    </div>
  );
}
