import type { Expense } from '@/types/expense';
import { escapeCsv } from '@/lib/csv';
import type { Exporter } from '../types';

export const CSV_COLUMNS = ['Date', 'Category', 'Amount', 'Description'] as const;

export function toCsvText(rows: Expense[]): string {
  const lines = rows.map((e) => [e.date, e.category, e.amount.toFixed(2), escapeCsv(e.description)].join(','));
  return [CSV_COLUMNS.join(','), ...lines].join('\r\n');
}

export const csvExporter: Exporter = {
  format: 'csv',
  label: 'CSV',
  description: 'Opens in Excel, Numbers or Google Sheets',
  extension: 'csv',
  mimeType: 'text/csv;charset=utf-8',
  // Leading BOM so Excel detects UTF-8.
  build: async ({ rows }) => new Blob(['﻿' + toCsvText(rows)], { type: 'text/csv;charset=utf-8' }),
};
