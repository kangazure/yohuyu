import type { Metadata } from 'next';
import { ToolsBoard } from '@/components/tools/ToolsBoard';

export const metadata: Metadata = {
  title: 'Tools Jaringan',
  description: 'Kalkulator subnet, konversi dan validator IP, DNS lookup, generator password, dan lainnya.',
  alternates: { canonical: '/tools' },
};

export default function ToolsPage() {
  return (
    <section className="relative px-5 pb-24 pt-28 md:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="font-mono text-[10px] tracking-[0.35em] text-neon">TOOLS</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-fg md:text-5xl">Tools Jaringan</h1>
        <p className="mt-3 max-w-xl text-sm text-muted">Gratis dan tanpa daftar. Selain yang bertanda Online, semua dihitung di browser Anda.</p>
        <ToolsBoard />
      </div>
    </section>
  );
}
