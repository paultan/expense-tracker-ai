import { CATEGORIES, type Category, type Expense } from '@/types/expense';
import { sum } from '@/lib/analytics';
import { formatCurrency, formatMonthLabel, monthKey, toDateKey } from '@/lib/format';
import type { ReportFormat, ReportModel, ReportRow, TemplateId, TemplateParams } from './types';

export interface TemplateDef {
  id: TemplateId;
  name: string;
  tagline: string;
  /** What's in the output, shown on template cards. */
  includes: string[];
  param: 'year' | 'month' | 'none';
  defaultFormat: ReportFormat;
  /** Whether output lists every individual expense (vs. aggregates + highlights) — matters when sharing. */
  containsTransactions: boolean;
  build: (expenses: Expense[], params: TemplateParams, now?: Date) => ReportModel;
}

interface CategoryStat {
  category: Category;
  count: number;
  total: number;
  share: number;
  average: number;
  largest: number;
}

function categoryStats(rows: Expense[]): CategoryStat[] {
  const grand = sum(rows);
  return CATEGORIES.map((category) => {
    const items = rows.filter((e) => e.category === category);
    const total = sum(items);
    return {
      category,
      count: items.length,
      total,
      share: grand > 0 ? total / grand : 0,
      average: items.length ? Math.round((total / items.length) * 100) / 100 : 0,
      largest: items.reduce((m, e) => Math.max(m, e.amount), 0),
    };
  }).filter((c) => c.count > 0);
}

function monthOffset(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  return monthKey(toDateKey(new Date(y, m - 1 + delta, 1)));
}

const pctChange = (current: number, previous: number): number | '' => (previous > 0 ? (current - previous) / previous : '');

/** Years / months that have data, newest first. */
export function availableYears(expenses: Expense[]): number[] {
  return [...new Set(expenses.map((e) => Number(e.date.slice(0, 4))))].sort((a, b) => b - a);
}
export function availableMonths(expenses: Expense[]): string[] {
  return [...new Set(expenses.map((e) => monthKey(e.date)))].sort().reverse();
}

export function defaultParams(def: TemplateDef, expenses: Expense[], now = new Date()): TemplateParams {
  if (def.param === 'year') {
    const years = availableYears(expenses);
    return { year: years.includes(now.getFullYear()) || years.length === 0 ? now.getFullYear() : years[0] };
  }
  if (def.param === 'month') {
    const months = availableMonths(expenses);
    const current = monthKey(toDateKey(now));
    return { month: months.includes(current) || months.length === 0 ? current : months[0] };
  }
  return {};
}

const base = (templateId: TemplateId, title: string, period: string, now: Date) => ({
  templateId,
  title,
  period,
  generatedAt: now.toISOString(),
});

const monthlySummary: TemplateDef = {
  id: 'monthly-summary',
  name: 'Monthly Summary',
  tagline: 'A one-page snapshot of a month, ready to share with a partner or accountant.',
  includes: ['Totals vs. previous month', 'Category breakdown', 'Top 5 purchases', 'Weekly pacing'],
  param: 'month',
  defaultFormat: 'html',
  containsTransactions: false,
  build(expenses, params, now = new Date()): ReportModel {
    const month = params.month ?? monthKey(toDateKey(now));
    const prev = monthOffset(month, -1);
    const rows = expenses.filter((e) => monthKey(e.date) === month);
    const prevRows = expenses.filter((e) => monthKey(e.date) === prev);
    const total = sum(rows);
    const prevTotal = sum(prevRows);
    const [y, m] = month.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const isCurrent = month === monthKey(toDateKey(now));
    const days = isCurrent ? now.getDate() : daysInMonth;
    const prevByCat = new Map(categoryStats(prevRows).map((c) => [c.category, c.total]));

    const weeks: ReportRow[] = [];
    for (let start = 1; start <= daysInMonth; start += 7) {
      const end = Math.min(start + 6, daysInMonth);
      const inWeek = rows.filter((e) => {
        const d = Number(e.date.slice(8, 10));
        return d >= start && d <= end;
      });
      weeks.push({ week: `${formatMonthLabel(month)} ${start}–${end}`, records: inWeek.length, total: sum(inWeek) });
    }

    // Top purchases are a "highlights" view, so they are kept even in this summary-level template.
    const top = [...rows].sort((a, b) => b.amount - a.amount).slice(0, 5);

    return {
      ...base('monthly-summary', 'Monthly Summary', formatMonthLabel(month, 'long'), now),
      recordCount: rows.length,
      kpis: [
        { label: 'Total spent', value: total, kind: 'currency' },
        { label: 'Expenses', value: rows.length, kind: 'number' },
        { label: 'Daily average', value: days ? total / days : 0, kind: 'currency', hint: `over ${days} days` },
        { label: 'vs. previous month', value: pctChange(total, prevTotal), kind: 'percent', hint: `${formatMonthLabel(prev)}: ${formatCurrency(prevTotal)}` },
      ],
      sections: [
        {
          id: 'categories',
          title: 'Spending by category',
          columns: [
            { key: 'category', label: 'Category', kind: 'category' },
            { key: 'records', label: 'Expenses', kind: 'number' },
            { key: 'total', label: 'Total', kind: 'currency' },
            { key: 'share', label: 'Share', kind: 'percent' },
            { key: 'change', label: 'vs. last month', kind: 'percent' },
          ],
          rows: categoryStats(rows).map((c) => ({
            category: c.category,
            records: c.count,
            total: c.total,
            share: c.share,
            change: pctChange(c.total, prevByCat.get(c.category) ?? 0),
          })),
          totals: { category: 'Total', records: rows.length, total, share: total > 0 ? 1 : '', change: pctChange(total, prevTotal) },
        },
        {
          id: 'top',
          title: 'Largest purchases',
          columns: [
            { key: 'date', label: 'Date', kind: 'date' },
            { key: 'description', label: 'Description', kind: 'text' },
            { key: 'category', label: 'Category', kind: 'category' },
            { key: 'amount', label: 'Amount', kind: 'currency' },
          ],
          rows: top.map((e) => ({ date: e.date, description: e.description, category: e.category, amount: e.amount })),
        },
        {
          id: 'weeks',
          title: 'Weekly pacing',
          columns: [
            { key: 'week', label: 'Week', kind: 'text' },
            { key: 'records', label: 'Expenses', kind: 'number' },
            { key: 'total', label: 'Total', kind: 'currency' },
          ],
          rows: weeks,
        },
      ],
      notes: isCurrent ? [`${formatMonthLabel(month, 'long')} is still in progress; figures cover the first ${days} days.`] : [],
    };
  },
};

