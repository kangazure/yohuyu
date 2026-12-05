'use client';

import { useState, type ReactNode } from 'react';
import { ipv4Type, isIPv6, parseIPv4, subnet, toBinary, toDotted } from '@/lib/tools/net';

const inputClass = 'w-full rounded-lg border border-line bg-navy/60 px-3 py-2 font-mono text-sm text-fg outline-none focus:border-accent';
const buttonClass = 'rounded-lg bg-accent px-4 py-2 text-xs font-semibold tracking-[0.12em] text-white disabled:opacity-50';

function Card({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <article className="min-w-0 rounded-2xl border border-line bg-surface/60 p-5">
      <h2 className="text-lg font-bold text-fg">{title}</h2>
      <p className="mb-4 mt-1 text-xs text-muted">{note}</p>
      <div className="space-y-3">{children}</div>
    </article>
  );
}

function Result({ rows }: { rows: [string, string | number][] }) {
  return (
    <dl aria-live="polite" className="space-y-1 font-mono text-xs">
      {rows.map(([k, v], i) => (
        <div key={i} className="flex justify-between gap-4 border-b border-line/60 py-1">
          <dt className="shrink-0 text-muted">{k}</dt>
          <dd className="select-all break-all text-right text-fg">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const Hint = ({ children }: { children: ReactNode }) => <p className="text-xs text-muted">{children}</p>;

function SubnetTool() {
  const [value, setValue] = useState('192.168.1.10/24');
  const r = subnet(value);
  return (
    <Card title="Kalkulator Subnet" note="IPv4 dengan notasi CIDR">
      <input aria-label="Alamat CIDR" className={inputClass} value={value} onChange={(e) => setValue(e.target.value)} />
      {r ? (
        <Result rows={[['Network', r.network], ['Broadcast', r.broadcast], ['Netmask', r.mask], ['Wildcard', r.wildcard], ['Host pertama', r.first], ['Host terakhir', r.last], ['Jumlah host', r.hosts.toLocaleString('id-ID')]]} />
      ) : (
        <Hint>Contoh yang valid: 10.0.0.1/22</Hint>
      )}
    </Card>
  );
}

function ConvertTool() {
  const [value, setValue] = useState('192.168.1.1');
  const t = value.trim();
  let n = parseIPv4(t);
  if (n === null && /^(0x[0-9a-f]{1,8}|\d{1,10})$/i.test(t) && Number(t) <= 0xffffffff) n = Number(t);
  return (
    <Card title="Konversi IP" note="Dari titik desimal, angka desimal, atau heksadesimal (0x...)">
      <input aria-label="IP atau angka" className={inputClass} value={value} onChange={(e) => setValue(e.target.value)} />
      {n !== null ? (
        <Result rows={[['IPv4', toDotted(n)], ['Desimal', n], ['Heksadesimal', `0x${n.toString(16).padStart(8, '0').toUpperCase()}`], ['Biner', toBinary(n)]]} />
      ) : (
        <Hint>Format belum dikenali.</Hint>
      )}
    </Card>
  );
}

function ValidateTool() {
  const [value, setValue] = useState('8.8.8.8');
  const n = parseIPv4(value);
  const v6 = isIPv6(value);
  return (
    <Card title="Validator IP" note="Cek IPv4 / IPv6 dan jenis alamat IPv4">
      <input aria-label="Alamat IP" className={inputClass} value={value} onChange={(e) => setValue(e.target.value)} />
      <Result rows={n !== null ? [['Status', 'IPv4 valid'], ['Jenis', ipv4Type(n)]] : [['Status', v6 ? 'IPv6 valid' : 'Tidak valid']]} />
    </Card>
  );
}

function BandwidthTool() {
  const [size, setSize] = useState('1');
  const [speed, setSpeed] = useState('20');
  const seconds = (Number(size) * 8000) / Number(speed);
  const ok = Number(size) > 0 && Number(speed) > 0 && Number.isFinite(seconds);
  const s = Math.round(seconds);
  return (
    <Card title="Estimasi Waktu Unduh" note="Perkiraan ideal, 1 GB = 1000 MB">
      <label className="block text-xs text-muted">Ukuran file (GB)<input type="number" min="0" className={inputClass} value={size} onChange={(e) => setSize(e.target.value)} /></label>
      <label className="block text-xs text-muted">Kecepatan (Mbps)<input type="number" min="0" className={inputClass} value={speed} onChange={(e) => setSpeed(e.target.value)} /></label>
      {ok && <Result rows={[['Waktu', `${Math.floor(s / 3600)} jam ${Math.floor((s % 3600) / 60)} menit ${s % 60} detik`], ['Throughput', `${(Number(speed) / 8).toFixed(2)} MB/s`]]} />}
    </Card>
  );
}

const SETS = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!@#$%^&*()-_=+'];

function randomIndex(max: number) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % max;
}

function PasswordTool() {
  const [length, setLength] = useState(16);
  const [password, setPassword] = useState('');
  const make = () => {
    const all = SETS.join('');
    setPassword(Array.from({ length }, () => all[randomIndex(all.length)]).join(''));
  };
  return (
    <Card title="Generator Password" note="Dibuat di perangkat Anda, tidak dikirim ke mana pun">
      <label className="block text-xs text-muted">Panjang: {length}<input type="range" min="8" max="64" value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-full" /></label>
      <button type="button" className={buttonClass} onClick={make}>BUAT PASSWORD</button>
      {password && <Result rows={[['Password', password]]} />}
    </Card>
  );
}

function Base64Tool() {
  const [text, setText] = useState('');
  const [output, setOutput] = useState('');
  const encode = () => setOutput(btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join('')));
  const decode = () => {
    try {
      const bytes = Uint8Array.from(atob(text.trim()), (c) => c.charCodeAt(0));
      setOutput(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    } catch {
      setOutput('Bukan Base64 teks yang valid');
    }
  };
  const hash = async () => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    setOutput(Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join(''));
  };
  return (
    <Card title="Base64 & SHA-256" note="Encode, decode, atau buat hash teks">
      <textarea aria-label="Teks" rows={3} className={inputClass} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} onClick={encode}>ENCODE</button>
        <button type="button" className={buttonClass} onClick={decode}>DECODE</button>
        <button type="button" className={buttonClass} onClick={hash}>SHA-256</button>
      </div>
      {output && <Result rows={[['Hasil', output]]} />}
    </Card>
  );
}

const TYPES: Record<number, string> = { 1: 'A', 2: 'NS', 5: 'CNAME', 15: 'MX', 16: 'TXT', 28: 'AAAA' };

function DnsTool() {
  const [name, setName] = useState('');
  const [type, setType] = useState('A');
  const [rows, setRows] = useState<[string, string][]>([]);
  const [busy, setBusy] = useState(false);
  const lookup = async () => {
    setBusy(true);
    try {
      const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name.trim())}&type=${type}`);
      if (!res.ok) throw new Error();
      const data: { Status: number; Answer?: { type: number; data: string }[] } = await res.json();
      setRows(data.Answer?.length ? data.Answer.map((a) => [TYPES[a.type] ?? String(a.type), a.data]) : [['Hasil', data.Status === 3 ? 'Domain tidak ditemukan' : 'Tidak ada record']]);
    } catch {
      setRows([['Hasil', 'Gagal menghubungi layanan DNS']]);
    }
    setBusy(false);
  };
  return (
    <Card title="DNS Lookup" note="Online: nama domain dikirim ke Google Public DNS">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (name.trim()) lookup(); }}>
        <input aria-label="Nama domain" placeholder="contoh.com" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex gap-2">
          <select aria-label="Jenis record" className={inputClass} value={type} onChange={(e) => setType(e.target.value)}>
            {Object.values(TYPES).map((t) => <option key={t}>{t}</option>)}
          </select>
          <button type="submit" className={buttonClass} disabled={busy || !name.trim()}>CEK</button>
        </div>
      </form>
      {rows.length > 0 && <Result rows={rows} />}
    </Card>
  );
}

function MyIpTool() {
  const [ip, setIp] = useState('');
  const [busy, setBusy] = useState(false);
  const check = async () => {
    setBusy(true);
    try {
      const res = await fetch('https://api64.ipify.org?format=json');
      if (!res.ok) throw new Error();
      setIp((await res.json()).ip);
    } catch {
      setIp('Gagal mengambil IP (bisa diblokir ad blocker)');
    }
    setBusy(false);
  };
  return (
    <Card title="Cek IP Saya" note="Online: memakai layanan ipify untuk membaca IP publik">
      <button type="button" className={buttonClass} onClick={check} disabled={busy}>CEK IP SAYA</button>
      {ip && <Result rows={[['IP publik', ip]]} />}
    </Card>
  );
}

export function ToolsBoard() {
  return (
    <div className="mt-10 grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
      <MyIpTool />
      <SubnetTool />
      <ConvertTool />
      <ValidateTool />
      <DnsTool />
      <BandwidthTool />
      <PasswordTool />
      <Base64Tool />
    </div>
  );
}
