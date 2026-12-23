'use client';

import { useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { Fingerprint, FileArchive, FileImage, FileStack, FileText, Globe, Images, Link2, Mail, MapPin, MessageSquareWarning, PhoneCall, Scissors, ScrollText, ShieldAlert, Camera, Calculator, Palette, Radio, Signal, Split, Activity, Network, type LucideIcon } from 'lucide-react';
import { Channels, DomainCheck, EmailHeader, EvidenceHash, IpLookup, LinkCheck, MessageCheck, PhoneCheck, PhotoMeta, ReportBuilder } from './osint';
import { PonMap, CoreColors, DbmConvert, LinkBudget, SignalCheck, SplitterTable, UplinkCheck } from './fiber';
import { CompressImage, CompressPdf, ImageToPdf, MergePdf, PdfToImage, SplitPdf } from './files';

const GROUPS = [{ id: 'FIBER', label: 'TEKNISI FIBER' }, { id: 'OSINT', label: 'OSINT ANTI-PENIPUAN' }, { id: 'PDF', label: 'PDF' }, { id: 'GAMBAR', label: 'GAMBAR' }] as const;

const TOOLS: { id: string; group: (typeof GROUPS)[number]['id']; name: string; desc: string; icon: LucideIcon; View: () => React.ReactNode }[] = [
  { id: 'redaman', group: 'FIBER', name: 'Cek Redaman OLT/ONU', desc: 'Nilai dBm dari OLT atau ONU, langsung tahu bagus, batas, atau buruk.', icon: Signal, View: SignalCheck },
  { id: 'uplink', group: 'FIBER', name: 'Uplink OLT (SFP)', desc: 'Periksa daya Rx dan Tx uplink ke router atau core.', icon: Activity, View: UplinkCheck },
  { id: 'peta', group: 'FIBER', name: 'Peta Jalur PON', desc: 'Gambar jalur OLT, ODC, ODP, ke ONU lengkap dengan daya di tiap titik.', icon: Network, View: PonMap },
  { id: 'budget', group: 'FIBER', name: 'Hitung Link Budget', desc: 'Prediksi redaman dari jarak, splitter, konektor, dan sambungan.', icon: Calculator, View: LinkBudget },
  { id: 'splitter', group: 'FIBER', name: 'Rasio Splitter', desc: 'Tabel rugi splitter PLC dan FBT, plus hitung dua tahap.', icon: Split, View: SplitterTable },
  { id: 'core', group: 'FIBER', name: 'Warna Core', desc: 'Warna serat dan tube dari nomor core kabel FO.', icon: Palette, View: CoreColors },
  { id: 'dbm', group: 'FIBER', name: 'Konversi dBm / mW', desc: 'Ubah daya optik antara dBm dan mW.', icon: Radio, View: DbmConvert },
  { id: 'pesan', group: 'OSINT', name: 'Cek Pesan Penipuan', desc: 'Tempel pesan SMS atau WhatsApp, lihat tanda-tanda penipuannya.', icon: MessageSquareWarning, View: MessageCheck },
  { id: 'tautan', group: 'OSINT', name: 'Analisis Tautan', desc: 'Telusuri tujuan akhir tautan pendek dan periksa ciri situs palsu.', icon: Link2, View: LinkCheck },
  { id: 'domain', group: 'OSINT', name: 'Cek Domain', desc: 'Umur domain, registrar, nameserver, dan catatan DNS.', icon: Globe, View: DomainCheck },
  { id: 'telp', group: 'OSINT', name: 'Nomor Telepon', desc: 'Validasi format dan operator dari awalan nomor.', icon: PhoneCall, View: PhoneCheck },
  { id: 'header', group: 'OSINT', name: 'Header Email', desc: 'Bedah header untuk SPF, DKIM, DMARC, dan IP asal pengirim.', icon: Mail, View: EmailHeader },
  { id: 'ip', group: 'OSINT', name: 'Lacak IP', desc: 'Negara, kota, ISP, dan ASN dari sebuah alamat IP.', icon: MapPin, View: IpLookup },
  { id: 'exif', group: 'OSINT', name: 'Metadata Foto', desc: 'Baca kamera, waktu, dan GPS yang tersimpan di foto.', icon: Camera, View: PhotoMeta },
  { id: 'hash', group: 'OSINT', name: 'Hash Bukti', desc: 'Catat sidik jari file bukti agar keutuhannya bisa dibuktikan.', icon: Fingerprint, View: EvidenceHash },
  { id: 'laporan', group: 'OSINT', name: 'Susun Laporan', desc: 'Buat kronologi rapi untuk lapor ke bank, IASC, atau polisi.', icon: ScrollText, View: ReportBuilder },
  { id: 'kanal', group: 'OSINT', name: 'Lapor Resmi', desc: 'Langkah cepat setelah tertipu dan kanal pelaporan resmi.', icon: ShieldAlert, View: Channels },
  { id: 'kompres-pdf', group: 'PDF', name: 'Kompres PDF', desc: 'Kecilkan ukuran PDF agar muat saat diunggah atau dikirim.', icon: FileArchive, View: CompressPdf },
  { id: 'pdf-gambar', group: 'PDF', name: 'PDF ke Gambar', desc: 'Ubah setiap halaman PDF menjadi JPG atau PNG.', icon: FileImage, View: PdfToImage },
  { id: 'gambar-pdf', group: 'PDF', name: 'Gambar ke PDF', desc: 'Gabungkan foto atau hasil scan menjadi satu PDF.', icon: FileText, View: ImageToPdf },
  { id: 'gabung-pdf', group: 'PDF', name: 'Gabung PDF', desc: 'Satukan beberapa PDF dengan urutan yang kamu atur.', icon: FileStack, View: MergePdf },
  { id: 'pisah-pdf', group: 'PDF', name: 'Pisah PDF', desc: 'Ambil halaman tertentu dari sebuah PDF.', icon: Scissors, View: SplitPdf },
  { id: 'kompres-gambar', group: 'GAMBAR', name: 'Kompres Gambar', desc: 'Kecilkan ukuran foto tanpa terlihat pecah.', icon: Images, View: CompressImage },
];

export function ToolsApp() {
  const [active, setActive] = useState(TOOLS[0].id);
  const tool = TOOLS.find((t) => t.id === active)!;
  const [group, setGroup] = useState<string>(tool.group);
  const pickGroup = (g: string) => { setGroup(g); const first = TOOLS.find((t) => t.group === g); if (first) setActive(first.id); };
  return (
    <MotionConfig reducedMotion="user">
      <div role="tablist" aria-label="Kelompok tool" className="flex flex-wrap gap-2">
        {GROUPS.map((g) => (
          <button key={g.id} type="button" role="tab" aria-selected={g.id === group} onClick={() => pickGroup(g.id)}
            className={`rounded-full border px-4 py-2 text-[11px] font-semibold tracking-[0.18em] transition ${g.id === group ? 'border-red-500/60 bg-red-500/15 text-white' : 'border-white/10 text-white/50 hover:border-white/30'}`}>{g.label}</button>
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[260px_1fr]">
        <nav aria-label="Pilih tool" className="grid grid-cols-2 content-start gap-2 sm:grid-cols-4 lg:grid-cols-1">
          {TOOLS.filter((t) => t.group === group).map(({ id, name, group: gr, icon: Icon }) => (
            <button key={id} type="button" aria-current={id === active} onClick={() => setActive(id)}
              className={`flex min-w-0 items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${id === active ? 'border-red-500/60 bg-red-500/15 shadow-[0_0_30px_-10px_rgba(239,68,68,0.8)]' : 'border-white/10 bg-white/[0.03] hover:border-white/30'}`}>
              <Icon size={18} className={id === active ? 'shrink-0 text-red-400' : 'shrink-0 text-white/50'} />
              <span className="min-w-0 text-sm font-medium text-white">{name}<span className="block text-[9px] tracking-[0.2em] text-white/35">{gr}</span></span>
            </button>
          ))}
        </nav>
        {/* semua panel tetap terpasang agar isian tidak hilang saat pindah tool */}
        <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.02] p-5 md:p-7">
          <h2 className="text-2xl font-bold text-white">{tool.name}</h2>
          <p className="mt-1 text-sm text-white/50">{tool.desc}</p>
          {TOOLS.map(({ id, View }) => (
            <motion.div key={id} hidden={id !== active} initial={false} animate={id === active ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }} className="mt-6 space-y-4">
              <View />
            </motion.div>
          ))}
        </div>
      </div>
    </MotionConfig>
  );
}
