'use client';

import { useMemo, useState } from 'react';
import { Num, Stat, Warn, inputClass } from './shared';
import { CABLES, COLORS, PLC, SFP, SPLIT_OPTIONS, TONE, UNEQUAL, coreInfo, dbmToMw, idealLoss, judgePon, judgeUplink, maxKm, mwToDbm, splitLoss, splitPorts, totalLoss, type Point, type Verdict } from '@/lib/tools/fiber';

const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));
const f1 = (n: number, d = 2) => n.toFixed(d).replace('.', ',');

function Badge({ v }: { v: Verdict }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className={`text-xl font-bold ${TONE[v.level]}`}>{v.label}</p>
      <p className="mt-1 text-sm text-white/60">{v.hint}</p>
    </div>
  );
}
function Sw({ hex, label }: { hex: string; label?: string }) {
  return <span title={label} className="inline-block h-4 w-4 shrink-0 rounded-full border border-white/30 align-middle" style={{ background: hex }} />;
}
const Th = ({ children }: { children: React.ReactNode }) => <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-[0.15em] text-white/40">{children}</th>;
const Td = ({ children, mono }: { children: React.ReactNode; mono?: boolean }) => <td className={`px-3 py-2 text-sm text-white/80 ${mono ? 'font-mono' : ''}`}>{children}</td>;
const Table = ({ head, children }: { head: string[]; children: React.ReactNode }) => (
  <div className="overflow-x-auto rounded-xl border border-white/10"><table className="w-full min-w-[420px]"><thead className="border-b border-white/10 bg-white/[0.03]"><tr>{head.map((h) => <Th key={h}>{h}</Th>)}</tr></thead><tbody className="divide-y divide-white/5">{children}</tbody></table></div>
);

/* ---------- Cek redaman (OLT / ONU) ---------- */
const POINTS: { id: Point; label: string; def: string }[] = [
  { id: 'onu-rx', label: 'ONU Rx (sinyal diterima pelanggan)', def: '-20' },
  { id: 'olt-rx', label: 'OLT Rx (sinyal naik dari ONU)', def: '-22' },
  { id: 'onu-tx', label: 'ONU Tx (daya kirim ONU)', def: '2.5' },
  { id: 'olt-tx', label: 'OLT Tx (daya port PON)', def: '3' },
];
export function SignalCheck() {
  const [point, setPoint] = useState<Point>('onu-rx');
  const [val, setVal] = useState('-20');
  const v = num(val);
  const ok = Number.isFinite(v);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Titik ukur
          <select className={inputClass} value={point} onChange={(e) => { const p = e.target.value as Point; setPoint(p); setVal(POINTS.find((x) => x.id === p)!.def); }}>
            {POINTS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </label>
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Nilai (dBm)
          <input inputMode="decimal" className={inputClass} value={val} onChange={(e) => setVal(e.target.value)} placeholder="-20" />
        </label>
      </div>
      {ok ? (
        <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
          <Stat label="Daya optik" value={`${f1(v, 1)} dBm`} tone={TONE[judgePon(point, v).level]} />
          <Badge v={judgePon(point, v)} />
        </div>
      ) : <Warn>Isi angka dBm, contoh -21,5.</Warn>}
      <p className="text-[11px] uppercase tracking-[0.15em] text-white/40">Acuan nilai GPON Class B+ yang umum</p>
      <Table head={['Titik', 'Bagus', 'Batas', 'Buruk']}>
        <tr><Td>ONU Rx (downstream)</Td><Td mono>-12 s/d -24</Td><Td mono>-25 s/d -27</Td><Td mono>&lt; -27 atau &gt; -8</Td></tr>
        <tr><Td>OLT Rx (upstream)</Td><Td mono>-8 s/d -26</Td><Td mono>-26 s/d -28</Td><Td mono>&lt; -28</Td></tr>
        <tr><Td>ONU Tx</Td><Td mono>+0,5 s/d +5</Td><Td mono>-1 s/d +0,5</Td><Td mono>&lt; -1</Td></tr>
        <tr><Td>OLT Tx port PON</Td><Td mono>+1,5 s/d +7</Td><Td mono>0 s/d +1,5</Td><Td mono>&lt; 0</Td></tr>
      </Table>
      <p className="text-xs text-white/40">Ambang ini pedoman lapangan. Nilai pasti bergantung merek ONU dan modul SFP, cek lembar data perangkat Anda. Ukur dengan power meter untuk hasil paling akurat.</p>
    </>
  );
}

