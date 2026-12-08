import {
  Car,
  Film,
  MoreHorizontal,
  Receipt,
  ShoppingBag,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import type { Category } from '@/types/expense';

interface CategoryMeta {
  /** Chart color — validated categorical palette, fixed order (never cycled). */
  color: string;
  icon: LucideIcon;
  /** Tailwind classes for the soft badge background */
  badge: string;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  Food: { color: '#257de0', icon: UtensilsCrossed, badge: 'bg-blue-50 text-blue-800 ring-blue-200' },
  Transportation: { color: '#f47230', icon: Car, badge: 'bg-orange-50 text-orange-800 ring-orange-200' },
  Entertainment: { color: '#00b894', icon: Film, badge: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  Shopping: { color: '#f2a600', icon: ShoppingBag, badge: 'bg-amber-50 text-amber-800 ring-amber-200' },
  Bills: { color: '#ee7fac', icon: Receipt, badge: 'bg-pink-50 text-pink-800 ring-pink-200' },
  Other: { color: '#008a17', icon: MoreHorizontal, badge: 'bg-green-50 text-green-800 ring-green-200' },
};
