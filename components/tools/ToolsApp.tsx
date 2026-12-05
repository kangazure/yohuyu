'use client';

import { useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { Activity, Gauge, Network, Palette, Plug, Radio, Ticket, Timer, type LucideIcon } from 'lucide-react';
import { FiberColor, OpticalBudget, Ports, Power, Queue, Sla, Vlsm, Voucher } from './tools';

const TOOLS: { id: string; group: string; name: string; desc: string; icon: LucideIcon; View: () => React.ReactNode }[] = [
  { id: 'redaman', group: 'FIBER', name: 'Redaman GPON', desc: 'Perkirakan daya terima ONU sebelum tarik kabel.', icon: Activity, View: OpticalBudget },
  { id: 'warna', group: 'FIBER', name: 'Warna Core', desc: 'Cari warna tube dan core dari nomor core.', icon: Palette, View: FiberColor },
  { id: 'dbm', group: 'FIBER', name: 'dBm ke mW', desc: 'Konversi satuan daya optik.', icon: Radio, View: Power },
  { id: 'vlsm', group: 'JARINGAN', name: 'Perencana VLSM', desc: 'Bagi satu blok IP sesuai kebutuhan host.', icon: Network, View: Vlsm },
  { id: 'port', group: 'JARINGAN', name: 'Daftar Port', desc: 'Port yang sering dipakai di jaringan dan MikroTik.', icon: Plug, View: Ports },
  { id: 'queue', group: 'MIKROTIK', name: 'Simple Queue', desc: 'Buat perintah limit bandwidth pelanggan.', icon: Gauge, View: Queue },
  { id: 'voucher', group: 'MIKROTIK', name: 'Voucher Hotspot', desc: 'Buat banyak user hotspot sekaligus.', icon: Ticket, View: Voucher },
  { id: 'sla', group: 'OPERASIONAL', name: 'Kalkulator SLA', desc: 'Batas downtime dari target SLA.', icon: Timer, View: Sla },
];

export function ToolsApp() {
  const [active, setActive] = useState(TOOLS[0].id);
  const tool = TOOLS.find((t) => t.id === active)!;
  return (
    <MotionConfig reducedMotion="user">
      <div className="mt-10 grid gap-5 lg:grid-cols-[260px_1fr]">
        <nav aria-label="Pilih tool" className="grid grid-cols-2 content-start gap-2 sm:grid-cols-4 lg:grid-cols-1">
          {TOOLS.map(({ id, name, group, icon: Icon }) => (
            <button key={id} type="button" aria-current={id === active} onClick={() => setActive(id)}
              className={`flex min-w-0 items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${id === active ? 'border-red-500/60 bg-red-500/15 shadow-[0_0_30px_-10px_rgba(239,68,68,0.8)]' : 'border-white/10 bg-white/[0.03] hover:border-white/30'}`}>
              <Icon size={18} className={id === active ? 'shrink-0 text-red-400' : 'shrink-0 text-white/50'} />
              <span className="min-w-0 text-sm font-medium text-white">{name}<span className="block text-[9px] tracking-[0.2em] text-white/35">{group}</span></span>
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
