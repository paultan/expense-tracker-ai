'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useReducer } from 'react';
import { CATEGORIES, type Category, type Expense } from '@/types/expense';
import {
  EXPORTERS,
  buildFilename,
  inDateRange,
  presetRange,
  selectExpenses,
  suggestBaseName,
  summarizeRows,
  validateCriteria,
  type ExportCriteria,
  type ExportFormat,
  type ExportSort,
  type RangePresetId,
} from '@/lib/export';

const PREFS_KEY = 'expense-tracker.export-prefs';

interface FormState {
  format: ExportFormat;
  sort: ExportSort;
  preset: RangePresetId;
  startDate: string;
  endDate: string;
  categories: Category[];
  /** null = follow the suggested name as the selection changes. */
  filename: string | null;
}

type Action =
  | { type: 'format'; format: ExportFormat }
  | { type: 'sort'; sort: ExportSort }
  | { type: 'preset'; preset: RangePresetId }
  | { type: 'startDate' | 'endDate'; value: string }
  | { type: 'toggleCategory'; category: Category }
  | { type: 'categories'; categories: Category[] }
  | { type: 'filename'; value: string | null };

function reducer(state: FormState, action: Action): FormState {
  switch (action.type) {
    case 'format':
      return { ...state, format: action.format };
    case 'sort':
      return { ...state, sort: action.sort };
    case 'preset':
      return { ...state, preset: action.preset, ...presetRange(action.preset) };
    case 'startDate':
    case 'endDate':
      return { ...state, preset: 'custom', [action.type]: action.value };
    case 'toggleCategory': {
      const on = state.categories.includes(action.category);
      // Keep canonical order so names and summaries are stable.
      return {
        ...state,
        categories: CATEGORIES.filter((c) => (c === action.category ? !on : state.categories.includes(c))),
      };
    }
    case 'categories':
      return { ...state, categories: CATEGORIES.filter((c) => action.categories.includes(c)) };
    case 'filename':
      return { ...state, filename: action.value };
  }
}

function loadPrefs(): Pick<FormState, 'format' | 'sort'> {
  const fallback = { format: 'csv' as ExportFormat, sort: 'date-asc' as ExportSort };
  try {
    const raw = JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? 'null');
    return {
      format: raw?.format in EXPORTERS ? raw.format : fallback.format,
      sort: ['date-asc', 'date-desc', 'amount-desc'].includes(raw?.sort) ? raw.sort : fallback.sort,
    };
  } catch {
    return fallback;
  }
}

function init(): FormState {
  return { ...loadPrefs(), preset: 'all', startDate: '', endDate: '', categories: [...CATEGORIES], filename: null };
}

/** All export-dialog state plus the derived selection, summary and file name. Client-only. */
export function useExportForm(expenses: Expense[]) {
  const [state, dispatch] = useReducer(reducer, undefined, init);
  const { format, sort, startDate, endDate, categories } = state;

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify({ format, sort }));
    } catch {
      // Preferences are a nicety; ignore storage failures.
    }
  }, [format, sort]);

  const criteria = useMemo<ExportCriteria>(() => ({ startDate, endDate, categories, sort }), [startDate, endDate, categories, sort]);
  const error = validateCriteria(criteria);

  // Recomputing the preview is cheap, but deferring keeps typing in date fields snappy on big datasets.
  const deferredCriteria = useDeferredValue(criteria);
  const isUpdating = deferredCriteria !== criteria;

  const rows = useMemo(() => selectExpenses(expenses, deferredCriteria), [expenses, deferredCriteria]);
  const summary = useMemo(() => summarizeRows(rows), [rows]);

  /** Per-category record counts inside the current date range, for the category chips. */
  const categoryCounts = useMemo(() => {
    const counts = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
    for (const e of expenses) if (inDateRange(e, deferredCriteria.startDate, deferredCriteria.endDate)) counts[e.category]++;
    return counts;
  }, [expenses, deferredCriteria.startDate, deferredCriteria.endDate]);

  const exporter = EXPORTERS[format];
  const suggestedName = suggestBaseName(criteria);
  const baseName = state.filename ?? suggestedName;
  const filename = buildFilename(baseName, exporter.extension, suggestedName);

  return {
    state,
    criteria,
    error,
    rows,
    summary,
    isUpdating,
    categoryCounts,
    exporter,
    baseName,
    suggestedName,
    filename,
    setFormat: useCallback((f: ExportFormat) => dispatch({ type: 'format', format: f }), []),
    setSort: useCallback((s: ExportSort) => dispatch({ type: 'sort', sort: s }), []),
    setPreset: useCallback((p: RangePresetId) => dispatch({ type: 'preset', preset: p }), []),
    setStartDate: useCallback((v: string) => dispatch({ type: 'startDate', value: v }), []),
    setEndDate: useCallback((v: string) => dispatch({ type: 'endDate', value: v }), []),
    toggleCategory: useCallback((c: Category) => dispatch({ type: 'toggleCategory', category: c }), []),
    setCategories: useCallback((c: Category[]) => dispatch({ type: 'categories', categories: c }), []),
    setFilename: useCallback((v: string | null) => dispatch({ type: 'filename', value: v }), []),
  };
}

export type ExportForm = ReturnType<typeof useExportForm>;
