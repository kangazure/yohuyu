import type { Metadata } from 'next';
import { ToolsApp } from '@/components/tools/ToolsApp';

export const metadata: Metadata = {
  title: 'Tools',
  description: 'Alat bantu cek penipuan (pesan, tautan, domain, IP, header email, metadata foto, hash bukti, laporan) serta tools PDF dan gambar.',
  alternates: { canonical: '/tools' },
};

export default function ToolsPage() {
  return (
    <section className="relative overflow-hidden bg-[#08080a] px-5 pb-24 pt-28 [color-scheme:dark] md:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 right-[-10%] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(220,38,38,0.28),transparent_65%)]" />
      <div className="relative mx-auto max-w-6xl">
        <p className="font-mono text-[10px] tracking-[0.35em] text-red-400">ZERO666XP / TOOLKIT</p>
        <h1 className="mt-3 text-4xl font-black uppercase tracking-tighter text-white md:text-6xl">Tools</h1>
        <p className="mt-3 max-w-xl text-sm text-white/50">Cek penipuan, kumpulkan bukti, dan olah PDF atau gambar. Tanpa daftar. File PDF, gambar, dan bukti diproses di perangkatmu dan tidak diunggah.</p>
        <ToolsApp />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-void to-transparent" />
    </section>
  );
}