const taxReport: TemplateDef = {
  id: 'tax-report',
  name: 'Tax Report',
  tagline: 'A full-year record grouped by category and quarter, with every expense itemized.',
  includes: ['Annual totals by category', 'Quarterly totals', 'Itemized ledger by category'],
  param: 'year',
  defaultFormat: 'csv',
  containsTransactions: true,
  build(expenses, params, now = new Date()): ReportModel {
    const year = params.year ?? now.getFullYear();
    const rows = expenses.filter((e) => e.date.startsWith(`${year}-`));
    const total = sum(rows);
    const stats = categoryStats(rows);
    const top = [...stats].sort((a, b) => b.total - a.total)[0];
    const quarters = [1, 2, 3, 4].map((q) => {
      const items = rows.filter((e) => Math.ceil(Number(e.date.slice(5, 7)) / 3) === q);
      return { quarter: `Q${q} ${year}`, records: items.length, total: sum(items) };
    });
    const itemized = [...rows].sort(
      (a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.date.localeCompare(b.date),
    );
    return {
      ...base('tax-report', 'Tax Report', `Tax year ${year}`, now),
      recordCount: rows.length,
      kpis: [
        { label: 'Total spent', value: total, kind: 'currency' },
        { label: 'Expenses', value: rows.length, kind: 'number' },
        { label: 'Largest category', value: top?.category ?? '', kind: 'category', hint: top ? formatCurrency(top.total) : undefined },
        { label: 'Average expense', value: rows.length ? total / rows.length : 0, kind: 'currency' },
      ],
      sections: [
        {
          id: 'categories',
          title: 'Annual totals by category',
          columns: [
            { key: 'category', label: 'Category', kind: 'category' },
            { key: 'records', label: 'Expenses', kind: 'number' },
            { key: 'total', label: 'Total', kind: 'currency' },
            { key: 'share', label: 'Share', kind: 'percent' },
          ],
          rows: stats.map((c) => ({ category: c.category, records: c.count, total: c.total, share: c.share })),
          totals: { category: 'Total', records: rows.length, total, share: total > 0 ? 1 : '' },
        },
        {
          id: 'quarters',
          title: 'Quarterly totals',
          columns: [
            { key: 'quarter', label: 'Quarter', kind: 'text' },
            { key: 'records', label: 'Expenses', kind: 'number' },
            { key: 'total', label: 'Total', kind: 'currency' },
          ],
          rows: quarters,
        },
        {
          id: 'itemized',
          title: 'Itemized expenses',
          description: 'Grouped by category, then by date.',
          columns: [
            { key: 'date', label: 'Date', kind: 'date' },
            { key: 'category', label: 'Category', kind: 'category' },
            { key: 'description', label: 'Description', kind: 'text' },
            { key: 'amount', label: 'Amount', kind: 'currency' },
          ],
          rows: itemized.map((e) => ({ date: e.date, category: e.category, description: e.description, amount: e.amount })),
          totals: { date: '', category: '', description: 'Total', amount: total },
        },
      ],
      notes: ['Prepared from your own records for reference. Check with a tax professional which expenses are deductible.'],
    };
  },
};

const categoryAnalysis: TemplateDef = {
  id: 'category-analysis',
  name: 'Category Analysis',
  tagline: 'Where the money goes over time: per-category stats and a six-month trend.',
  includes: ['Per-category totals, averages and largest expense', 'Six-month trend by category', 'No individual transactions'],
  param: 'none',
  defaultFormat: 'markdown',
  containsTransactions: false,
  build(expenses, _params, now = new Date()): ReportModel {
    const stats = categoryStats(expenses);
    const total = sum(expenses);
    const sorted = [...stats].sort((a, b) => b.total - a.total);
    const current = monthKey(toDateKey(now));
    const months = [-5, -4, -3, -2, -1, 0].map((d) => monthOffset(current, d));
    const usedCats = stats.map((s) => s.category);
    const largest = expenses.reduce<Expense | null>((m, e) => (!m || e.amount > m.amount ? e : m), null);
    return {
      ...base('category-analysis', 'Category Analysis', 'All time', now),
      recordCount: expenses.length,
      kpis: [
        { label: 'Total spent', value: total, kind: 'currency' },
        { label: 'Top category', value: sorted[0]?.category ?? '', kind: 'category', hint: sorted[0] ? `${Math.round(sorted[0].share * 100)}% of spending` : undefined },
        { label: 'Average expense', value: expenses.length ? total / expenses.length : 0, kind: 'currency' },
        { label: 'Largest expense', value: largest?.amount ?? '', kind: 'currency', hint: largest?.description },
      ],
      sections: [
        {
          id: 'breakdown',
          title: 'Category breakdown',
          columns: [
            { key: 'category', label: 'Category', kind: 'category' },
            { key: 'records', label: 'Expenses', kind: 'number' },
            { key: 'total', label: 'Total', kind: 'currency' },
            { key: 'average', label: 'Average', kind: 'currency' },
            { key: 'largest', label: 'Largest', kind: 'currency' },
            { key: 'share', label: 'Share', kind: 'percent' },
          ],
          rows: sorted.map((c) => ({ category: c.category, records: c.count, total: c.total, average: c.average, largest: c.largest, share: c.share })),
          totals: { category: 'Total', records: expenses.length, total, average: expenses.length ? total / expenses.length : '', largest: largest?.amount ?? '', share: total > 0 ? 1 : '' },
        },
        {
          id: 'trend',
          title: 'Six-month trend',
          description: 'Monthly totals per category.',
          columns: [
            { key: 'month', label: 'Month', kind: 'text' },
            ...usedCats.map((c) => ({ key: c, label: c, kind: 'currency' as const })),
            { key: 'total', label: 'Total', kind: 'currency' },
          ],
          rows: months.map((mk) => {
            const inMonth = expenses.filter((e) => monthKey(e.date) === mk);
            const row: ReportRow = { month: formatMonthLabel(mk, 'long') };
            for (const c of usedCats) row[c] = sum(inMonth.filter((e) => e.category === c));
            row.total = sum(inMonth);
            return row;
          }),
        },
      ],
      notes: [],
    };
  },
};

const fullLedger: TemplateDef = {
  id: 'full-ledger',
  name: 'Full Ledger',
  tagline: 'Every expense, newest first. The format backups and spreadsheets are built from.',
  includes: ['All expenses with date, category, amount and description', 'Grand total'],
  param: 'none',
  defaultFormat: 'csv',
  containsTransactions: true,
  build(expenses, _params, now = new Date()): ReportModel {
    const rows = [...expenses].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
    const total = sum(rows);
    return {
      ...base('full-ledger', 'Full Ledger', 'All time', now),
      recordCount: rows.length,
      kpis: [
        { label: 'Total spent', value: total, kind: 'currency' },
        { label: 'Expenses', value: rows.length, kind: 'number' },
        { label: 'First expense', value: rows.at(-1)?.date ?? '', kind: 'date' },
        { label: 'Latest expense', value: rows[0]?.date ?? '', kind: 'date' },
      ],
      sections: [
        {
          id: 'ledger',
          title: 'Expenses',
          columns: [
            { key: 'date', label: 'Date', kind: 'date' },
            { key: 'category', label: 'Category', kind: 'category' },
            { key: 'amount', label: 'Amount', kind: 'currency' },
            { key: 'description', label: 'Description', kind: 'text' },
          ],
          rows: rows.map((e) => ({ date: e.date, category: e.category, amount: e.amount, description: e.description })),
          totals: { date: '', category: 'Total', amount: total, description: '' },
        },
      ],
      notes: [],
    };
  },
};

export const TEMPLATES: Record<TemplateId, TemplateDef> = {
  'monthly-summary': monthlySummary,
  'tax-report': taxReport,
  'category-analysis': categoryAnalysis,
  'full-ledger': fullLedger,
};

export const TEMPLATE_ORDER: TemplateId[] = ['monthly-summary', 'tax-report', 'category-analysis', 'full-ledger'];

export function buildReport(templateId: TemplateId, expenses: Expense[], params: TemplateParams, now = new Date()): ReportModel {
  return TEMPLATES[templateId].build(expenses, params, now);
}
