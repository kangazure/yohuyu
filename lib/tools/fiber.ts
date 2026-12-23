/** Logika murni untuk tools teknisi fiber optik (GPON/FTTH). Semua dihitung di browser. */

export type Level = 'overload' | 'kuat' | 'ideal' | 'bagus' | 'batas' | 'buruk';
export const TONE: Record<Level, string> = { overload: 'text-orange-300', kuat: 'text-yellow-300', ideal: 'text-emerald-300', bagus: 'text-emerald-300', batas: 'text-amber-300', buruk: 'text-red-400' };

export interface Verdict { level: Level; label: string; hint: string }

export type Point = 'onu-rx' | 'onu-tx' | 'olt-rx' | 'olt-tx';

/** Ambang GPON Class B+ (acuan yang umum dipakai teknisi ISP). */
export function judgePon(point: Point, dbm: number): Verdict {
  switch (point) {
    case 'onu-rx': // sinyal turun (downstream) yang diterima ONU/ONT pelanggan
      if (dbm > -8) return { level: 'overload', label: 'Terlalu kuat', hint: 'Di atas -8 dBm ONU bisa overload. Pasang attenuator atau cek splitter.' };
      if (dbm > -12) return { level: 'kuat', label: 'Kuat', hint: 'Masih bekerja, tapi dekat batas atas. Pantau suhu ONU.' };
      if (dbm >= -24) return { level: 'ideal', label: 'Ideal', hint: 'Rentang aman untuk layanan stabil.' };
      if (dbm >= -25) return { level: 'bagus', label: 'Bagus', hint: 'Masih layak, margin mulai tipis.' };
      if (dbm >= -27) return { level: 'batas', label: 'Mendekati batas', hint: 'Rawan putus-nyambung. Bersihkan konektor, cek tikungan kabel dan sambungan.' };
      return { level: 'buruk', label: 'Buruk / LOS', hint: 'Di bawah -27 dBm melewati sensitivitas ONU. Cari titik redaman: konektor kotor, tekukan, sambungan jelek.' };
    case 'onu-tx': // daya kirim ONU (upstream)
      if (dbm > 5) return { level: 'overload', label: 'Terlalu tinggi', hint: 'Di luar spesifikasi umum. ONU kemungkinan rusak.' };
      if (dbm >= 0.5) return { level: 'ideal', label: 'Normal', hint: 'Daya kirim ONU sehat (sekitar +0,5 s/d +5 dBm).' };
      if (dbm >= -1) return { level: 'batas', label: 'Agak lemah', hint: 'Laser ONU mulai menua atau konektor kotor.' };
      return { level: 'buruk', label: 'Lemah', hint: 'Laser ONU lemah. Pertimbangkan ganti ONU.' };
    case 'olt-rx': // sinyal naik (upstream) yang diterima port PON OLT dari ONU
      if (dbm > -8) return { level: 'overload', label: 'Terlalu kuat', hint: 'Ada ONU terlalu dekat atau Tx-nya tinggi. Cek ONU tersebut.' };
      if (dbm >= -26) return { level: 'ideal', label: 'Bagus', hint: 'Sinyal naik dari ONU sehat (sekitar -8 s/d -26 dBm).' };
      if (dbm >= -28) return { level: 'batas', label: 'Mendekati batas', hint: 'Sensitivitas OLT Class B+ sekitar -28 dBm. Segera perbaiki jalur.' };
      return { level: 'buruk', label: 'Buruk', hint: 'Di bawah sensitivitas OLT. ONU akan sering offline.' };
    case 'olt-tx': // daya kirim port PON OLT (modul SFP C+/B+)
      if (dbm > 7.5) return { level: 'overload', label: 'Terlalu tinggi', hint: 'Di atas spesifikasi modul PON umum.' };
      if (dbm >= 1.5) return { level: 'ideal', label: 'Normal', hint: 'Modul B+ biasanya +1,5 s/d +5 dBm, C+ sampai sekitar +7 dBm.' };
      if (dbm >= 0) return { level: 'batas', label: 'Agak lemah', hint: 'Modul PON mulai turun. Bersihkan konektor, siapkan cadangan.' };
      return { level: 'buruk', label: 'Lemah', hint: 'Modul PON OLT lemah atau rusak. Ganti SFP.' };
  }
}

