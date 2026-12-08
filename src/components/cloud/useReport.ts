'use client';

import { useMemo } from 'react';
import { useExpenses } from '@/context/ExpensesContext';
import { buildReport } from '@/lib/cloud/templates';
import type { TemplateId, TemplateParams } from '@/lib/cloud/types';

/** Builds a report from live expenses; rebuilt when data or inputs change. */
export function useReport(templateId: TemplateId, params: TemplateParams) {
  const { expenses } = useExpenses();
  const { year, month } = params;
  return useMemo(() => buildReport(templateId, expenses, { year, month }), [templateId, expenses, year, month]);
}
