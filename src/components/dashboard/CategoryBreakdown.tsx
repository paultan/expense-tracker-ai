'use client';

import { useState } from 'react';
import type { CategoryTotal } from '@/lib/analytics';
import { CATEGORY_META } from '@/lib/categories';
import { formatCurrency } from '@/lib/format';
import type { Category } from '@/types/expense';
import { card } from '../ui/styles';

const R = 48;
const STROKE = 16;
const C = 2 * Math.PI * R;
const GAP = 1.6; // surface gap between segments, in SVG units

export type Period = 'month' | 'all';

interface Props {
  totals: CategoryTotal[];
  period: Period;
  onPeriodChange: (p: Period) => void;
}

export function CategoryBreakdown({ totals, period, onPeriodChange }: Props) {
  const [active, setActive] = useState<Category | null>(null);
  const grand = totals.reduce((a, t) => a + t.total, 0);
  const present = totals.filter((t) => t.total > 0);
  const activeTotal = active ? totals.find((t) => t.category === active) : null;

  let offset = 0;
  const segments = present.map((t) => {
    const len = t.share * C;
    const seg = { ...t, dash: Math.max(len - (present.length > 1 ? GAP : 0), 0.5), offset };
    offset += len;
    return seg;
  });

  return (
    <section className={`${card} flex flex-col p-5 sm:p-6`} aria-labelledby="category-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="category-title" className="text-base font-semibold text-slate-900">
            By category
          </h2>
          <p className="text-sm text-slate-500">Where your money goes</p>
        </div>
        <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium" role="group" aria-label="Period">
          {(['month', 'all'] as const).map((p) => (
            <button
              key={p}
              onClick={() => onPeriodChange(p)}
              aria-pressed={period === p}
              className={`rounded-md px-2.5 py-1.5 transition ${period === p ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {p === 'month' ? 'This month' : 'All time'}
            </button>
          ))}
        </div>
      </div>

      {grand === 0 ? (
        <p className="flex flex-1 items-center justify-center py-16 text-sm text-slate-400">No spending in this period.</p>
      ) : (
        <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
          <div className="relative h-40 w-40 shrink-0">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden onMouseLeave={() => setActive(null)}>
              <circle cx="60" cy="60" r={R} fill="none" stroke="#f1f5f9" strokeWidth={STROKE} />
              {segments.map((s) => (
                <circle
                  key={s.category}
                  cx="60"
                  cy="60"
                  r={R}
                  fill="none"
                  stroke={CATEGORY_META[s.category].color}
                  strokeWidth={active === s.category ? STROKE + 4 : STROKE}
                  strokeDasharray={`${s.dash} ${C - s.dash}`}
                  strokeDashoffset={-s.offset}
                  opacity={active && active !== s.category ? 0.3 : 1}
                  className="cursor-default transition-all duration-150"
                  onMouseEnter={() => setActive(s.category)}
                />
              ))}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] text-slate-500">{activeTotal ? activeTotal.category : 'Total'}</span>
              <span className="text-base font-semibold text-slate-900 tabular-nums">
                {formatCurrency(activeTotal ? activeTotal.total : grand)}
              </span>
              {activeTotal && <span className="text-[11px] text-slate-500 tabular-nums">{(activeTotal.share * 100).toFixed(1)}%</span>}
            </div>
          </div>

          {/* Legend with direct values — identity is never color alone */}
          <ul className="w-full space-y-1" onMouseLeave={() => setActive(null)}>
            {totals.map((t) => (
              <li
                key={t.category}
                onMouseEnter={() => t.total > 0 && setActive(t.category)}
                className={`rounded-lg px-2 py-1.5 transition ${active === t.category ? 'bg-slate-50' : ''} ${t.total === 0 ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: CATEGORY_META[t.category].color }} aria-hidden />
                  <span className="flex-1 truncate text-slate-700">{t.category}</span>
                  <span className="font-medium text-slate-900 tabular-nums">{formatCurrency(t.total)}</span>
                  <span className="w-10 text-right text-xs text-slate-500 tabular-nums">{(t.share * 100).toFixed(0)}%</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