export interface SfpType { id: string; name: string; txMin: number; txMax: number; rxSens: number; rxOver: number; note: string }
/** Nilai tipikal dari standar IEEE/datasheet. Selalu cocokkan dengan lembar data modul sendiri. */
export const SFP: SfpType[] = [
  { id: '1g-lx', name: '1G LX (1310 nm, 10 km)', txMin: -9.5, txMax: -3, rxSens: -20, rxOver: -3, note: 'SFP 1000BASE-LX single mode' },
  { id: '1g-bidi', name: '1G BiDi (20 km)', txMin: -9, txMax: -3, rxSens: -21, rxOver: -3, note: 'SFP BiDi satu serat, tipikal 20 km' },
  { id: '1g-sx', name: '1G SX (850 nm, multimode)', txMin: -9.5, txMax: -4, rxSens: -17, rxOver: 0, note: 'SFP 1000BASE-SX' },
  { id: '10g-lr', name: '10G LR (1310 nm, 10 km)', txMin: -8.2, txMax: 0.5, rxSens: -14.4, rxOver: 0.5, note: 'SFP+ 10GBASE-LR' },
  { id: '10g-sr', name: '10G SR (850 nm, multimode)', txMin: -7.3, txMax: -1, rxSens: -9.9, rxOver: -1, note: 'SFP+ 10GBASE-SR' },
];

export function judgeUplink(s: SfpType, dbm: number, kind: 'rx' | 'tx'): Verdict {
  if (kind === 'tx') {
    if (dbm > s.txMax + 1) return { level: 'overload', label: 'Terlalu tinggi', hint: 'Di atas rentang Tx modul ini.' };
    if (dbm >= s.txMin) return { level: 'ideal', label: 'Normal', hint: `Rentang Tx modul: ${s.txMin} s/d ${s.txMax} dBm.` };
    if (dbm >= s.txMin - 1.5) return { level: 'batas', label: 'Agak lemah', hint: 'Laser mulai menurun, bersihkan konektor.' };
    return { level: 'buruk', label: 'Lemah', hint: 'Laser modul lemah. Ganti SFP.' };
  }
  const margin = dbm - s.rxSens;
  if (dbm > s.rxOver) return { level: 'overload', label: 'Terlalu kuat', hint: `Di atas batas overload (${s.rxOver} dBm). Pasang attenuator.` };
  if (margin >= 6) return { level: 'ideal', label: 'Bagus', hint: `Margin ke sensitivitas ${margin.toFixed(1)} dB, aman.` };
  if (margin >= 3) return { level: 'bagus', label: 'Cukup', hint: `Margin ${margin.toFixed(1)} dB. Layak tapi tipis.` };
  if (margin >= 0) return { level: 'batas', label: 'Mendekati batas', hint: `Margin hanya ${margin.toFixed(1)} dB. Rawan error CRC dan link flap.` };
  return { level: 'buruk', label: 'Di bawah sensitivitas', hint: 'Link tidak akan stabil. Cek konektor, patchcord, dan jarak.' };
}

export const dbmToMw = (dbm: number) => Math.pow(10, dbm / 10);
export const mwToDbm = (mw: number) => 10 * Math.log10(mw);

/* ---------- Splitter ---------- */
export interface SplitterRow { ratio: string; ports: number; loss: number }
/** Rugi sisipan tipikal splitter PLC (dB). Nilai maksimum datasheet biasanya sedikit lebih tinggi. */
export const PLC: SplitterRow[] = [
  { ratio: '1:2', ports: 2, loss: 3.7 },
  { ratio: '1:4', ports: 4, loss: 7.2 },
  { ratio: '1:8', ports: 8, loss: 10.4 },
  { ratio: '1:16', ports: 16, loss: 13.7 },
  { ratio: '1:32', ports: 32, loss: 17.1 },
  { ratio: '1:64', ports: 64, loss: 20.5 },
  { ratio: '1:128', ports: 128, loss: 23.7 },
];
export interface Unequal { ratio: string; a: number; b: number }
/** Splitter FBT tidak seimbang (persen daya per output) beserta rugi tipikal tiap port. */
export const UNEQUAL: Unequal[] = [
  { ratio: '50:50', a: 3.4, b: 3.4 },
  { ratio: '60:40', a: 2.5, b: 4.3 },
  { ratio: '70:30', a: 1.7, b: 5.5 },
  { ratio: '80:20', a: 1.1, b: 7.2 },
  { ratio: '90:10', a: 0.6, b: 10.6 },
  { ratio: '95:5', a: 0.4, b: 13.5 },
  { ratio: '99:1', a: 0.2, b: 20.5 },
];
/** Kunci pilihan splitter: PLC "1:8", atau FBT tidak seimbang "80:20|besar" / "80:20|kecil". */
export interface SplitOption { key: string; label: string; ports: number; loss: number }
export const SPLIT_OPTIONS: SplitOption[] = [
  ...PLC.map((r) => ({ key: r.ratio, label: `PLC ${r.ratio}`, ports: r.ports, loss: r.loss })),
  ...UNEQUAL.flatMap((u) => [
    { key: `${u.ratio}|besar`, label: `FBT ${u.ratio}, port ${u.ratio.split(':')[0]}%`, ports: 2, loss: u.a },
    { key: `${u.ratio}|kecil`, label: `FBT ${u.ratio}, port ${u.ratio.split(':')[1]}%`, ports: 2, loss: u.b },
  ]),
];
const splitMap = new Map(SPLIT_OPTIONS.map((r) => [r.key, r]));
export const splitLoss = (key: string) => splitMap.get(key)?.loss ?? 0;
export const splitPorts = (key: string) => splitMap.get(key)?.ports ?? 1;
/** Pembagi teoretis 10*log10(N), pembanding murni. */
export const idealLoss = (ports: number) => 10 * Math.log10(ports);

