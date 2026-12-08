import { csvExporter } from './formats/csv';
import { jsonExporter } from './formats/json';
import { pdfExporter } from './formats/pdf';
import type { Exporter, ExportFormat } from './types';

export const EXPORTERS: Record<ExportFormat, Exporter> = {
  csv: csvExporter,
  json: jsonExporter,
  pdf: pdfExporter,
};

export const EXPORT_FORMATS = Object.keys(EXPORTERS) as ExportFormat[];

export * from './types';
export { buildDataset, describeCategories, inDateRange, selectExpenses, summarizeRows, validateCriteria, SORT_OPTIONS } from './select';
export { describeRange, presetRange, RANGE_PRESETS, type RangePresetId } from './presets';
export { buildFilename, sanitizeBaseName, suggestBaseName } from './filename';
export { formatBytes, saveBlob } from './download';
export { toCsvText } from './formats/csv';
export { toJsonText } from './formats/json';
