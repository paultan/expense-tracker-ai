'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Expense } from '@/types/expense';
import { CATEGORY_META } from '@/lib/categories';
import { formatCurrency, formatDate } from '@/lib/format';
import { useExpenseActions } from '@/context/ExpenseActionsContext';
import { card } from '../ui/styles';

export function RecentExpenses({ expenses }: { expenses: Expense[] }) {
  const { openEdit } = useExpenseActions();

  return (
    <section className={card} aria-labelledby="recent-title">
      <div className="flex items-center justify-between px-5 pt-5 sm:px-6">
        <h2 id="recent-title" className="text-base font-semibold text-slate-900">
          Recent expenses
        </h2>
        <Link href="/expenses" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
          View all <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <ul className="mt-3 divide-y divide-slate-100">
        {expenses.map((e) => {
          const { icon: Icon, color } = CATEGORY_META[e.category];
          return (
            <li key={e.id}>
              <button
                onClick={() => openEdit(e)}
                className="flex w-full items-center gap-4 px-5 py-3 text-left transition hover:bg-slate-50 focus:outline-none focus-visible:bg-slate-50 sm:px-6"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${color}1a`, color }}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">{e.description}</span>
                  <span className="block text-xs text-slate-500">
                    {e.category} · {formatDate(e.date)}
                  </span>
                </span>
                <span className="text-sm font-semibold text-slate-900 tabular-nums">{formatCurrency(e.amount)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
