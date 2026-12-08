import { formatDate, toDateKey } from '@/lib/format';

export type RangePresetId = 'all' | 'this-month' | 'last-month' | 'last-90' | 'ytd' | 'last-year' | 'custom';

export const RANGE_PRESETS: { id: RangePresetId; label: string }[] = [
  { id: 'all', label: 'All time' },
  { id: 'this-month', label: 'This month' },
  { id: 'last-month', label: 'Last month' },
  { id: 'last-90', label: 'Last 90 days' },
  { id: 'ytd', label: 'Year to date' },
  { id: 'last-year', label: 'Last year' },
  { id: 'custom', label: 'Custom' },
];

/** Resolves a preset to concrete inclusive bounds. `custom` returns null: keep whatever the user typed. */
export function presetRange(id: RangePresetId, now = new Date()): { startDate: string; endDate: string } | null {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  switch (id) {
    case 'all':
      return { startDate: '', endDate: '' };
    case 'this-month':
      return { startDate: toDateKey(new Date(y, m, 1)), endDate: toDateKey(new Date(y, m + 1, 0)) };
    case 'last-month':
      return { startDate: toDateKey(new Date(y, m - 1, 1)), endDate: toDateKey(new Date(y, m, 0)) };
    case 'last-90':
      return { startDate: toDateKey(new Date(y, m, d - 89)), endDate: toDateKey(now) };
    case 'ytd':
      return { startDate: toDateKey(new Date(y, 0, 1)), endDate: toDateKey(now) };
    case 'last-year':
      return { startDate: toDateKey(new Date(y - 1, 0, 1)), endDate: toDateKey(new Date(y - 1, 11, 31)) };
    case 'custom':
      return null;
  }
}

export function describeRange(startDate: string, endDate: string): string {
  if (!startDate && !endDate) return 'All dates';
  if (startDate && endDate) return startDate === endDate ? formatDate(startDate) : `${formatDate(startDate)} – ${formatDate(endDate)}`;
  return startDate ? `From ${formatDate(startDate)}` : `Through ${formatDate(endDate)}`;
}
