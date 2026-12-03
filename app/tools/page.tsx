import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Wrench } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Tools',
  description: 'Halaman tools segera hadir.',
  alternates: { canonical: '/tools' },
};

export default function ToolsPage() {
  return (
    <section className="relative flex min-h-[70dvh] flex-col items-center justify-center px-6 pt-32 pb-24 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-surface/60">
        <Wrench size={28} className="text-accent" />
      </span>
      <p className="mt-6 font-mono text-[10px] tracking-[0.35em] text-neon">TOOLS</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight text-fg md:text-5xl">Coming Soon</h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
        Tools sedang disiapkan. Nantikan, ya.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.15em] text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft size={14} />
        KEMBALI KE HOME
      </Link>
    </section>
  );
}
