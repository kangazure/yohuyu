'use client';

import { useState } from 'react';
import { subnet, parseIPv4, toDotted } from '@/lib/tools/net';
import { Code, Field, Num, Stat, Text, Warn, inputClass } from './shared';

const SPLITTERS: Record<string, number> = { 'Tanpa': 0, '1:2': 3.8, '1:4': 7.2, '1:8': 10.5, '1:16': 13.8, '1:32': 17.1, '1:64': 20.5 };

export function OpticalBudget() {
  const [tx, setTx] = useState('3');
  const [km, setKm] = useState('5');
  const [att, setAtt] = useState('0.35');
  const [s1, setS1] = useState('1:4');
  const [s2, setS2] = useState('1:8');
  const [conn, setConn] = useState('4');
  const [splice, setSplice] = useState('4');
  const [limit, setLimit] = useState('-27');
  const loss = Number(km) * Number(att) + SPLITTERS[s1] + SPLITTERS[s2] + Number(conn) * 0.5 + Number(splice) * 0.1;
  const rx = Number(tx) - loss;
  const margin = rx - Number(limit);
  const status = margin < 0 ? ['Di bawah batas', 'text-red-400'] : margin < 3 ? ['Mepet', 'text-amber-300'] : ['Aman', 'text-emerald-300'];
  const pick = (label: string, value: string, set: (v: string) => void) => (
    <Field label={label}><select className={inputClass} value={value} onChange={(e) => set(e.target.value)}>{Object.keys(SPLITTERS).map((k) => <option key={k}>{k}</option>)}</select></Field>
  );
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Daya TX OLT (dBm)"><input type="number" step="0.1" className={inputClass} value={tx} onChange={(e) => setTx(e.target.value)} /></Field>
        <Num label="Panjang kabel (km)" value={km} set={setKm} step="0.1" />
        <Num label="Redaman kabel (dB/km)" value={att} set={setAtt} step="0.01" />
        <Field label="Batas RX ONU (dBm)"><input type="number" step="0.5" className={inputClass} value={limit} onChange={(e) => setLimit(e.target.value)} /></Field>
        {pick('Splitter ODC', s1, setS1)}
        {pick('Splitter ODP', s2, setS2)}
        <Num label="Jumlah konektor (0,5 dB)" value={conn} set={setConn} />
        <Num label="Jumlah splicing (0,1 dB)" value={splice} set={setSplice} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total redaman" value={`${loss.toFixed(2)} dB`} />
        <Stat label="Estimasi RX ONU" value={`${rx.toFixed(2)} dBm`} tone={status[1]} />
        <Stat label={status[0]} value={`margin ${margin.toFixed(2)} dB`} tone={status[1]} />
      </div>
      <p className="text-xs text-white/40">Angka redaman adalah nilai tipikal. Cocokkan dengan datasheet dan hasil ukur OPM. Daya RX terlalu tinggi (overload) tidak dicek.</p>
    </>
  );
}

const COLORS: [string, string][] = [['Biru', '#2563eb'], ['Oranye', '#f97316'], ['Hijau', '#16a34a'], ['Coklat', '#92400e'], ['Abu-abu', '#94a3b8'], ['Putih', '#ffffff'], ['Merah', '#dc2626'], ['Hitam', '#000000'], ['Kuning', '#facc15'], ['Ungu', '#7c3aed'], ['Pink', '#f472b6'], ['Tosca', '#22d3ee']];

