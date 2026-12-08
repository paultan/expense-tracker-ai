'use client';

import { Pencil, Trash2 } from 'lucide-react';
import type { Expense } from '@/types/expense';
import { formatCurrency, formatDate } from '@/lib/format';
import { useExpenseActions } from '@/context/ExpenseActionsContext';
import { CategoryBadge } from '../CategoryBadge';

export function ExpenseTable({ expenses }: { expenses: Expense[] }) {
  const { openEdit, requestDelete } = useExpenseActions();

  const actions = (e: Expense) => (
    <div className="flex justify-end gap-1">
      <button
        onClick={() => openEdit(e)}
        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-brand-600"
        aria-label={`Edit ${e.description}`}
        title="Edit"
      >
        <Pencil className="h-4 w-4" />
      </button>
      <button
        onClick={() => requestDelete(e)}
        className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
        aria-label={`Delete ${e.description}`}
        title="Delete"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop table */}
      <table className="hidden w-full text-sm md:table">
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
            <th scope="col" className="px-6 py-3 font-medium">Date</th>
            <th scope="col" className="px-6 py-3 font-medium">Description</th>
            <th scope="col" className="px-6 py-3 font-medium">Category</th>
            <th scope="col" className="px-6 py-3 text-right font-medium">Amount</th>
            <th scope="col" className="px-6 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {expenses.map((e) => (
            <tr key={e.id} className="group transition hover:bg-slate-50/70">
              <td className="whitespace-nowrap px-6 py-3.5 text-slate-500">{formatDate(e.date)}</td>
              <td className="max-w-xs truncate px-6 py-3.5 font-medium text-slate-900">{e.description}</td>
              <td className="px-6 py-3.5">
                <CategoryBadge category={e.category} />
              </td>
              <td className="whitespace-nowrap px-6 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                {formatCurrency(e.amount)}
              </td>
              <td className="px-4 py-2 opacity-100 md:opacity-60 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                {actions(e)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Mobile cards */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {expenses.map((e) => (
          <li key={e.id} className="flex items-start gap-3 px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate font-medium text-slate-900">{e.description}</p>
                <p className="shrink-0 font-semibold text-slate-900 tabular-nums">{formatCurrency(e.amount)}</p>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                <CategoryBadge category={e.category} />
                <span>{formatDate(e.date)}</span>
              </div>
            </div>
            <div className="-mr-2">{actions(e)}</div>
          </li>
        ))}
      </ul>
    </>
  );
}
