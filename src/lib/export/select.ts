import { CATEGORIES, type Expense } from '@/types/expense';
import { sum, totalsByCategory } from '@/lib/analytics';
import type { ExportCriteria, ExportDataset, ExportSort, ExportSummary } from './types';

const COMPARATORS: Record<ExportSort, (a: Expense, b: Expense) => number> = {
  'date-asc': (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
  'date-desc': (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  'amount-desc': (a, b) => b.amount - a.amount || b.date.localeCompare(a.date),
};

export const SORT_OPTIONS: { value: ExportSort; label: string }[] = [
  { value: 'date-asc', label: 'Date, oldest first' },
  { value: 'date-desc', label: 'Date, newest first' },
  { value: 'amount-desc', label: 'Amount, largest first' },
];

/** Returns a human-readable problem with the criteria, or null when they are valid. */
export function validateCriteria(c: ExportCriteria): string | null {
  if (c.startDate && c.endDate && c.startDate > c.endDate) return 'Start date must be on or before the end date.';
  if (c.categories.length === 0) return 'Select at least one category.';
  return null;
}

export function inDateRange(e: Expense, startDate: string, endDate: string): boolean {
  return (!startDate || e.date >= startDate) && (!endDate || e.date <= endDate);
}

export function selectExpenses(expenses: Expense[], c: ExportCriteria): Expense[] {
  const categories = new Set(c.categories);
  return expenses.filter((e) => categories.has(e.category) && inDateRange(e, c.startDate, c.endDate)).sort(COMPARATORS[c.sort]);
}

export function summarizeRows(rows: Expense[]): ExportSummary {
  const total = sum(rows);
  let firstDate: string | null = null;
  let lastDate: string | null = null;
  for (const e of rows) {
    if (firstDate === null || e.date < firstDate) firstDate = e.date;
    if (lastDate === null || e.date > lastDate) lastDate = e.date;
  }
  return {
    count: rows.length,
    total,
    average: rows.length ? Math.round((total / rows.length) * 100) / 100 : 0,
    firstDate,
    lastDate,
    byCategory: totalsByCategory(rows).filter((c) => c.count > 0),
  };
}

export function buildDataset(expenses: Expense[], criteria: ExportCriteria, generatedAt = new Date()): ExportDataset {
  const rows = selectExpenses(expenses, criteria);
  return { rows, summary: summarizeRows(rows), criteria, generatedAt };
}

export function describeCategories(categories: readonly string[]): string {
  if (categories.length === CATEGORIES.length) return 'All categories';
  if (categories.length <= 3) return categories.join(', ');
  return `${categories.length} categories`;
}