/* ---------- Uplink SFP ---------- */
export function UplinkCheck() {
  const [id, setId] = useState('10g-lr');
  const [rx, setRx] = useState('-5');
  const [tx, setTx] = useState('-2');
  const s = SFP.find((x) => x.id === id)!;
  const r = num(rx), t = num(tx);
  return (
    <>
      <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Tipe modul uplink
        <select className={inputClass} value={id} onChange={(e) => setId(e.target.value)}>{SFP.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Rx uplink (dBm)<input inputMode="decimal" className={inputClass} value={rx} onChange={(e) => setRx(e.target.value)} /></label>
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Tx uplink (dBm)<input inputMode="decimal" className={inputClass} value={tx} onChange={(e) => setTx(e.target.value)} /></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {Number.isFinite(r) ? <Badge v={{ ...judgeUplink(s, r, 'rx'), label: 'Rx: ' + judgeUplink(s, r, 'rx').label }} /> : <Warn>Isi Rx.</Warn>}
        {Number.isFinite(t) ? <Badge v={{ ...judgeUplink(s, t, 'tx'), label: 'Tx: ' + judgeUplink(s, t, 'tx').label }} /> : <Warn>Isi Tx.</Warn>}
      </div>
      <Table head={['Modul', 'Tx (dBm)', 'Sensitivitas Rx', 'Overload']}>
        {SFP.map((x) => (
          <tr key={x.id} className={x.id === id ? 'bg-red-500/10' : ''}><Td>{x.name}</Td><Td mono>{x.txMin} s/d {x.txMax}</Td><Td mono>{x.rxSens}</Td><Td mono>{x.rxOver}</Td></tr>
        ))}
      </Table>
      <p className="text-xs text-white/40">Uplink OLT ke router/core memakai modul SFP biasa, bukan PON. Rx dikatakan bagus bila marginnya sekitar 6 dB atau lebih di atas sensitivitas dan tidak melewati batas overload. Angka di atas tipikal standar; cek DDM dan datasheet modul Anda.</p>
    </>
  );
}

/* ---------- Kalkulator link budget ---------- */
export function LinkBudget() {
  const [tx, setTx] = useState('3');
  const [onuTx, setOnuTx] = useState('2');
  const [km, setKm] = useState('5');
  const [dn, setDn] = useState('0.25');
  const [up, setUp] = useState('0.35');
  const [s1, setS1] = useState('1:8');
  const [s2, setS2] = useState('1:4');
  const [conn, setConn] = useState('4');
  const [cl, setCl] = useState('0.3');
  const [sp, setSp] = useState('6');
  const [sl, setSl] = useState('0.1');
  const [extra, setExtra] = useState('1');
  const r = useMemo(() => {
    const n = { tx: num(tx), onuTx: num(onuTx), km: num(km), dn: num(dn), up: num(up), conn: num(conn), cl: num(cl), sp: num(sp), sl: num(sl), extra: num(extra) };
    if (!Number.isFinite(n.tx) || !Number.isFinite(n.onuTx)) return null;
    if (Object.entries(n).some(([k, x]) => k !== 'tx' && k !== 'onuTx' && (!Number.isFinite(x) || x < 0))) return null;
    const split = splitLoss(s1) + splitLoss(s2);
    const mk = (atten: number) => ({ km: n.km, atten, split, conn: n.conn, connLoss: n.cl, splices: n.sp, spliceLoss: n.sl, extra: n.extra });
    const d = totalLoss(mk(n.dn)), u = totalLoss(mk(n.up));
    return { d, u, rxOnu: n.tx - d.total, rxOlt: n.onuTx - u.total, maxKm: maxKm(n.tx, -27, mk(n.dn)), ports: splitPorts(s1) * splitPorts(s2) };
  }, [tx, onuTx, km, dn, up, s1, s2, conn, cl, sp, sl, extra]);
  const opts = (<><optgroup label="Splitter PLC (seimbang)">{PLC.map((p) => <option key={p.ratio} value={p.ratio}>{p.ratio}</option>)}</optgroup><optgroup label="FBT (tidak seimbang)">{SPLIT_OPTIONS.filter((o) => o.key.includes('|')).map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}</optgroup></>);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Num label="OLT Tx (dBm)" value={tx} set={setTx} step="0.1" />
        <Num label="ONU Tx (dBm)" value={onuTx} set={setOnuTx} step="0.1" />
        <Num label="Jarak kabel (km)" value={km} set={setKm} step="0.1" />
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Splitter tahap 1<select className={inputClass} value={s1} onChange={(e) => setS1(e.target.value)}>{opts}</select></label>
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Splitter tahap 2<select className={inputClass} value={s2} onChange={(e) => setS2(e.target.value)}><option value="1:1">Tanpa</option>{opts}</select></label>
        <Num label="Cadangan/margin (dB)" value={extra} set={setExtra} step="0.5" />
        <Num label="Redaman 1490 nm (dB/km)" value={dn} set={setDn} step="0.01" />
        <Num label="Redaman 1310 nm (dB/km)" value={up} set={setUp} step="0.01" />
        <Num label="Jumlah konektor" value={conn} set={setConn} />
        <Num label="Rugi per konektor (dB)" value={cl} set={setCl} step="0.05" />
        <Num label="Jumlah sambungan fusion" value={sp} set={setSp} />
        <Num label="Rugi per sambungan (dB)" value={sl} set={setSl} step="0.01" />
      </div>
      {r ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Stat label="Prediksi ONU Rx" value={`${f1(r.rxOnu, 1)} dBm`} tone={TONE[judgePon('onu-rx', r.rxOnu).level]} /><Badge v={judgePon('onu-rx', r.rxOnu)} /></div>
            <div className="space-y-2"><Stat label="Prediksi OLT Rx" value={`${f1(r.rxOlt, 1)} dBm`} tone={TONE[judgePon('olt-rx', r.rxOlt).level]} /><Badge v={judgePon('olt-rx', r.rxOlt)} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Total rugi downstream" value={`${f1(r.d.total, 1)} dB`} />
            <Stat label="Total rugi upstream" value={`${f1(r.u.total, 1)} dB`} />
            <Stat label="Jarak maks (ONU Rx -27)" value={`${f1(r.maxKm, 1)} km`} />
          </div>
          <Table head={['Komponen', 'Downstream', 'Upstream']}>
            {(Object.keys(r.d.parts) as (keyof typeof r.d.parts)[]).map((k) => <tr key={k}><Td>{k[0].toUpperCase() + k.slice(1)}</Td><Td mono>{f1(r.d.parts[k])} dB</Td><Td mono>{f1(r.u.parts[k])} dB</Td></tr>)}
          </Table>
          <p className="text-xs text-white/40">Total {r.ports} port pelanggan per port PON dari kombinasi splitter ini. Port PON GPON maksimal sekitar 64 ONU (rasio logis 1:128 pada sebagian perangkat).</p>
        </>
      ) : <Warn>Lengkapi semua kolom dengan angka yang valid (tidak negatif, kecuali daya Tx).</Warn>}
    </>
  );
}

