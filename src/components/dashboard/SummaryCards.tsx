import { CalendarDays, DollarSign, TrendingDown, TrendingUp, Trophy, Wallet, type LucideIcon } from 'lucide-react';
import type { Summary } from '@/lib/analytics';
import { CATEGORY_META } from '@/lib/categories';
import { formatCurrency } from '@/lib/format';
import { card } from '../ui/styles';

export function SummaryCards({ summary }: { summary: Summary }) {
  const { monthChange } = summary;
  const top = summary.topCategory;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard icon={Wallet} label="Total spending" value={formatCurrency(summary.total)}>
        {summary.count} {summary.count === 1 ? 'expense' : 'expenses'} recorded
      </StatCard>

      <StatCard icon={CalendarDays} label="This month" value={formatCurrency(summary.thisMonth)}>
        {monthChange === null ? (
          <span>No spending last month</span>
        ) : (
          <span className="inline-flex items-center gap-1">
            {monthChange > 0 ? (
              <TrendingUp className="h-3.5 w-3.5 text-red-600" aria-hidden />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
            )}
            <span className={monthChange > 0 ? 'font-medium text-red-700' : 'font-medium text-emerald-700'}>
              {Math.abs(monthChange * 100).toFixed(0)}% {monthChange > 0 ? 'more' : 'less'}
            </span>
            than last month
          </span>
        )}
      </StatCard>

      <StatCard icon={DollarSign} label="Daily average" value={formatCurrency(summary.dailyAverage)}>
        Per day so far this month
      </StatCard>

      <StatCard icon={Trophy} label="Top category" value={top ? top.category : '—'}>
        {top ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_META[top.category].color }} aria-hidden />
            {formatCurrency(top.total)} · {(top.share * 100).toFixed(0)}% of {summary.thisMonth > 0 ? 'this month' : 'all time'}
          </span>
        ) : (
          'No data yet'
        )}
      </StatCard>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  children,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`${card} p-5`}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
      </div>
      <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{children}</p>
    </div>
  );
}
