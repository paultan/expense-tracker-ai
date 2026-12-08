'use client';

import { useMemo, useState } from 'react';
import { Code2, FileSearch, Table2 } from 'lucide-react';
import { CategoryBadge } from '@/components/CategoryBadge';
import { CATEGORY_META } from '@/lib/categories';
import { formatCurrency, formatDate, parseLocalDate } from '@/lib/format';
import { describeRange, toCsvText, toJsonText, type ExportSummary } from '@/lib/export';
import type { ExportForm } from './useExportForm';

const TABLE_LIMIT = 100;
const RAW_LIMIT = 25;

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 truncate text-lg font-semibold tabular-nums text-slate-900" title={value}>
        {value}
      </dd>
      {hint && (
        <dd className="truncate text-xs text-slate-500" title={hint}>
          {hint}
        </dd>
      )}
    </div>
  );
}

function CategoryBar({ summary }: { summary: ExportSummary }) {
  if (summary.total <= 0) return null;
  return (
    <div>
      <div className="flex h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
        {summary.byCategory.map((c) => (
          <div key={c.category} style={{ width: `${c.share * 100}%`, backgroundColor: CATEGORY_META[c.category].color }} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {summary.byCategory.map((c) => (
          <li key={c.category} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_META[c.category].color }} aria-hidden />
            {c.category} <span className="tabular-nums text-slate-400">{Math.round(c.share * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** "Jul 13 – Dec 7, 2026" when both dates share a year; full dates otherwise. */
function compactSpan(first: string, last: string): string {
  if (first === last) return formatDate(first);
  if (first.slice(0, 4) !== last.slice(0, 4)) return describeRange(first, last);
  const short = (d: string) => parseLocalDate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${short(first)} – ${formatDate(last)}`;
}

type Tab = 'table' | 'raw';

export function ExportPreview({ form }: { form: ExportForm }) {
  const { rows, summary, criteria, exporter, isUpdating } = form;
  const [tab, setTab] = useState<Tab>('table');
  const canShowRaw = exporter.format !== 'pdf';
  const activeTab: Tab = canShowRaw ? tab : 'table';

  const raw = useMemo(() => {
    if (activeTab !== 'raw') return '';
    const sample = rows.slice(0, RAW_LIMIT);
    return exporter.format === 'json'
      ? toJsonText({ rows: sample, summary, criteria, generatedAt: new Date() })
      : toCsvText(sample);
  }, [activeTab, exporter.format, rows, summary, criteria]);

  const span = summary.firstDate && summary.lastDate ? compactSpan(summary.firstDate, summary.lastDate) : 'No activity';

  return (
    <div className={`space-y-5 transition-opacity ${isUpdating ? 'opacity-60' : ''}`} aria-busy={isUpdating}>
      <dl className="grid grid-cols-2 gap-3 2xl:grid-cols-4">
        <Stat label="Records" value={summary.count.toLocaleString('en-US')} hint={`${summary.byCategory.length} ${summary.byCategory.length === 1 ? 'category' : 'categories'}`} />
        <Stat label="Total" value={formatCurrency(summary.total)} />
        <Stat label="Average" value={formatCurrency(summary.average)} hint="per record" />
        <Stat label="Activity" value={summary.count ? `${new Set(rows.map((r) => r.date)).size} days` : '—'} hint={span} />
      </dl>

      <CategoryBar summary={summary} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-3 py-2">
          <div role="tablist" aria-label="Preview mode" className="flex gap-1 rounded-lg bg-slate-100 p-0.5">
            {(
              [
                ['table', Table2, 'Table'],
                ['raw', Code2, `${exporter.label} output`],
              ] as const
            ).map(([id, Icon, text]) => (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={activeTab === id}
                disabled={id === 'raw' && !canShowRaw}
                title={id === 'raw' && !canShowRaw ? 'Raw preview is not available for PDF' : undefined}
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  activeTab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {id === 'raw' && !canShowRaw ? 'Raw output' : text}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500" aria-live="polite">
            {isUpdating ? 'Updating…' : rows.length > TABLE_LIMIT && activeTab === 'table' ? `First ${TABLE_LIMIT} of ${rows.length.toLocaleString('en-US')}` : null}
            {!isUpdating && activeTab === 'raw' && rows.length > RAW_LIMIT ? `First ${RAW_LIMIT} of ${rows.length.toLocaleString('en-US')} records` : null}
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <FileSearch className="h-8 w-8 text-slate-300" aria-hidden />
            <p className="mt-3 text-sm font-medium text-slate-700">Nothing to export</p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">No expenses match this date range and category selection. Try widening the filters.</p>
          </div>
        ) : activeTab === 'raw' ? (
          <pre className="max-h-[420px] overflow-auto bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-slate-200">{raw}</pre>
        ) : (
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 shadow-[inset_0_-1px_0_theme(colors.slate.200)]">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-3 py-2">Date</th>
                  <th scope="col" className="px-3 py-2">Category</th>
                  <th scope="col" className="px-3 py-2 text-right">Amount</th>
                  <th scope="col" className="w-full px-3 py-2">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.slice(0, TABLE_LIMIT).map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums text-slate-600">{formatDate(e.date)}</td>
                    <td className="px-3 py-2">
                      <CategoryBadge category={e.category} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-medium tabular-nums text-slate-900">{formatCurrency(e.amount)}</td>
                    <td className="max-w-0 truncate px-3 py-2 text-slate-700" title={e.description}>
                      {e.description}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="sticky bottom-0 bg-white text-sm shadow-[inset_0_1px_0_theme(colors.slate.200)]">
                <tr>
                  <td colSpan={2} className="px-3 py-2 font-semibold text-slate-900">
                    Total{rows.length > TABLE_LIMIT ? ` (all ${rows.length.toLocaleString('en-US')})` : ''}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums text-slate-900">{formatCurrency(summary.total)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