export function FiberColor() {
  const [core, setCore] = useState('14');
  const n = Number(core);
  const ok = Number.isInteger(n) && n >= 1 && n <= 144;
  const swatch = (label: string, i: number) => (
    <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <span className="h-12 w-12 shrink-0 rounded-full border-2 border-white/30" style={{ background: COLORS[i][1] }} />
      <div><p className="text-[10px] uppercase tracking-[0.2em] text-white/40">{label}</p><p className="text-xl font-semibold text-white">{COLORS[i][0]}</p></div>
    </div>
  );
  return (
    <>
      <Num label="Nomor core (1-144), 12 core per tube" value={core} set={setCore} />
      {ok ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {swatch(`Tube ${Math.ceil(n / 12)}`, Math.floor((n - 1) / 12))}
          {swatch(`Core ${((n - 1) % 12) + 1} di tube`, (n - 1) % 12)}
        </div>
      ) : <Warn>Masukkan angka 1 sampai 144.</Warn>}
      <p className="text-xs text-white/40">Urutan warna TIA-598. Kabel tertentu bisa berbeda, cek datasheet.</p>
    </>
  );
}

export function Vlsm() {
  const [base, setBase] = useState('192.168.10.0/24');
  const [needs, setNeeds] = useState('100, 50, 20, 10');
  const net = subnet(base);
  const list = needs.split(/[,\s]+/).filter(Boolean).map(Number);
  const valid = net && list.length > 0 && list.every((h) => Number.isInteger(h) && h > 0 && h <= 16777214);
  const rows: string[] = [];
  let fits = true;
  if (valid) {
    const prefix = Number(base.split('/')[1]);
    let cursor = parseIPv4(net.network)!;
    const end = cursor + 2 ** (32 - prefix);
    for (const hosts of [...list].sort((a, b) => b - a)) {
      const bits = Math.max(2, Math.ceil(Math.log2(hosts + 2)));
      if (cursor + 2 ** bits > end) { fits = false; break; }
      const r = subnet(`${toDotted(cursor)}/${32 - bits}`)!;
      rows.push(`${String(hosts).padStart(6)} host  ${r.network}/${32 - bits}\n              ${r.first} - ${r.last}`);
      cursor += 2 ** bits;
    }
  }
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Text label="Jaringan induk (CIDR)" value={base} set={setBase} />
        <Text label="Kebutuhan host, pisahkan koma" value={needs} set={setNeeds} />
      </div>
      {!valid ? <Warn>Periksa format CIDR dan jumlah host.</Warn> : (
        <>
          {!fits && <Warn>Ruang alamat tidak cukup, sebagian kebutuhan tidak kebagian.</Warn>}
          {rows.length > 0 && <Code text={rows.join('\n')} />}
        </>
      )}
    </>
  );
}

/** buang karakter yang bisa merusak perintah RouterOS */
const safe = (v: string) => v.replace(/[^A-Za-z0-9 _.-]/g, '').trim();

export function Queue() {
  const [name, setName] = useState('pelanggan-1');
  const [ip, setIp] = useState('192.168.10.2');
  const [down, setDown] = useState('20');
  const [up, setUp] = useState('10');
  const ok = safe(name) && parseIPv4(ip) !== null && Number(down) > 0 && Number(up) > 0;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Text label="Nama queue" value={name} set={setName} />
        <Text label="IP pelanggan" value={ip} set={setIp} />
        <Num label="Download (Mbps)" value={down} set={setDown} />
        <Num label="Upload (Mbps)" value={up} set={setUp} />
      </div>
      {ok ? <Code text={`/queue simple add name="${safe(name)}" target=${ip.trim()}/32 max-limit=${Number(up)}M/${Number(down)}M`} /> : <Warn>Lengkapi nama, IP, dan kecepatan.</Warn>}
    </>
  );
}

function code(length: number) {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const buf = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(buf, (n) => chars[n % chars.length]).join('');
}

