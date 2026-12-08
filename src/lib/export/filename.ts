import { CATEGORIES } from '@/types/expense';
import { todayKey } from '@/lib/format';
import type { ExportCriteria } from './types';

// Characters that are illegal in file names on Windows/macOS, plus control characters.
// eslint-disable-next-line no-control-regex
const ILLEGAL = /[<>:"/\\|?*\u0000-\u001f]/g;
const KNOWN_EXTENSION = /\.(csv|json|pdf)$/i;
const MAX_LENGTH = 120;

/** Cleans a user-typed base name. Returns '' when nothing usable is left. */
export function sanitizeBaseName(raw: string): string {
  return raw
    .trim()
    .replace(KNOWN_EXTENSION, '')
    .replace(ILLEGAL, '-')
    .replace(/\s+/g, ' ')
    .replace(/-{2,}/g, '-')
    .slice(0, MAX_LENGTH)
    .replace(/^[\s.-]+|[\s.-]+$/g, '');
}

/** A descriptive default such as `expenses_2026-01-01_to_2026-03-31_food-bills`. */
export function suggestBaseName(c: Pick<ExportCriteria, 'startDate' | 'endDate' | 'categories'>, today = todayKey()): string {
  let name = 'expenses';
  if (c.startDate && c.endDate) name += `_${c.startDate}_to_${c.endDate}`;
  else if (c.startDate) name += `_from_${c.startDate}`;
  else if (c.endDate) name += `_through_${c.endDate}`;
  else name += `_${today}`;

  if (c.categories.length > 0 && c.categories.length < CATEGORIES.length && c.categories.length <= 2) {
    name += `_${c.categories.map((x) => x.toLowerCase()).join('-')}`;
  }
  return name;
}

export function buildFilename(rawBase: string, extension: string, fallback: string): string {
  return `${sanitizeBaseName(rawBase) || fallback}.${extension}`;
}
