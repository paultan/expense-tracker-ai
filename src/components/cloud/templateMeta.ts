import { CalendarDays, Landmark, PieChart, ScrollText, type LucideIcon } from 'lucide-react';
import type { TemplateId } from '@/lib/cloud/types';

export const TEMPLATE_UI: Record<TemplateId, { icon: LucideIcon; accent: string; soft: string }> = {
  'monthly-summary': { icon: CalendarDays, accent: '#2370cd', soft: 'from-brand-50 to-white' },
  'tax-report': { icon: Landmark, accent: '#059669', soft: 'from-emerald-50 to-white' },
  'category-analysis': { icon: PieChart, accent: '#7c3aed', soft: 'from-violet-50 to-white' },
  'full-ledger': { icon: ScrollText, accent: '#475569', soft: 'from-slate-100 to-white' },
};
