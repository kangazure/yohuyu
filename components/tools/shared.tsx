'use client';

import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';

export const inputClass = 'mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 font-mono text-sm text-white outline-none transition focus:border-red-500/70 focus:ring-2 focus:ring-red-500/20';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">{label}{children}</label>;
}

export function Num({ label, value, set, step = '1' }: { label: string; value: string; set: (v: string) => void; step?: string }) {
  return <Field label={label}><input type="number" min="0" step={step} inputMode="decimal" className={inputClass} value={value} onChange={(e) => set(e.target.value)} /></Field>;
}

export function Text({ label, value, set }: { label: string; value: string; set: (v: string) => void }) {
  return <Field label={label}><input className={inputClass} value={value} onChange={(e) => set(e.target.value)} /></Field>;
}

export function Stat({ label, value, tone = 'text-white' }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">{label}</p>
      <p className={`mt-1 break-words font-mono text-xl font-semibold ${tone}`}>{value}</p>
    </div>
  );
}

export function Code({ text }: { text: string }) {
  const [done, setDone] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(text);
    } catch {
      setDone('');
    }
  };
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-black/60">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
        <span className="font-mono text-[10px] tracking-[0.2em] text-white/40">TERMINAL</span>
        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 text-xs text-white/70 hover:text-white">
          {done === text ? <Check size={13} /> : <Copy size={13} />} {done === text ? 'Tersalin' : 'Salin'}
        </button>
      </div>
      <pre className="max-h-72 overflow-auto p-4 font-mono text-xs leading-relaxed text-emerald-300">{text}</pre>
    </div>
  );
}

export const Warn = ({ children }: { children: ReactNode }) => <p role="alert" className="text-sm text-amber-300">{children}</p>;
