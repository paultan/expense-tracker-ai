'use client';

import { useCallback, useState, type KeyboardEvent } from 'react';
import { AlertCircle, Download, Loader2 } from 'lucide-react';
import type { Expense } from '@/types/expense';
import { Drawer } from '@/components/ui/Drawer';
import { btn } from '@/components/ui/styles';
import { useToast } from '@/context/ToastContext';
import { buildDataset, formatBytes, saveBlob } from '@/lib/export';
import { formatCurrency } from '@/lib/format';
import { ExportOptions } from './ExportOptions';
import { ExportPreview } from './ExportPreview';
import { useExportForm } from './useExportForm';

interface ExportDrawerProps {
  open: boolean;
  onClose: () => void;
  expenses: Expense[];
}

type Status = { kind: 'idle' } | { kind: 'working'; step: string } | { kind: 'error'; message: string };

/** Lets the browser paint (spinner, step text) before the next chunk of synchronous work. */
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
/** Keep the busy state visible long enough to read, so fast exports don't just flicker. */
const MIN_BUSY_MS = 450;

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

export function ExportDrawer({ open, onClose, expenses }: ExportDrawerProps) {
  // Mount the form only while open: state starts fresh each time and never renders on the server.
  if (!open) return null;
  return <ExportDialog onClose={onClose} expenses={expenses} />;
}

function ExportDialog({ onClose, expenses }: Omit<ExportDrawerProps, 'open'>) {
  const { toast } = useToast();
  const form = useExportForm(expenses);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const busy = status.kind === 'working';
  const { summary, error, exporter, filename, criteria, isUpdating } = form;
  const canExport = !busy && !error && summary.count > 0 && !isUpdating;

  const runExport = useCallback(async () => {
    if (!canExport) return;
    const started = performance.now();
    try {
      setStatus({ kind: 'working', step: 'Collecting records…' });
      await nextFrame();
      // Rebuild from the live criteria (not the deferred preview) with a fresh timestamp.
      const dataset = buildDataset(expenses, criteria, new Date());

      setStatus({ kind: 'working', step: `Building ${exporter.label}…` });
      await nextFrame();
      const blob = await exporter.build(dataset);

      const elapsed = performance.now() - started;
      if (elapsed < MIN_BUSY_MS) await delay(MIN_BUSY_MS - elapsed);
      setStatus({ kind: 'working', step: 'Saving…' });
      saveBlob(blob, filename);

      const n = dataset.summary.count;
      toast(`Exported ${n.toLocaleString('en-US')} ${n === 1 ? 'record' : 'records'} to ${filename} (${formatBytes(blob.size)})`);
      onClose();
    } catch (e) {
      console.error(e);
      setStatus({ kind: 'error', message: `Couldn't create the ${exporter.label} file. Please try again.` });
    }
  }, [canExport, criteria, expenses, exporter, filename, onClose, toast]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void runExport();
    }
  };

  const footer = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 text-sm" aria-live="polite">
        {status.kind === 'error' ? (
          <p className="flex items-center gap-2 text-red-700" role="alert">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
            {status.message}
          </p>
        ) : error ? (
          <p className="text-red-700">{error}</p>
        ) : (
          <p className="truncate text-slate-600">
            <span className="font-semibold tabular-nums text-slate-900">{summary.count.toLocaleString('en-US')}</span>{' '}
            {summary.count === 1 ? 'record' : 'records'} ·{' '}
            <span className="font-semibold tabular-nums text-slate-900">{formatCurrency(summary.total)}</span> ·{' '}
            <span className="font-mono text-xs">{filename}</span>
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="hidden text-xs text-slate-400 lg:inline">
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans">{isMac ? '⌘' : 'Ctrl'}</kbd> +{' '}
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans">Enter</kbd>
        </span>
        <button type="button" onClick={onClose} disabled={busy} className={`${btn.base} ${btn.secondary}`}>
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void runExport()}
          disabled={!canExport}
          aria-busy={busy}
          className={`${btn.base} ${btn.primary} min-w-[11rem]`}
        >
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              {status.step}
            </>
          ) : (
            <>
              <Download className="h-4 w-4" aria-hidden />
              Export {summary.count > 0 ? summary.count.toLocaleString('en-US') : ''} as {exporter.label}
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <Drawer
      open
      onClose={onClose}
      title="Export data"
      description="Choose a format, narrow the selection, and check the preview before downloading."
      dismissible={!busy}
      onKeyDown={onKeyDown}
      footer={footer}
    >
      <div className="h-full overflow-y-auto lg:grid lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:overflow-hidden">
        <div className="border-slate-200 px-5 py-5 sm:px-6 lg:overflow-y-auto lg:border-r">
          <ExportOptions form={form} disabled={busy} />
        </div>
        <div className="bg-slate-50/70 px-5 py-5 sm:px-6 lg:overflow-y-auto">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Preview</h3>
          <ExportPreview form={form} />
        </div>
      </div>
    </Drawer>
  );
}
