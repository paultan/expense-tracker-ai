import { CATEGORIES, type Category, type Expense, type ExpenseFilters } from '@/types/expense';
import { monthKey, parseLocalDate, toDateKey } from './format';

export function sum(expenses: Expense[]): number {
  // Work in cents to avoid floating-point drift.
  return expenses.reduce((acc, e) => acc + Math.round(e.amount * 100), 0) / 100;
}

export function filterExpenses(expenses: Expense[], f: ExpenseFilters): Expense[] {
  const q = f.search.trim().toLowerCase();
  const result = expenses.filter((e) => {
    if (f.category !== 'All' && e.category !== f.category) return false;
    if (f.startDate && e.date < f.startDate) return false;
    if (f.endDate && e.date > f.endDate) return false;
    if (q && !e.description.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q)) return false;
    return true;
  });

  return result.sort((a, b) => {
    switch (f.sort) {
      case 'date-asc':
        return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
      case 'amount-desc':
        return b.amount - a.amount;
      case 'amount-asc':
        return a.amount - b.amount;
      default:
        return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
    }
  });
}

export interface CategoryTotal {
  category: Category;
  total: number;
  count: number;
  share: number;
}

export function totalsByCategory(expenses: Expense[]): CategoryTotal[] {
  const grand = sum(expenses);
  // Keep fixed category order so each category keeps its color slot.
  return CATEGORIES.map((category) => {
    const items = expenses.filter((e) => e.category === category);
    const total = sum(items);
    return { category, total, count: items.length, share: grand > 0 ? total / grand : 0 };
  });
}

export interface MonthTotal {
  key: string;
  total: number;
  count: number;
}

/** Totals for the last `months` calendar months, oldest first, including empty months. */
export function totalsByMonth(expenses: Expense[], months = 6, now = new Date()): MonthTotal[] {
  const keys: string[] = [];
  for (let i = months - 1; i >= 0; i--) {
    keys.push(monthKey(toDateKey(new Date(now.getFullYear(), now.getMonth() - i, 1))));
  }
  return keys.map((key) => {
    const items = expenses.filter((e) => monthKey(e.date) === key);
    return { key, total: sum(items), count: items.length };
  });
}

export interface Summary {
  total: number;
  count: number;
  thisMonth: number;
  lastMonth: number;
  /** null when last month had no spending */
  monthChange: number | null;
  dailyAverage: number;
  topCategory: CategoryTotal | null;
}

export function summarize(expenses: Expense[], now = new Date()): Summary {
  const thisKey = monthKey(toDateKey(now));
  const lastKey = monthKey(toDateKey(new Date(now.getFullYear(), now.getMonth() - 1, 1)));
  const thisMonthItems = expenses.filter((e) => monthKey(e.date) === thisKey);
  const thisMonth = sum(thisMonthItems);
  const lastMonth = sum(expenses.filter((e) => monthKey(e.date) === lastKey));
  const top = totalsByCategory(thisMonthItems.length ? thisMonthItems : expenses)
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total)[0];

  return {
    total: sum(expenses),
    count: expenses.length,
    thisMonth,
    lastMonth,
    monthChange: lastMonth > 0 ? (thisMonth - lastMonth) / lastMonth : null,
    dailyAverage: thisMonth / now.getDate(),
    topCategory: top ?? null,
  };
}

export function isFutureDate(value: string): boolean {
  return parseLocalDate(value) > new Date();
}