export function Voucher() {
  const [profile, setProfile] = useState('default');
  const [count, setCount] = useState('10');
  const [uptime, setUptime] = useState('1d');
  const [out, setOut] = useState('');
  const n = Math.min(200, Math.max(0, Math.floor(Number(count))));
  const ok = safe(profile) && n > 0 && /^(\d+[wdhm])+$/.test(uptime.trim());
  const make = () => {
    const set = new Set<string>();
    while (set.size < n) set.add(code(6));
    setOut([...set].map((c) => `/ip hotspot user add name=${c} password=${c} profile="${safe(profile)}" limit-uptime=${uptime.trim()}`).join('\n'));
  };
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <Text label="Profil hotspot" value={profile} set={setProfile} />
        <Num label="Jumlah (maks 200)" value={count} set={setCount} />
        <Text label="Masa pakai (1d, 3h)" value={uptime} set={setUptime} />
      </div>
      <button type="button" disabled={!ok} onClick={make} className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold tracking-[0.15em] text-white hover:bg-red-500 disabled:opacity-40">BUAT VOUCHER</button>
      {out && <Code text={out} />}
    </>
  );
}

export function Power() {
  const [dbm, setDbm] = useState('-20');
  const v = Number(dbm);
  const mw = 10 ** (v / 10);
  return (
    <>
      <Field label="Daya (dBm)"><input type="number" step="0.1" className={inputClass} value={dbm} onChange={(e) => setDbm(e.target.value)} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="miliwatt" value={`${mw.toPrecision(4)} mW`} />
        <Stat label="mikrowatt" value={`${(mw * 1000).toPrecision(4)} µW`} />
      </div>
    </>
  );
}

export function Sla() {
  const [sla, setSla] = useState('99.5');
  const v = Number(sla);
  const fmt = (days: number) => {
    const m = Math.round(days * 1440 * (1 - v / 100));
    return `${Math.floor(m / 60)} jam ${m % 60} menit`;
  };
  return (
    <>
      <Num label="Target SLA (%)" value={sla} set={setSla} step="0.1" />
      {v >= 0 && v <= 100 ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Per hari" value={fmt(1)} />
          <Stat label="Per 30 hari" value={fmt(30)} />
          <Stat label="Per 365 hari" value={fmt(365)} />
        </div>
      ) : <Warn>Masukkan 0 sampai 100.</Warn>}
    </>
  );
}

const PORTS: [number, string, string][] = [[21, 'TCP', 'FTP'], [22, 'TCP', 'SSH'], [23, 'TCP', 'Telnet'], [25, 'TCP', 'SMTP'], [53, 'TCP/UDP', 'DNS'], [67, 'UDP', 'DHCP server'], [68, 'UDP', 'DHCP client'], [69, 'UDP', 'TFTP'], [80, 'TCP', 'HTTP'], [123, 'UDP', 'NTP'], [161, 'UDP', 'SNMP'], [162, 'UDP', 'SNMP trap'], [179, 'TCP', 'BGP'], [443, 'TCP/UDP', 'HTTPS'], [514, 'UDP', 'Syslog'], [1723, 'TCP', 'PPTP'], [1812, 'UDP', 'RADIUS auth'], [1813, 'UDP', 'RADIUS accounting'], [1701, 'UDP', 'L2TP'], [3389, 'TCP/UDP', 'RDP'], [7547, 'TCP', 'TR-069 (CWMP)'], [8291, 'TCP', 'MikroTik Winbox'], [8728, 'TCP', 'MikroTik API'], [8729, 'TCP', 'MikroTik API-SSL'], [13231, 'UDP', 'WireGuard (default MikroTik)']];

export function Ports() {
  const [q, setQ] = useState('');
  const hit = PORTS.filter(([p, proto, name]) => `${p} ${proto} ${name}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <Text label="Cari port atau layanan" value={q} set={setQ} />
      <ul className="grid max-h-80 gap-2 overflow-auto sm:grid-cols-2">
        {hit.map(([p, proto, name]) => (
          <li key={p} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5">
            <span className="w-14 font-mono text-lg font-semibold text-red-400">{p}</span>
            <span className="text-sm text-white">{name}<span className="block text-[10px] text-white/40">{proto}</span></span>
          </li>
        ))}
      </ul>
      {hit.length === 0 && <Warn>Tidak ditemukan.</Warn>}
    </>
  );
}
