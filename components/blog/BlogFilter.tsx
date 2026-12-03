'use client';

import { cn } from '@/lib/utils';
import type { CategoryCount } from '@/lib/blog';

interface BlogFilterProps {
  categories: CategoryCount[];
  active: string | null;
  onSelect: (category: string | null) => void;
}

/** Filter kategori artikel */
export function BlogFilter({ categories, active, onSelect }: BlogFilterProps) {
  const allCount = categories.reduce((sum, c) => sum + c.count, 0);

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter kategori artikel">
      <button
        type="button"
        onClick={() => onSelect(null)}
        className={cn(
          'rounded-full border px-4 py-2 text-[11px] font-semibold tracking-[0.12em] transition-all duration-300',
          active === null
            ? 'border-accent bg-accent text-white shadow-[0_0_20px_rgba(139,92,246,0.45)]'
            : 'border-line bg-surface/60 text-muted hover:border-accent/50 hover:text-fg'
        )}
      >
        SEMUA ({allCount})
      </button>
      {categories.map((c) => {
        const isActive = active === c.category;
        return (
          <button
            key={c.category}
            type="button"
            onClick={() => onSelect(isActive ? null : c.category)}
            className={cn(
              'rounded-full border px-4 py-2 text-[11px] font-semibold tracking-[0.12em] transition-all duration-300',
              isActive
                ? 'border-accent bg-accent text-white shadow-[0_0_20px_rgba(139,92,246,0.45)]'
                : 'border-line bg-surface/60 text-muted hover:border-accent/50 hover:text-fg'
            )}
          >
            {c.category} ({c.count})
          </button>
        );
      })}
    </div>
  );
}