/* ---------- Rasio splitter ---------- */
export function SplitterTable() {
  const [a, setA] = useState('1:4');
  const [b, setB] = useState('1:8');
  const stages = [a, b].filter((x) => x !== '1:1');
  const loss = stages.reduce((s, x) => s + splitLoss(x), 0);
  const ports = stages.reduce((s, x) => s * splitPorts(x), 1);
  const opts = (<><optgroup label="Splitter PLC (seimbang)">{PLC.map((p) => <option key={p.ratio} value={p.ratio}>{p.ratio}</option>)}</optgroup><optgroup label="FBT (tidak seimbang)">{SPLIT_OPTIONS.filter((o) => o.key.includes('|')).map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}</optgroup></>);
  return (
    <>
      <p className="text-[11px] uppercase tracking-[0.15em] text-white/40">Splitter PLC (seimbang)</p>
      <Table head={['Rasio', 'Port output', 'Rugi tipikal', 'Teoretis']}>
        {PLC.map((p) => <tr key={p.ratio}><Td mono>{p.ratio}</Td><Td mono>{p.ports}</Td><Td mono>{f1(p.loss, 1)} dB</Td><Td mono>{f1(idealLoss(p.ports), 1)} dB</Td></tr>)}
      </Table>
      <p className="text-[11px] uppercase tracking-[0.15em] text-white/40">Splitter tidak seimbang (FBT / pembagi persen)</p>
      <Table head={['Rasio', 'Rugi port besar', 'Rugi port kecil']}>
        {UNEQUAL.map((u) => <tr key={u.ratio}><Td mono>{u.ratio}</Td><Td mono>{f1(u.a, 1)} dB</Td><Td mono>{f1(u.b, 1)} dB</Td></tr>)}
      </Table>
      <p className="text-[11px] uppercase tracking-[0.15em] text-white/40">Hitung dua tahap bertingkat</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Tahap 1<select className={inputClass} value={a} onChange={(e) => setA(e.target.value)}>{opts}</select></label>
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Tahap 2<select className={inputClass} value={b} onChange={(e) => setB(e.target.value)}><option value="1:1">Tanpa</option>{opts}</select></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="Total port pelanggan" value={ports} />
        <Stat label="Total rugi splitter" value={`${f1(loss, 1)} dB`} />
      </div>
      <p className="text-xs text-white/40">Rugi di atas sudah termasuk pembagi daya dan rugi sisipan tipikal, belum konektor dan kabel. Datasheet pabrikan bisa berbeda sekitar 0,3 dB.</p>
    </>
  );
}

