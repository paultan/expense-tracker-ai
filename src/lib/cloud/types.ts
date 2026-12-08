import type { Category } from '@/types/expense';

// ── Reports ─────────────────────────────────────────────────────────────────

export type TemplateId = 'monthly-summary' | 'tax-report' | 'category-analysis' | 'full-ledger';

export type ReportFormat = 'csv' | 'json' | 'markdown' | 'html';

export type CellKind = 'text' | 'currency' | 'number' | 'percent' | 'date' | 'category';

export interface ReportColumn {
  key: string;
  label: string;
  kind: CellKind;
}

/** Cells hold raw values; '' means "no value" and renders as a dash. */
export type ReportRow = Record<string, string | number>;

export interface ReportSection {
  id: string;
  title: string;
  description?: string;
  columns: ReportColumn[];
  rows: ReportRow[];
  totals?: ReportRow;
}

export interface ReportKpi {
  label: string;
  value: string | number;
  kind: CellKind;
  hint?: string;
}

/** A format-independent report. Templates produce it; renderers and the viewer consume it. */
export interface ReportModel {
  templateId: TemplateId;
  title: string;
  /** Human period label, e.g. "November 2026" or "Tax year 2026". */
  period: string;
  generatedAt: string;
  recordCount: number;
  kpis: ReportKpi[];
  sections: ReportSection[];
  notes: string[];
}

export interface TemplateParams {
  year?: number;
  /** YYYY-MM */
  month?: string;
}

// ── Destinations & integrations ─────────────────────────────────────────────

export type IntegrationId = 'google-sheets' | 'google-drive' | 'dropbox' | 'onedrive' | 'notion' | 'slack';

export type DestinationId = 'download' | 'email' | 'link' | IntegrationId;

export interface Connection {
  id: IntegrationId;
  account: string;
  connectedAt: string;
  /** Folder / channel / workspace the app writes to. */
  target: string;
}

// ── Scheduling ──────────────────────────────────────────────────────────────

export type Frequency = 'daily' | 'weekly' | 'monthly';

export interface ScheduleRule {
  frequency: Frequency;
  /** 24h HH:MM, local time. */
  time: string;
  /** 0 = Sunday … 6 = Saturday (weekly). */
  weekday: number;
  /** 1–28 (monthly), so every month has the day. */
  dayOfMonth: number;
}

export interface Schedule {
  id: string;
  name: string;
  templateId: TemplateId;
  format: ReportFormat;
  destination: DestinationId;
  rule: ScheduleRule;
  enabled: boolean;
  createdAt: string;
  lastRunAt: string | null;
  lastStatus: 'success' | 'failed' | null;
  nextRunAt: string;
  /** For email destinations. */
  recipients?: string[];
}

// ── Jobs & history ──────────────────────────────────────────────────────────

export interface JobSpec {
  templateId: TemplateId;
  params: TemplateParams;
  format: ReportFormat;
  destination: DestinationId;
  trigger: 'manual' | 'schedule' | 'backup';
  scheduleId?: string;
  email?: { to: string[]; subject: string; message: string };
  sheet?: { name: string };
}

export interface Job {
  id: string;
  spec: JobSpec;
  title: string;
  destinationLabel: string;
  stage: string;
  progress: number;
  status: 'running' | 'done' | 'failed';
  error?: string;
  startedAt: number;
}

export interface HistoryEntry {
  id: string;
  at: string;
  title: string;
  period: string;
  spec: JobSpec;
  destinationLabel: string;
  status: 'success' | 'failed';
  sizeBytes: number;
  recordCount: number;
  fileName: string;
  error?: string;
  shareUrl?: string;
}

export interface ShareEntry {
  id: string;
  createdAt: string;
  expiresAt: string | null;
  title: string;
  period: string;
  templateId: TemplateId;
  url: string;
  encrypted: boolean;
}

export type { Category };
