import type { Category } from '@/types/expense';
import { CATEGORY_META } from '@/lib/categories';

export function CategoryBadge({ category }: { category: Category }) {
  const { icon: Icon, badge } = CATEGORY_META[category];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${badge}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {category}
    </span>
  );
}
