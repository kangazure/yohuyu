import type { Metadata } from 'next';
import { products } from '@/data/products';
import { siteConfig } from '@/data/config';
import { ProductGrid } from '@/components/shop/ProductGrid';
import { PageHeader } from '@/components/ui/Parallax';

export const metadata: Metadata = {
  title: 'Shop',
  description:
    `Online shop ${siteConfig.brand} — aplikasi premium (Netflix, Spotify, Canva, CapCut, dan lainnya) plus jasa digital. Harga mulai ratusan rupiah.`,
  alternates: { canonical: '/shop' },
};

export default function ShopPage() {
  return (
    <>
      <PageHeader
        eyebrow="ONLINE SHOP"
        title="Semua Kebutuhan"
        accent="Digital"
        word="SHOP"
        sub={<>Aplikasi premium, jasa boosting, dan produk digital lainnya. Proses cepat, harga bersahabat.<span className="mt-3 block font-mono text-[10px] tracking-widest text-faint">{products.length} PRODUK TERSEDIA</span></>}
      />
      <section className="relative pb-24">
        <div className="mx-auto max-w-7xl px-6">
        <ProductGrid products={products} />
      </div>
    </section>
    </>
  );
}
