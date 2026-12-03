import type { Metadata } from 'next';
import { getAllPosts, getCategoriesWithCount } from '@/lib/blog';
import { siteConfig } from '@/data/config';
import { BlogExplorer } from '@/components/blog/BlogExplorer';

export const metadata: Metadata = {
  title: 'Blog',
  description:
    `Artikel ${siteConfig.brand} — tutorial networking, MikroTik, GPON/OLT, cyber security, Kali Linux, Docker, web development, dan cara membeli produk digital dengan aman.`,
  alternates: { canonical: '/blog' },
};

export default function BlogPage() {
  const posts = getAllPosts();
  const categories = getCategoriesWithCount(posts);

  return (
    <section className="relative pt-32 pb-24">
      <div className="pointer-events-none absolute -top-32 left-1/3 h-96 w-96 rounded-full bg-neon/10 blur-3xl" />

      <div className="mx-auto max-w-7xl px-6">
        <BlogExplorer posts={posts} categories={categories}>
          <div>
            <p className="font-mono text-[10px] tracking-[0.35em] text-neon">BLOG TEKNOLOGI</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-fg md:text-4xl">
              Artikel & <span className="text-accent">Tutorial</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
              Catatan tentang jaringan, keamanan siber, Linux, dan pengembangan web — ditulis
              langsung dari pengalaman lapangan.
            </p>
          </div>
        </BlogExplorer>
      </div>
    </section>
  );
}