/* ---------- Warna core ---------- */
export function CoreColors() {
  const [n, setN] = useState('14');
  const info = coreInfo(Number(n));
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
        <Num label="Nomor core (1 - 1728)" value={n} set={setN} />
        {info ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Warna serat</p>
              <p className="mt-2 flex items-center gap-3 text-lg font-semibold text-white"><span className="h-6 w-6 rounded-full border border-white/30" style={{ background: info.fiber.hex }} />{info.fiber.name}</p>
              <p className="mt-1 text-xs text-white/50">Urutan ke-{info.fiberInTube} di dalam tube</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Warna tube</p>
              <p className="mt-2 flex items-center gap-3 text-lg font-semibold text-white"><span className="h-6 w-6 rounded-full border border-white/30" style={{ background: info.tube.hex }} />{info.tube.name}</p>
              <p className="mt-1 text-xs text-white/50">Tube ke-{info.tubeNo}{info.ring > 0 ? ' (tube bergaris/ring berikutnya)' : ''}</p>
            </div>
          </div>
        ) : <Warn>Isi nomor core 1 sampai 1728.</Warn>}
      </div>
      <Table head={['No', 'Warna', 'Contoh']}>
        {COLORS.map((c) => <tr key={c.id} className={info?.fiber.n === c.n ? 'bg-red-500/10' : ''}><Td mono>{c.n}</Td><Td>{c.name}</Td><Td><Sw hex={c.hex} label={c.name} /></Td></tr>)}
      </Table>
      <p className="text-[11px] uppercase tracking-[0.15em] text-white/40">Konfigurasi kabel umum</p>
      <Table head={['Core', 'Susunan']}>
        {CABLES.map((c) => <tr key={c.core}><Td mono>{c.core}</Td><Td>{c.layout}</Td></tr>)}
      </Table>
      <p className="text-xs text-white/40">Urutan 12 warna standar TIA-598 yang dipakai kabel FO di Indonesia: biru, oranye, hijau, cokelat, abu-abu, putih, merah, hitam, kuning, ungu, pink, aqua. Pada kabel &gt; 12 core, warna tube mengikuti urutan yang sama. Beberapa pabrikan memakai penanda tambahan (garis atau cincin), cek lembar data kabel.</p>
    </>
  );
}

