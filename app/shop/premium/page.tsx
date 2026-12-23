import type { Metadata } from 'next';
import { getProductsByCategory } from '@/data/products';
import { siteConfig } from '@/data/config';
import { ProductGrid } from '@/components/shop/ProductGrid';
import { PageHeader } from '@/components/ui/Parallax';

export const metadata: Metadata = {
  title: 'Aplikasi Premium',
  description:
    `Aplikasi premium murah — ${siteConfig.brand} : Netflix, Spotify, YouTube, Canva, CapCut, dan lainnya.`,
  alternates: { canonical: '/shop/premium' },
};

export default function ShopPremiumPage() {
  const products = getProductsByCategory('premium');
  return (
    <>
      <PageHeader eyebrow="KATEGORI" title="Aplikasi" accent="Premium" word="PREMIUM" sub={<>Akun premium dari aplikasi favoritmu dengan harga terbaik. Order via WhatsApp, data dikirim secepatnya setelah pembayaran terverifikasi.<span className="mt-3 block font-mono text-[10px] tracking-widest text-faint">{products.length} PRODUK TERSEDIA</span></>} />
      <section className="relative pb-24">
        <div className="mx-auto max-w-7xl px-6">
          <ProductGrid products={products} initialCategory="premium" />
        </div>
      </section>
    </>
  );
}
