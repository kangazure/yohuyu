import type { Metadata } from 'next';
import { ToolsApp } from '@/components/tools/ToolsApp';
import { PageHeader } from '@/components/ui/Parallax';

export const metadata: Metadata = {
  title: 'Tools',
  description: 'Alat bantu cek penipuan (pesan, tautan, domain, IP, header email, metadata foto, hash bukti, laporan) serta tools PDF dan gambar.',
  alternates: { canonical: '/tools' },
};

export default function ToolsPage() {
  return (
    <>
      <PageHeader eyebrow="ZERO666XP / TOOLKIT" title="Tools" word="TOOLS" sub="Hitung redaman fiber optik, cek penipuan, dan olah PDF atau gambar. Tanpa daftar. File PDF, gambar, dan bukti diproses di perangkatmu dan tidak diunggah." />
      <section className="relative px-5 pb-24 md:px-8">
        <div className="relative mx-auto max-w-6xl rounded-3xl border border-line bg-[#0a0a0a] p-4 [color-scheme:dark] md:p-8">
          <ToolsApp />
        </div>
      </section>
    </>
  );
}
