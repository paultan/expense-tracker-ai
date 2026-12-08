'use client';

import { Search, X } from 'lucide-react';
import { CATEGORIES, DEFAULT_FILTERS, type ExpenseFilters, type SortKey } from '@/types/expense';
import { todayKey } from '@/lib/format';
import { input, inputState } from '../ui/styles';

interface Props {
  filters: ExpenseFilters;
  onChange: (next: ExpenseFilters) => void;
}

const SORTS: Array<{ value: SortKey; label: string }> = [
  { value: 'date-desc', label: 'Newest first' },
  { value: 'date-asc', label: 'Oldest first' },
  { value: 'amount-desc', label: 'Highest amount' },
  { value: 'amount-asc', label: 'Lowest amount' },
];

const field = `${input} ${inputState(false)}`;
const small = 'mb-1 block text-xs font-medium text-slate-500';

export function FilterBar({ filters, onChange }: Props) {
  const set = <K extends keyof ExpenseFilters>(key: K, value: ExpenseFilters[K]) => onChange({ ...filters, [key]: value });
  const rangeInvalid = !!filters.startDate && !!filters.endDate && filters.startDate > filters.endDate;
  const active =
    filters.search !== '' || filters.category !== 'All' || filters.startDate !== '' || filters.endDate !== '';

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="sm:col-span-2 lg:col-span-4">
          <label htmlFor="filter-search" className={small}>
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              id="filter-search"
              type="search"
              placeholder="Search descriptions…"
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              className={`${field} pl-9`}
            />
          </div>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-category" className={small}>
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => set('category', e.target.value as ExpenseFilters['category'])}
            className={field}
          >
            <option value="All">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-start" className={small}>
            From
          </label>
          <input
            id="filter-start"
            type="date"
            value={filters.startDate}
            max={filters.endDate || todayKey()}
            onChange={(e) => set('startDate', e.target.value)}
            className={`${input} ${inputState(rangeInvalid)}`}
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-end" className={small}>
            To
          </label>
          <input
            id="filter-end"
            type="date"
            value={filters.endDate}
            min={filters.startDate || undefined}
            onChange={(e) => set('endDate', e.target.value)}
            className={`${input} ${inputState(rangeInvalid)}`}
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-sort" className={small}>
            Sort by
          </label>
          <select id="filter-sort" value={filters.sort} onChange={(e) => set('sort', e.target.value as SortKey)} className={field}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {(rangeInvalid || active) && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {rangeInvalid && <p className="text-red-600">The start date is after the end date.</p>}
          {active && (
            <button
              onClick={() => onChange({ ...DEFAULT_FILTERS, sort: filters.sort })}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-slate-600 hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden /> Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
