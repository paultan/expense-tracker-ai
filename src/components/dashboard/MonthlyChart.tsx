'use client';

import { useState } from 'react';
import type { MonthTotal } from '@/lib/analytics';
import { formatCompactCurrency, formatCurrency, formatMonthLabel } from '@/lib/format';
import { card } from '../ui/styles';

const PLOT_HEIGHT = 200;
const BAR_COLOR = '#257de0';

function niceCeil(value: number): number {
  if (value <= 0) return 100;
  const exp = 10 ** Math.floor(Math.log10(value));
  const n = value / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * exp;
}

export function MonthlyChart({ data }: { data: MonthTotal[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceCeil(Math.max(...data.map((d) => d.total)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const average = data.reduce((a, d) => a + d.total, 0) / data.length;

  return (
    <section className={`${card} p-5 sm:p-6`} aria-labelledby="monthly-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="monthly-title" className="text-base font-semibold text-slate-900">
            Monthly spending
          </h2>
          <p className="text-sm text-slate-500">Last {data.length} months</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Monthly average</p>
          <p className="text-sm font-semibold text-slate-900 tabular-nums">{formatCurrency(average)}</p>
        </div>
      </div>

      <div className="mt-6 flex gap-3" aria-hidden>
        {/* Y axis */}
        <div className="relative w-10 shrink-0 text-right text-[11px] text-slate-400 tabular-nums" style={{ height: PLOT_HEIGHT }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: (t / max) * PLOT_HEIGHT }}>
              {formatCompactCurrency(t)}
            </span>
          ))}
        </div>

        <div className="relative flex-1">
          {/* Grid */}
          <div className="absolute inset-x-0 top-0" style={{ height: PLOT_HEIGHT }}>
            {ticks.map((t) => (
              <div
                key={t}
                className={`absolute inset-x-0 border-t ${t === 0 ? 'border-slate-300' : 'border-dashed border-slate-100'}`}
                style={{ bottom: (t / max) * PLOT_HEIGHT }}
              />
            ))}
          </div>

          {/* Bars */}
          <div className="relative flex items-end gap-2 sm:gap-4" style={{ height: PLOT_HEIGHT }} onMouseLeave={() => setActive(null)}>
            {data.map((d, i) => {
              const h = d.total > 0 ? Math.max(3, (d.total / max) * PLOT_HEIGHT) : 0;
              const dim = active !== null && active !== i;
              return (
                <div
                  key={d.key}
                  className="relative flex h-full flex-1 cursor-default items-end justify-center"
                  onMouseEnter={() => setActive(i)}
                >
                  {active === i && (
                    <div
                      className="pointer-events-none absolute z-10 -translate-y-2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-lg"
                      style={{ bottom: h }}
                    >
                      <p className="font-medium">{formatMonthLabel(d.key, 'long')}</p>
                      <p className="mt-0.5 tabular-nums text-slate-300">
                        {formatCurrency(d.total)} · {d.count} {d.count === 1 ? 'expense' : 'expenses'}
                      </p>
                    </div>
                  )}
                  <div
                    className="w-full max-w-[44px] rounded-t-[4px] transition-opacity"
                    style={{ height: h, backgroundColor: BAR_COLOR, opacity: dim ? 0.35 : 1 }}
                  />
                </div>
              );
            })}
          </div>

          {/* X labels */}
          <div className="mt-2 flex gap-2 sm:gap-4">
            {data.map((d, i) => (
              <span
                key={d.key}
                className={`flex-1 text-center text-xs ${i === data.length - 1 ? 'font-semibold text-slate-700' : 'text-slate-500'}`}
              >
                {formatMonthLabel(d.key)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Accessible table view of the same data */}
      <table className="sr-only">
        <caption>Monthly spending, last {data.length} months</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Total</th>
            <th scope="col">Expenses</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <td>{formatMonthLabel(d.key, 'long')}</td>
              <td>{formatCurrency(d.total)}</td>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
