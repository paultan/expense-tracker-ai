'use client';

import type { Category } from '@/types/expense';
import { CategoryBadge } from '@/components/CategoryBadge';
import { formatCell } from '@/lib/cloud/render';
import type { CellKind, ReportModel } from '@/lib/cloud/types';
import { CATEGORIES } from '@/types/expense';

const NUMERIC: CellKind[] = ['currency', 'number', 'percent'];

function Cell({ value, kind, strong }: { value: string | number | undefined; kind: CellKind; strong?: boolean }) {
  if (kind === 'category' && typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value)) {
    return <CategoryBadge category={value as Category} />;
  }
  const text = formatCell(value, kind);
  return <span className={strong ? 'font-semibold' : undefined}>{text}</span>;
}

/** Renders a ReportModel. `compact` trims long tables for previews. */
export function ReportView({ model, compact = false }: { model: ReportModel; compact?: boolean }) {
  const limit = compact ? 6 : Infinity;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {model.kpis.map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k.label}</div>
            <div className="mt-1 truncate text-lg font-semibold tabular-nums text-slate-900">
              {k.kind === 'category' ? formatCell(k.value, 'text') : formatCell(k.value, k.kind)}
            </div>
            {k.hint && (
              <div className="truncate text-xs text-slate-500" title={k.hint}>
                {k.hint}
              </div>
            )}
          </div>
        ))}
      </div>

      {model.sections.map((s) => (
        <section key={s.id}>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">{s.title}</h3>
            {compact && s.rows.length > limit && <span className="text-xs text-slate-500">{s.rows.length - limit} more rows in export</span>}
          </div>
          {s.description && !compact && <p className="-mt-1 mb-2 text-xs text-slate-500">{s.description}</p>}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  {s.columns.map((c) => (
                    <th key={c.key} scope="col" className={`whitespace-nowrap px-3 py-2 ${NUMERIC.includes(c.kind) ? 'text-right' : 'text-left'}`}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {s.rows.length === 0 && (
                  <tr>
                    <td colSpan={s.columns.length} className="px-3 py-6 text-center text-sm text-slate-400">
                      No data for this period.
                    </td>
                  </tr>
                )}
                {s.rows.slice(0, limit).map((r, i) => (
                  <tr key={i}>
                    {s.columns.map((c) => (
                      <td key={c.key} className={`px-3 py-2 tabular-nums text-slate-700 ${NUMERIC.includes(c.kind) ? 'whitespace-nowrap text-right' : ''}`}>
                        <Cell value={r[c.key]} kind={c.kind} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {s.totals && s.rows.length > 0 && (
                <tfoot className="border-t border-slate-300 bg-slate-50/60">
                  <tr>
                    {s.columns.map((c) => (
                      <td key={c.key} className={`px-3 py-2 tabular-nums text-slate-900 ${NUMERIC.includes(c.kind) ? 'whitespace-nowrap text-right' : ''}`}>
                        {s.totals![c.key] === '' || s.totals![c.key] === undefined ? null : (
                          <Cell value={s.totals![c.key]} kind={c.kind === 'category' ? 'text' : c.kind} strong />
                        )}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </section>
      ))}

      {model.notes.map((n) => (
        <p key={n} className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {n}
        </p>
      ))}
    </div>
  );
}
