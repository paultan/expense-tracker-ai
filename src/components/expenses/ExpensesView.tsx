'use client';

import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Download, Plus, SearchX, Receipt } from 'lucide-react';
import { DEFAULT_FILTERS, type ExpenseFilters } from '@/types/expense';
import { useExpenses } from '@/context/ExpensesContext';
import { useExpenseActions } from '@/context/ExpenseActionsContext';
import { useToast } from '@/context/ToastContext';
import { filterExpenses, sum } from '@/lib/analytics';
import { downloadCsv } from '@/lib/csv';
import { formatCurrency } from '@/lib/format';
import { EmptyState, ErrorBanner, Skeleton } from '../ui/Feedback';
import { btn, card } from '../ui/styles';
import { FilterBar } from './FilterBar';
import { ExpenseTable } from './ExpenseTable';

const PAGE_SIZE = 20;

export function ExpensesView() {
  const { expenses, isLoaded, loadError } = useExpenses();
  const { openAdd } = useExpenseActions();
  const { toast } = useToast();
  const [filters, setFilters] = useState<ExpenseFilters>(DEFAULT_FILTERS);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const deferredFilters = useDeferredValue(filters);

  const filtered = useMemo(() => filterExpenses(expenses, deferredFilters), [expenses, deferredFilters]);
  const total = useMemo(() => sum(filtered), [filtered]);

  // Reset pagination whenever the filter changes.
  useEffect(() => setVisible(PAGE_SIZE), [deferredFilters]);

  const handleExport = () => {
    if (!filtered.length) return;
    try {
      downloadCsv(filtered);
      toast(`Exported ${filtered.length} ${filtered.length === 1 ? 'expense' : 'expenses'} to CSV`);
    } catch (e) {
      console.error(e);
      toast('Export failed. Please try again.', { kind: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Expenses</h1>
          <p className="text-sm text-slate-500">Search, filter, edit and export your expenses.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleExport} disabled={!isLoaded || filtered.length === 0} className={`${btn.base} ${btn.secondary}`}>
            <Download className="h-4 w-4" aria-hidden /> Export CSV
          </button>
          <button onClick={openAdd} className={`${btn.base} ${btn.primary} hidden sm:inline-flex`}>
            <Plus className="h-4 w-4" aria-hidden /> Add expense
          </button>
        </div>
      </div>

      {loadError && <ErrorBanner message={loadError} />}

      {!isLoaded ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading">
          <Skeleton className="h-20" />
          <Skeleton className="h-96" />
        </div>
      ) : expenses.length === 0 ? (
        <EmptyState icon={Receipt} title="No expenses yet" description="Add your first expense to start building your history.">
          <button onClick={openAdd} className={`${btn.base} ${btn.primary}`}>
            <Plus className="h-4 w-4" aria-hidden /> Add expense
          </button>
        </EmptyState>
      ) : (
        <>
          <div className={`${card} p-4 sm:p-5`}>
            <FilterBar filters={filters} onChange={setFilters} />
          </div>

          <div className={`${card} overflow-hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 text-sm sm:px-6">
              <p className="text-slate-500" aria-live="polite">
                Showing <span className="font-medium text-slate-900">{filtered.length}</span> of {expenses.length}{' '}
                {expenses.length === 1 ? 'expense' : 'expenses'}
              </p>
              <p className="text-slate-500">
                Total: <span className="font-semibold text-slate-900 tabular-nums">{formatCurrency(total)}</span>
              </p>
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <SearchX className="h-8 w-8 text-slate-300" aria-hidden />
                <p className="mt-3 text-sm font-medium text-slate-900">No matching expenses</p>
                <p className="mt-1 text-sm text-slate-500">Try a different search or clear your filters.</p>
                <button
                  onClick={() => setFilters({ ...DEFAULT_FILTERS, sort: filters.sort })}
                  className={`${btn.base} ${btn.secondary} mt-5`}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <ExpenseTable expenses={filtered.slice(0, visible)} />
                {visible < filtered.length && (
                  <div className="border-t border-slate-100 p-4 text-center">
                    <button onClick={() => setVisible((v) => v + PAGE_SIZE)} className={`${btn.base} ${btn.ghost}`}>
                      Show more ({filtered.length - visible} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
