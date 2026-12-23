import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { getProductsByCategory } from '@/data/products';
import { siteConfig } from '@/data/config';
import { ProductGrid } from '@/components/shop/ProductGrid';
import { PageHeader } from '@/components/ui/Parallax';

export const metadata: Metadata = {
  title: 'Toko Shopee',
  description:
    `Belanja melalui toko Shopee ${siteConfig.brand} — jasa digital dengan transaksi terjamin Shopee.`,
  alternates: { canonical: '/shop/shopee' },
};

export default function ShopShopeePage() {
  const products = getProductsByCategory('shopee');
  const isPlaceholder = siteConfig.shopeeUrl === 'YOUR_SHOPEE_URL';

  return (
    <>
      <PageHeader eyebrow="KATEGORI" title="Toko" accent="Shopee" word="SHOPEE" sub="Belanja melalui toko Shopee. Transaksi dijamin oleh proteksi Shopee, aman untuk pembeli." />
      <section className="relative pb-24">
        <div className="mx-auto max-w-7xl px-6">
        <div className="card-glass inline-flex flex-wrap items-center gap-4 rounded-2xl border border-line p-6">
          <div>
            <p className="text-sm font-bold text-fg">Toko Resmi {siteConfig.brand}</p>
            <p className="mt-1 text-xs text-muted">
              {isPlaceholder
                ? 'Link toko belum diisi — hubungi admin untuk detail Shopee.'
                : 'Klik tombol di bawah untuk langsung menuju toko.'}
            </p>
          </div>
          <a
            href={siteConfig.shopeeUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={isPlaceholder}
            className={
              'inline-flex items-center gap-2 rounded-xl px-6 py-3 text-xs font-semibold tracking-[0.12em] transition-all active:scale-[0.98] ' +
              (isPlaceholder
                ? 'pointer-events-none border border-line bg-surface/60 text-faint'
                : 'bg-orange-500 text-white shadow-[0_0_28px_rgba(249,115,22,0.4)] hover:bg-orange-600')
            }
          >
            <ExternalLink size={14} />
            BELI DI SHOPEE
          </a>
        </div>

        <div className="mt-12">
          <ProductGrid products={products} initialCategory="shopee" />
        </div>
      </div>
    </section>
    </>
  );
}