/* ---------- Konversi dBm / mW ---------- */
export function DbmConvert() {
  const [dbm, setDbm] = useState('-20');
  const [mw, setMw] = useState('');
  const d = num(dbm);
  const m = num(mw);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Num label="dBm" value={dbm} set={(v) => { setDbm(v); setMw(''); }} step="0.1" />
        <Num label="mW" value={mw} set={(v) => { setMw(v); setDbm(''); }} step="any" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="dBm → mW" value={Number.isFinite(d) && dbm !== '' ? `${dbmToMw(d).toPrecision(4)} mW` : '-'} />
        <Stat label="mW → dBm" value={Number.isFinite(m) && m > 0 ? `${f1(mwToDbm(m), 2)} dBm` : '-'} />
      </div>
      <Table head={['dBm', 'Daya']}>
        {[3, 0, -3, -10, -20, -27].map((x) => <tr key={x}><Td mono>{x}</Td><Td mono>{dbmToMw(x).toPrecision(3)} mW</Td></tr>)}
      </Table>
      <p className="text-xs text-white/40">Setiap turun 3 dB, daya sekitar separuhnya. Setiap turun 10 dB, daya tinggal sepersepuluh.</p>
    </>
  );
}

/* ---------- Peta jalur PON ---------- */
const LV_FILL: Record<string, string> = { overload: '#fb923c', kuat: '#facc15', ideal: '#34d399', bagus: '#34d399', batas: '#fbbf24', buruk: '#f87171' };
export function PonMap() {
  const [tx, setTx] = useState('3');
  const [feeder, setFeeder] = useState('3');
  const [dist, setDist] = useState('1.5');
  const [drop, setDrop] = useState('0.2');
  const [s1, setS1] = useState('1:4');
  const [s2, setS2] = useState('1:8');
  const [at, setAt] = useState('0.25');
  const [cn, setCn] = useState('0.3');
  const v = { tx: num(tx), f: num(feeder), d: num(dist), r: num(drop), a: num(at), c: num(cn) };
  const bad = Object.values(v).some((x) => !Number.isFinite(x)) || v.f < 0 || v.d < 0 || v.r < 0 || v.a < 0 || v.c < 0;
  // daya di tiap titik: OLT -> ODC (masuk) -> ODC (keluar) -> ODP (masuk) -> ODP (keluar) -> ONU
  const p0 = v.tx;
  const p1 = p0 - v.f * v.a - v.c;
  const p2 = p1 - splitLoss(s1);
  const p3 = p2 - v.d * v.a - v.c;
  const p4 = p3 - splitLoss(s2);
  const p5 = p4 - v.r * v.a - v.c;
  const nodes = [
    { x: 70, label: 'OLT', sub: 'port PON', p: p0, kind: 'olt' },
    { x: 250, label: 'ODC', sub: s1 === '1:1' ? 'tanpa splitter' : s1.includes('|') ? `FBT ${s1.replace('|', ' ')}` : `splitter ${s1}`, p: p2, kind: 'split' },
    { x: 560, label: 'ODP', sub: s2 === '1:1' ? 'tanpa splitter' : s2.includes('|') ? `FBT ${s2.replace('|', ' ')}` : `splitter ${s2}`, p: p4, kind: 'split' },
    { x: 830, label: 'ONU', sub: 'pelanggan', p: p5, kind: 'onu' },
  ];
  const segs = [
    { x1: 70, x2: 250, km: v.f, name: 'Feeder' },
    { x1: 250, x2: 560, km: v.d, name: 'Distribusi' },
    { x1: 560, x2: 830, km: v.r, name: 'Drop' },
  ];
  const verdict = judgePon('onu-rx', p5);
  const opts = (<><optgroup label="Splitter PLC (seimbang)">{PLC.map((p) => <option key={p.ratio} value={p.ratio}>{p.ratio}</option>)}</optgroup><optgroup label="FBT (tidak seimbang)">{SPLIT_OPTIONS.filter((o) => o.key.includes('|')).map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}</optgroup></>);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-4">
        <Num label="OLT Tx (dBm)" value={tx} set={setTx} step="0.1" />
        <Num label="Feeder OLT-ODC (km)" value={feeder} set={setFeeder} step="0.1" />
        <Num label="Distribusi ODC-ODP (km)" value={dist} set={setDist} step="0.1" />
        <Num label="Drop ODP-ONU (km)" value={drop} set={setDrop} step="0.05" />
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Splitter ODC<select className={inputClass} value={s1} onChange={(e) => setS1(e.target.value)}><option value="1:1">Tanpa</option>{opts}</select></label>
        <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">Splitter ODP<select className={inputClass} value={s2} onChange={(e) => setS2(e.target.value)}><option value="1:1">Tanpa</option>{opts}</select></label>
        <Num label="Redaman kabel (dB/km)" value={at} set={setAt} step="0.01" />
        <Num label="Rugi tiap konektor (dB)" value={cn} set={setCn} step="0.05" />
      </div>
      {bad ? <Warn>Isi semua kolom dengan angka yang valid.</Warn> : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/40 p-3">
            <svg viewBox="0 0 900 300" role="img" aria-label="Peta jalur PON dari OLT ke ONU" className="min-w-[640px]">
              <defs>
                <pattern id="gridp" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="rgba(255,255,255,0.05)" /></pattern>
                <linearGradient id="fib" x1="0" x2="1"><stop offset="0" stopColor="#ef4444" /><stop offset="1" stopColor="#fca5a5" /></linearGradient>
              </defs>
              <rect width="900" height="300" fill="url(#gridp)" />
              {segs.map((s) => (
                <g key={s.name}>
                  <line x1={s.x1 + 34} y1="130" x2={s.x2 - 34} y2="130" stroke="#f87171" strokeWidth="3" strokeLinecap="round" />
                  <text x={(s.x1 + s.x2) / 2} y="108" textAnchor="middle" fontSize="13" fill="#ecebe6" fontWeight="600">{s.name}</text>
                  <text x={(s.x1 + s.x2) / 2} y="124" textAnchor="middle" fontSize="11" fill="#aaa69d">{f1(s.km, 2)} km · -{f1(s.km * v.a + v.c, 2)} dB</text>
                </g>
              ))}
              {nodes.map((n) => {
                const jv = n.kind === 'onu' ? judgePon('onu-rx', n.p) : null;
                const col = n.kind === 'onu' ? LV_FILL[jv!.level] : '#f05252';
                return (
                  <g key={n.label}>
                    {n.kind === 'olt' && <rect x={n.x - 34} y="98" width="68" height="64" rx="10" fill="#1b1818" stroke={col} strokeWidth="2" />}
                    {n.kind === 'split' && <path d={`M${n.x - 30} 130 L${n.x + 26} 100 V160 Z`} fill="#1b1818" stroke={col} strokeWidth="2" />}
                    {n.kind === 'onu' && <rect x={n.x - 34} y="106" width="68" height="48" rx="8" fill="#1b1818" stroke={col} strokeWidth="2.5" />}
                    {n.kind === 'olt' && [0, 1, 2].map((k) => <circle key={k} cx={n.x - 16 + k * 16} cy="118" r="3" fill={col} />)}
                    {n.kind === 'onu' && <circle cx={n.x} cy="130" r="5" fill={col} />}
                    <text x={n.x} y="192" textAnchor="middle" fontSize="15" fontWeight="800" fill="#ecebe6">{n.label}</text>
                    <text x={n.x} y="209" textAnchor="middle" fontSize="11" fill="#aaa69d">{n.sub}</text>
                    <rect x={n.x - 46} y="222" width="92" height="30" rx="8" fill="#0a0a0a" stroke={col} />
                    <text x={n.x} y="242" textAnchor="middle" fontSize="14" fontWeight="700" fontFamily="monospace" fill={col}>{f1(n.p, 1)} dBm</text>
                  </g>
                );
              })}
              {[p1, p3].map((p, i) => (
                <text key={i} x={i === 0 ? 168 : 468} y="152" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#aaa69d">{f1(p, 1)} dBm</text>
              ))}
              <text x="450" y="30" textAnchor="middle" fontSize="12" letterSpacing="3" fill="#716d66">PETA JALUR PON · ARAH DOWNSTREAM 1490 NM</text>
              <text x="450" y="280" textAnchor="middle" fontSize="11" fill="#716d66">Total {splitPorts(s1) * splitPorts(s2)} port output per port PON · total rugi {f1(p0 - p5, 1)} dB</text>
            </svg>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
            <Stat label="Prediksi ONU Rx" value={`${f1(p5, 1)} dBm`} tone={TONE[verdict.level]} />
            <Badge v={verdict} />
          </div>
          <p className="text-xs text-white/40">Angka kecil di bawah ruas kabel adalah daya sebelum splitter berikutnya. Prediksi memakai nilai tipikal, hasil ukur lapangan dengan power meter tetap yang utama.</p>
        </>
      )}
    </>
  );
}
