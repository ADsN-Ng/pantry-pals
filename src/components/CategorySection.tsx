import type { ReactNode } from 'react';
import type { Category } from '../types/models';
import { CATEGORY_META } from '../lib/categories';

export function CategorySection({
  category,
  count,
  children,
}: {
  category: Category;
  count: number;
  children: ReactNode;
}) {
  const meta = CATEGORY_META[category];
  const headingId = `cat-heading-${category}`;
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-2 flex items-center gap-2 px-1 text-sm font-bold text-ink">
        <span
          aria-hidden
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface-2 text-base"
        >
          {meta.emoji}
        </span>
        {category}
        <span className="text-xs font-semibold text-subtle">{count}</span>
      </h2>
      <ul className="space-y-2">{children}</ul>
    </section>
  );
}
