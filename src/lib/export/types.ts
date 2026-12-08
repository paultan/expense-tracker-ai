import type { Category, Expense } from '@/types/expense';

export type ExportFormat = 'csv' | 'json' | 'pdf';

export type ExportSort = 'date-asc' | 'date-desc' | 'amount-desc';

/** What to export: the user's selection, independent of output format. */
export interface ExportCriteria {
  /** Inclusive YYYY-MM-DD lower bound, or '' for no bound. */
  startDate: string;
  /** Inclusive YYYY-MM-DD upper bound, or '' for no bound. */
  endDate: string;
  categories: Category[];
  sort: ExportSort;
}

export interface CategorySummary {
  category: Category;
  count: number;
  total: number;
  /** Fraction of the grand total, 0–1. */
  share: number;
}

export interface ExportSummary {
  count: number;
  total: number;
  average: number;
  /** Earliest / latest expense date actually present in the selection. */
  firstDate: string | null;
  lastDate: string | null;
  /** Only categories that have at least one record, in canonical order. */
  byCategory: CategorySummary[];
}

/** Everything a format needs to render a file. */
export interface ExportDataset {
  rows: Expense[];
  summary: ExportSummary;
  criteria: ExportCriteria;
  generatedAt: Date;
}

export interface Exporter {
  format: ExportFormat;
  label: string;
  description: string;
  extension: string;
  mimeType: string;
  build: (dataset: ExportDataset) => Promise<Blob>;
}
