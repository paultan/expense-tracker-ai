'use client';

import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Copy, History, RotateCw, Trash2 } from 'lucide-react';
import { btn, card } from '@/components/ui/styles';
import { useCloud } from '@/context/CloudContext';
import { useToast } from '@/context/ToastContext';
import { FORMATS } from '@/lib/cloud/render';
import { formatBytes, formatDateTime, relativeTime } from '@/lib/cloud/time';
import type { HistoryEntry } from '@/lib/cloud/types';
import { DestinationIcon } from '../bits';

type Filter = 'all' | 'manual' | 'automated' | 'shared' | 'failed';

const FILTERS: { id: Filter; label: string; test: (h: HistoryEntry) => boolean }[] = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'manual', label: 'Manual', test: (h) => h.spec.trigger === 'manual' && h.spec.destination !== 'link' },
  { id: 'automated', label: 'Automated', test: (h) => h.spec.trigger !== 'manual' },
  { id: 'shared', label: 'Shared', test: (h) => h.spec.destination === 'link' },
  { id: 'failed', label: 'Failed', test: (h) => h.status === 'failed' },
];

const TRIGGER_LABEL = { manual: 'Manual', schedule: 'Scheduled', backup: 'Backup' } as const;

export function Activity() {
  const { state, runExport, clearHistory } = useCloud();
  const { toast } = useToast();
  const [filter, setFilter] = useState<Filter>('all');
  const rows = useMemo(() => state.history.filter(FILTERS.find((f) => f.id === filter)!.test), [state.history, filter]);

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied');
    } catch {
      toast('Clipboard access was blocked by the browser.', { kind: 'error' });
    }
  };

  return (
    <section className={card} aria-label="Export history">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter history">
          {FILTERS.map((f) => {
            const n = state.history.filter(f.test).length;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${
                  filter === f.id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                {f.label} <span className="tabular-nums opacity-60">{n}</span>
              </button>
            );
          })}
        </div>
        {state.history.length > 0 && (
          <button type="button" onClick={clearHistory} className={`${btn.base} ${btn.ghost} px-2.5 py-1.5 text-xs`}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> Clear history
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <History className="h-8 w-8 text-slate-300" aria-hidden />
          <p className="mt-3 text-sm font-medium text-slate-700">{state.history.length ? 'Nothing matches this filter' : 'No exports yet'}</p>
          <p className="mt-1 text-xs text-slate-500">Every download, upload, email and share link will be recorded here.</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.map((h) => (
            <li key={h.id} className="flex flex-wrap items-center gap-3 px-5 py-3 sm:flex-nowrap" data-history-status={h.status}>
              <DestinationIcon id={h.spec.destination} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                  <span className="truncate">
                    {h.title}
                    {h.period && <span className="font-normal text-slate-500"> · {h.period}</span>}
                  </span>
                </div>
                <div className={`truncate text-xs ${h.status === 'failed' ? 'text-red-600' : 'text-slate-500'}`}>
                  {h.status === 'failed'
                    ? h.error
                    : [h.destinationLabel, h.spec.destination === 'link' ? null : FORMATS[h.spec.format].label, `${h.recordCount} records`, formatBytes(h.sizeBytes)]
                        .filter(Boolean)
                        .join(' · ')}
                  {h.spec.email && h.status === 'success' && ` · to ${h.spec.email.to.join(', ')}`}
                </div>
              </div>
              <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline">{TRIGGER_LABEL[h.spec.trigger]}</span>
              <span className="w-28 shrink-0 text-right text-xs text-slate-500" title={formatDateTime(h.at)}>
                {relativeTime(h.at)}
              </span>
              {h.status === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-label="Succeeded" /> : <AlertCircle className="h-4 w-4 shrink-0 text-red-500" aria-label="Failed" />}
              {h.shareUrl ? (
                <button type="button" onClick={() => copyLink(h.shareUrl!)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Copy link" title="Copy link">
                  <Copy className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void runExport({ ...h.spec, trigger: 'manual', scheduleId: undefined })}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label={h.status === 'failed' ? 'Retry' : 'Run again with current data'}
                  title={h.status === 'failed' ? 'Retry' : 'Run again with current data'}
                >
                  <RotateCw className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
