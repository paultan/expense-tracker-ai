import type { Exporter, ExportDataset } from '../types';

export const JSON_SCHEMA_VERSION = 1;

/** Shape of the exported JSON document, kept stable for anyone scripting against it. */
export function toJsonDocument({ rows, summary, criteria, generatedAt }: ExportDataset) {
  return {
    schemaVersion: JSON_SCHEMA_VERSION,
    generatedAt: generatedAt.toISOString(),
    currency: 'USD',
    filters: {
      startDate: criteria.startDate || null,
      endDate: criteria.endDate || null,
      categories: criteria.categories,
      sort: criteria.sort,
    },
    summary: {
      count: summary.count,
      total: summary.total,
      average: summary.average,
      firstDate: summary.firstDate,
      lastDate: summary.lastDate,
      byCategory: summary.byCategory.map(({ category, count, total }) => ({ category, count, total })),
    },
    expenses: rows.map((e) => ({
      id: e.id,
      date: e.date,
      category: e.category,
      amount: e.amount,
      description: e.description,
    })),
  };
}

export function toJsonText(dataset: ExportDataset): string {
  return JSON.stringify(toJsonDocument(dataset), null, 2);
}

export const jsonExporter: Exporter = {
  format: 'json',
  label: 'JSON',
  description: 'Structured data with filters and totals',
  extension: 'json',
  mimeType: 'application/json',
  build: async (dataset) => new Blob([toJsonText(dataset)], { type: 'application/json' }),
};