/* ---------- Link budget ---------- */
export interface Budget {
  km: number; atten: number; split: number; conn: number; connLoss: number; splices: number; spliceLoss: number; extra: number;
}
export function totalLoss(b: Budget) {
  const parts = {
    kabel: b.km * b.atten,
    splitter: b.split,
    konektor: b.conn * b.connLoss,
    sambungan: b.splices * b.spliceLoss,
    cadangan: b.extra,
  };
  const total = Object.values(parts).reduce((a, c) => a + c, 0);
  return { parts, total };
}
/** Panjang maksimum kabel agar Rx tidak melewati batas sensitivitas. */
export function maxKm(tx: number, sens: number, b: Budget) {
  const fixed = b.split + b.conn * b.connLoss + b.splices * b.spliceLoss + b.extra;
  const room = tx - sens - fixed;
  return b.atten > 0 ? Math.max(0, room / b.atten) : 0;
}

/* ---------- Warna core (TIA-598 / standar kabel FO) ---------- */
export interface CoreColor { n: number; id: string; name: string; hex: string; dark: boolean }
export const COLORS: CoreColor[] = [
  { n: 1, id: 'blue', name: 'Biru', hex: '#1d6fe0', dark: true },
  { n: 2, id: 'orange', name: 'Oranye', hex: '#f08a24', dark: false },
  { n: 3, id: 'green', name: 'Hijau', hex: '#1fa64a', dark: true },
  { n: 4, id: 'brown', name: 'Cokelat', hex: '#8a5a2b', dark: true },
  { n: 5, id: 'slate', name: 'Abu-abu', hex: '#8d949c', dark: false },
  { n: 6, id: 'white', name: 'Putih', hex: '#f3f3f0', dark: false },
  { n: 7, id: 'red', name: 'Merah', hex: '#d62b2b', dark: true },
  { n: 8, id: 'black', name: 'Hitam', hex: '#111111', dark: true },
  { n: 9, id: 'yellow', name: 'Kuning', hex: '#f1d21c', dark: false },
  { n: 10, id: 'violet', name: 'Ungu', hex: '#8a3fc4', dark: true },
  { n: 11, id: 'rose', name: 'Pink', hex: '#f08fb4', dark: false },
  { n: 12, id: 'aqua', name: 'Aqua / Tosca', hex: '#27c9c0', dark: false },
];
export interface CoreInfo { core: number; fiber: CoreColor; tube: CoreColor; tubeNo: number; fiberInTube: number; ring: number }
/** Nomor core 1..n → warna serat di dalam tube dan warna tube (buffer tube). */
export function coreInfo(n: number): CoreInfo | null {
  if (!Number.isInteger(n) || n < 1 || n > 1728) return null;
  const idx = n - 1;
  const tubeNo = Math.floor(idx / 12) + 1;
  return { core: n, fiber: COLORS[idx % 12], tube: COLORS[(tubeNo - 1) % 12], tubeNo, fiberInTube: (idx % 12) + 1, ring: Math.floor((tubeNo - 1) / 12) };
}
/** Konfigurasi kabel umum: jumlah core → jumlah tube × serat per tube. */
export const CABLES: { core: number; layout: string }[] = [
  { core: 2, layout: '1 tube × 2 serat' }, { core: 4, layout: '1 tube × 4 serat' }, { core: 6, layout: '1 tube × 6 serat' },
  { core: 12, layout: '1 tube × 12 serat' }, { core: 24, layout: '2 tube × 12 serat' }, { core: 48, layout: '4 tube × 12 serat' },
  { core: 96, layout: '8 tube × 12 serat' }, { core: 144, layout: '12 tube × 12 serat' },
];
