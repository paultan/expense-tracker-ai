'use client';

import { useMemo, useState } from 'react';
import { Link2, Plus, Sparkles } from 'lucide-react';
import { useExpenses } from '@/context/ExpensesContext';
import { useExpenseActions } from '@/context/ExpenseActionsContext';
import { useToast } from '@/context/ToastContext';
import { summarize, totalsByCategory, totalsByMonth } from '@/lib/analytics';
import { formatMonthLabel, monthKey, todayKey } from '@/lib/format';
import { generateSampleExpenses } from '@/lib/sampleData';
import { SummaryCards } from '@/components/dashboard/SummaryCards';
import { MonthlyChart } from '@/components/dashboard/MonthlyChart';
import { CategoryBreakdown, type Period } from '@/components/dashboard/CategoryBreakdown';
import { RecentExpenses } from '@/components/dashboard/RecentExpenses';
import { EmptyState, ErrorBanner, PageSkeleton } from '@/components/ui/Feedback';
import { btn } from '@/components/ui/styles';
import { useCloudDialogs } from '@/components/cloud/CloudDialogs';

export default function DashboardPage() {
  const { expenses, isLoaded, loadError, addMany, clearAll } = useExpenses();
  const { openAdd } = useExpenseActions();
  const { toast } = useToast();
  const { open } = useCloudDialogs();
  const [period, setPeriod] = useState<Period>('month');

  const summary = useMemo(() => summarize(expenses), [expenses]);
  const monthly = useMemo(() => totalsByMonth(expenses, 6), [expenses]);
  const byCategory = useMemo(() => {
    const thisMonth = monthKey(todayKey());
    return totalsByCategory(period === 'month' ? expenses.filter((e) => monthKey(e.date) === thisMonth) : expenses);
  }, [expenses, period]);
  const recent = useMemo(
    () => [...expenses].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
    [expenses],
  );

  const loadSample = () => {
    try {
      addMany(generateSampleExpenses());
      toast('Sample data loaded');
    } catch (e) {
      toast((e as Error).message, { kind: 'error' });
    }
  };

  if (!isLoaded) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">Your spending overview for {formatMonthLabel(monthKey(todayKey()), 'long')}</p>
        </div>
        {expenses.length > 0 && (
          <button
            onClick={() => open({ type: 'compose', templateId: 'monthly-summary', destination: 'link' })}
            className={`${btn.base} ${btn.secondary} mt-3 self-start sm:mt-0 sm:self-auto`}
          >
            <Link2 className="h-4 w-4" aria-hidden /> Share this month
          </button>
        )}
      </div>

      {loadError && (
        <ErrorBanner message={loadError}>
          <button
            onClick={() => {
              clearAll();
              window.location.reload();
            }}
            className={`${btn.base} ${btn.secondary} py-1.5`}
          >
            Reset data
          </button>
        </ErrorBanner>
      )}

      {expenses.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Start tracking your spending"
          description="Add your first expense to see summaries and charts here, or load sample data to explore the app."
        >
          <button onClick={openAdd} className={`${btn.base} ${btn.primary}`}>
            <Plus className="h-4 w-4" aria-hidden /> Add expense
          </button>
          <button onClick={loadSample} className={`${btn.base} ${btn.secondary}`}>
            Load sample data
          </button>
        </EmptyState>
      ) : (
        <>
          <SummaryCards summary={summary} />
          <div className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <MonthlyChart data={monthly} />
            </div>
            <div className="lg:col-span-2">
              <CategoryBreakdown totals={byCategory} period={period} onPeriodChange={setPeriod} />
            </div>
          </div>
          <RecentExpenses expenses={recent} />
        </>
      )}
    </div>
  );
}
