'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { BlogMeta } from '@/data/types';
import type { CategoryCount } from '@/lib/blog';
import { BlogGrid } from './BlogGrid';
import { BlogSearch } from './BlogSearch';
import { BlogFilter } from './BlogFilter';

interface Props {
  posts: BlogMeta[];
  categories: CategoryCount[];
  children?: ReactNode;
}

/** Pencarian & filter di browser, sehingga /blog bisa dibuat statis saat build */
export function BlogExplorer({ posts, categories, children }: Props) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQ(params.get('q') ?? '');
    setCat(params.get('cat'));
  }, []);

  function apply(nextQ: string, nextCat: string | null) {
    setQ(nextQ);
    setCat(nextCat);
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set('q', nextQ.trim());
    if (nextCat) params.set('cat', nextCat);
    const query = params.toString();
    window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
  }

  const query = q.trim().toLowerCase();
  const filtered = posts.filter((post) => {
    if (cat && post.category !== cat) return false;
    if (!query) return true;
    return (
      post.title.toLowerCase().includes(query) ||
      post.description.toLowerCase().includes(query) ||
      post.tags.some((t) => t.toLowerCase().includes(query))
    );
  });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        {children}
        <BlogSearch value={q} onChange={(next) => apply(next, null)} />
      </div>

      <div className="mt-10">
        <BlogFilter categories={categories} active={cat} onSelect={(next) => apply('', next)} />
      </div>

      <p className="mt-8 font-mono text-[11px] tracking-widest text-faint">
        {filtered.length} ARTIKEL DITEMUKAN
      </p>

      <div className="mt-6">
        <BlogGrid posts={filtered} />
      </div>
    </>
  );
}
