import type { Category, ExpenseInput } from '@/types/expense';
import { toDateKey } from './format';

const TEMPLATES: Array<[Category, string, number, number]> = [
  ['Food', 'Grocery run', 45, 140],
  ['Food', 'Lunch with coworkers', 12, 35],
  ['Food', 'Coffee', 4, 8],
  ['Food', 'Dinner out', 30, 90],
  ['Transportation', 'Gas', 35, 65],
  ['Transportation', 'Rideshare', 12, 40],
  ['Transportation', 'Transit pass', 50, 90],
  ['Entertainment', 'Movie tickets', 18, 40],
  ['Entertainment', 'Streaming subscription', 10, 20],
  ['Entertainment', 'Concert', 60, 150],
  ['Shopping', 'Clothing', 30, 160],
  ['Shopping', 'Home supplies', 15, 70],
  ['Shopping', 'Electronics accessory', 20, 120],
  ['Bills', 'Electricity bill', 70, 140],
  ['Bills', 'Internet', 60, 80],
  ['Bills', 'Phone plan', 40, 70],
  ['Other', 'Gift', 20, 80],
  ['Other', 'Haircut', 25, 45],
];

/** Deterministic-ish demo data spread across the last ~5 months, never in the future. */
export function generateSampleExpenses(count = 45): ExpenseInput[] {
  const today = new Date();
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  return Array.from({ length: count }, () => {
    const [category, description, min, max] = TEMPLATES[Math.floor(rand() * TEMPLATES.length)];
    const daysAgo = Math.floor(rand() * 150);
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo);
    return {
      category,
      description,
      date: toDateKey(date),
      amount: Math.round((min + rand() * (max - min)) * 100) / 100,
    };
  });
}
