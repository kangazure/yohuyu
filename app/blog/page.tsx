import type { Metadata } from 'next';
import { getAllPosts, getCategoriesWithCount } from '@/lib/blog';
import { siteConfig } from '@/data/config';
import { BlogExplorer } from '@/components/blog/BlogExplorer';
import { PageHeader } from '@/components/ui/Parallax';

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
    <>
      <PageHeader eyebrow="BLOG TEKNOLOGI" title="Artikel &" accent="Tutorial" word="BLOG" sub="Catatan tentang jaringan, keamanan siber, Linux, dan pengembangan web, ditulis langsung dari pengalaman lapangan." />
      <section className="relative pb-24">
        <div className="mx-auto max-w-7xl px-6">
          <BlogExplorer posts={posts} categories={categories} />
        </div>
      </section>
    </>
  );
}
