/** Logika OSINT / anti-penipuan. Semua fungsi di sini murni (tanpa jaringan) agar mudah diuji. */

export type Level = 'bahaya' | 'curiga' | 'info' | 'aman';
export interface Finding { level: Level; text: string }

const SECOND_LEVEL = new Set(['co.id', 'go.id', 'or.id', 'ac.id', 'web.id', 'my.id', 'biz.id', 'sch.id', 'mil.id', 'desa.id', 'ponpes.id', 'co.uk', 'com.au', 'co.jp', 'com.sg', 'com.my']);

export function hostOf(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `http://${raw}`);
    return u.hostname.toLowerCase().replace(/\.$/, '') || null;
  } catch {
    return null;
  }
}

export function registrable(host: string): string {
  const parts = host.split('.');
  if (parts.length <= 2) return host;
  const last2 = parts.slice(-2).join('.');
  return SECOND_LEVEL.has(last2) ? parts.slice(-3).join('.') : last2;
}

export const isIPv4 = (s: string) => /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(s);
export const isIPv6 = (s: string) => s.includes(':') && /^[0-9a-f:.]+$/i.test(s);

export function isPrivateIPv4(ip: string) {
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at', 'tiny.cc', 'goo.gl', 'ow.ly', 's.id', 'bitly.com', 'rebrand.ly', 'linktr.ee', 'lnk.bio', 'wa.link', 'shope.ee', 'v.gd', 'l.wl.co']);
const BAD_TLDS = new Set(['top', 'xyz', 'click', 'icu', 'cfd', 'sbs', 'cyou', 'rest', 'monster', 'buzz', 'gq', 'tk', 'ml', 'cf', 'ga', 'zip', 'mov', 'work', 'support', 'loan', 'bid', 'vip', 'live']);
const BRANDS: Record<string, string[]> = {
  bca: ['bca.co.id'], klikbca: ['klikbca.com', 'bca.co.id'], bri: ['bri.co.id'], bni: ['bni.co.id'], mandiri: ['bankmandiri.co.id', 'livin.id'],
  btn: ['btn.co.id'], cimb: ['cimbniaga.co.id'], permata: ['permatabank.com'], dana: ['dana.id'], gopay: ['gopay.co.id', 'gojek.com'], gojek: ['gojek.com'],
  ovo: ['ovo.id'], shopee: ['shopee.co.id', 'shopee.com'], tokopedia: ['tokopedia.com'], lazada: ['lazada.co.id'], bukalapak: ['bukalapak.com'],
  whatsapp: ['whatsapp.com', 'wa.me'], instagram: ['instagram.com'], facebook: ['facebook.com'], tiktok: ['tiktok.com'], google: ['google.com'],
  paypal: ['paypal.com'], telkomsel: ['telkomsel.com'], indosat: ['indosatooredoo.com'], bpjs: ['bpjs-kesehatan.go.id', 'bpjsketenagakerjaan.go.id'],
  jne: ['jne.co.id'], sicepat: ['sicepat.com'], jnt: ['jet.co.id'], anteraja: ['anteraja.id'], pos: ['posindonesia.co.id'], pajak: ['pajak.go.id'],
  komdigi: ['komdigi.go.id'], ojk: ['ojk.go.id'], binance: ['binance.com'], tokocrypto: ['tokocrypto.com'], pln: ['pln.co.id'],
};
const LURE_WORDS = ['login', 'signin', 'verifikasi', 'verify', 'update', 'secure', 'akun', 'account', 'hadiah', 'undian', 'klaim', 'claim', 'bonus', 'promo', 'gratis', 'bantuan', 'blokir', 'resi', 'konfirmasi', 'wallet', 'cek-paket'];

function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

export function analyzeUrl(input: string): { host: string | null; findings: Finding[]; verdict: Level } {
  const findings: Finding[] = [];
  const host = hostOf(input);
  if (!host) return { host, findings: [{ level: 'info', text: 'Tautan tidak valid.' }], verdict: 'info' };
  let url: URL;
  try { url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input.trim()) ? input.trim() : `http://${input.trim()}`); } catch { return { host, findings, verdict: 'info' }; }
  const add = (level: Level, text: string) => findings.push({ level, text });
  const reg = registrable(host);
  const tld = host.split('.').pop() ?? '';

  if (url.protocol === 'http:' && /^http:\/\//i.test(input.trim())) add('curiga', 'Memakai HTTP tanpa enkripsi. Situs resmi bank dan toko hampir selalu HTTPS.');
  if (isIPv4(host)) add('bahaya', 'Alamat berupa angka IP, bukan nama domain. Situs resmi jarang begini.');
  if (/@/.test(input.trim().replace(/^[a-z]+:\/\//i, '').split('/')[0])) add('bahaya', 'Ada tanda @ sebelum domain. Teks sebelum @ hanya pengecoh; yang dituju adalah domain setelahnya.');
  if (host.includes('xn--')) add('bahaya', 'Domain memakai punycode (xn--), bisa jadi huruf mirip yang menyamar sebagai merek asli.');
  if (SHORTENERS.has(reg)) add('curiga', 'Tautan dipendekkan, tujuan asli tersembunyi. Jejak tujuan aslinya ditampilkan di bawah.');
  if (BAD_TLDS.has(tld)) add('curiga', `Akhiran .${tld} sering dipakai situs sekali pakai.`);
  if (host.split('.').length > 4) add('curiga', 'Terlalu banyak subdomain; teknik umum untuk menyembunyikan domain asli.');
  if (url.href.length > 120) add('info', 'Tautan sangat panjang.');
  if (/\.apk(\?|$)/i.test(url.pathname) || /\.(apk|exe|scr|bat|msi|vbs)$/i.test(url.pathname)) add('bahaya', 'Mengarah ke file aplikasi (.apk/.exe). Modus "undangan", "resi", atau "tagihan" berupa APK sering dipakai untuk mencuri data dan menguras rekening. Jangan dipasang.');
  if (url.port && !['80', '443'].includes(url.port)) add('curiga', `Memakai port tidak biasa (${url.port}).`);

  const flat = host.replace(/[^a-z0-9]/g, '');
  const labels = host.split('.');
  for (const [brand, official] of Object.entries(BRANDS)) {
    const isOfficial = official.some((o) => host === o || host.endsWith(`.${o}`) || reg === o);
    if (isOfficial) continue;
    const hit = labels.some((l) => l === brand || l.split('-').includes(brand)) || (brand.length >= 5 && flat.includes(brand));
    const typo = labels.some((l) => l.length >= 5 && brand.length >= 5 && l !== brand && lev(l, brand) === 1);
    if (hit || typo) { add('bahaya', `Memuat nama "${brand}" tetapi bukan domain resminya (${official[0]}). Kemungkinan situs tiruan.`); break; }
  }
  const lures = LURE_WORDS.filter((w) => (host + url.pathname).toLowerCase().includes(w));
  if (lures.length) add('curiga', `Mengandung kata pancingan: ${lures.slice(0, 4).join(', ')}.`);
  if (/\.(go\.id|ac\.id|sch\.id)$/.test(host) === false && /(^|[.-])(go-id|gov|pemerintah|kemenkeu|bansos)([.-]|$)/.test(host)) add('curiga', 'Menyerupai situs pemerintah tetapi bukan berakhiran .go.id.');

  const verdict: Level = findings.some((f) => f.level === 'bahaya') ? 'bahaya' : findings.some((f) => f.level === 'curiga') ? 'curiga' : 'aman';
  if (verdict === 'aman') add('aman', 'Tidak ada ciri mencurigakan pada bentuk tautannya. Ini bukan jaminan aman; cek umur domain dan jangan memasukkan OTP atau PIN.');
  return { host, findings, verdict };
}

/* ---------- pesan penipuan ---------- */
const RULES: { re: RegExp; w: number; why: string }[] = [
  { re: /\b(otp|kode (verifikasi|rahasia)|pin\b|cvv|password|kata sandi)/i, w: 4, why: 'Meminta atau menyinggung OTP, PIN, atau kata sandi. Bank dan layanan resmi tidak pernah memintanya.' },
  { re: /\.apk\b|install (aplikasi|apk)|unduh (aplikasi|apk)|download (aplikasi|apk)/i, w: 5, why: 'Meminta memasang aplikasi/APK di luar toko resmi. Ini cara pencurian data dan pengurasan rekening paling umum.' },
  { re: /(bit\.ly|tinyurl|cutt\.ly|s\.id|rb\.gy|shorturl|t\.ly|is\.gd)\//i, w: 2, why: 'Memakai tautan pendek yang menyembunyikan tujuan.' },
  { re: /(segera|sekarang juga|hari ini juga|1x24 jam|24 jam|batas waktu|terakhir|darurat|buruan)/i, w: 2, why: 'Menekan agar buru-buru, supaya korban tidak sempat berpikir.' },
  { re: /(diblokir|dibekukan|ditutup|dinonaktifkan|akun anda.*(bermasalah|dibatasi))/i, w: 3, why: 'Mengancam akun diblokir atau dibekukan.' },
  { re: /(selamat.*(menang|terpilih)|anda (menang|mendapat|terpilih)|hadiah|undian|pemenang|gratis|bansos|bantuan (dana|tunai))/i, w: 3, why: 'Menjanjikan hadiah atau bantuan yang tidak pernah kamu ikuti.' },
  { re: /(biaya (admin|administrasi|pajak|asuransi|pengiriman|klaim)|uang (muka|jaminan)|deposit|top ?up dulu|transfer (dulu|ke))/i, w: 3, why: 'Meminta biaya di muka sebelum hadiah, pinjaman, atau barang diberikan.' },
  { re: /(pura-pura|mengaku|petugas|kurir|polisi|kejaksaan|bea cukai|customer service|cs (bank|dana|ovo)|pihak (bank|ojk|kepolisian))/i, w: 2, why: 'Mengatasnamakan petugas atau lembaga.' },
  { re: /(gaji|penghasilan|komisi).{0,30}(juta|ribu|per hari|harian)|kerja (online|santai|dari rumah)|(like|subscribe|follow).{0,30}(komisi|dibayar|bonus)|tugas (harian|like)/i, w: 3, why: 'Tawaran kerja dengan bayaran tidak masuk akal atau tugas "like" berbayar.' },
  { re: /(profit|keuntungan|return|cuan).{0,30}(pasti|harian|mingguan|%|persen)|investasi (cepat|aman|pasti)|robot trading|member vip|signal (trading|kripto)/i, w: 3, why: 'Menawarkan untung pasti atau cepat dari investasi.' },
  { re: /(foto|selfie|scan|kirim).{0,20}(ktp|kk|kartu keluarga|npwp|paspor)|data (diri|pribadi|ktp)/i, w: 3, why: 'Meminta KTP, selfie KTP, atau data pribadi.' },
  { re: /(pindah|lanjut|hubungi).{0,20}(whatsapp|wa|telegram|tele)\b/i, w: 1, why: 'Mengajak pindah obrolan ke WhatsApp atau Telegram.' },
  { re: /(rekening|no\.? ?rek|norek|transfer).{0,20}\d{6,}/i, w: 1, why: 'Menyebut nomor rekening untuk transfer.' },
  { re: /(jangan|tidak boleh).{0,25}(beritahu|kasih tahu|cerita|bilang).{0,15}(siapa|keluarga|orang)|rahasiakan/i, w: 3, why: 'Meminta merahasiakan dari keluarga atau orang lain.' },
  { re: /(undangan|resi|tagihan|foto|surat tilang|e-?tilang|lampiran|dokumen).{0,30}(apk|klik|buka link|tautan)/i, w: 2, why: 'Undangan, resi, atau tilang palsu dengan tautan atau lampiran.' },
];

export function scanMessage(text: string) {
  const hits = RULES.filter((r) => r.re.test(text));
  const score = hits.reduce((s, h) => s + h.w, 0);
  const level: Level = score >= 7 ? 'bahaya' : score >= 3 ? 'curiga' : 'aman';
  const urls = Array.from(new Set(text.match(/\b(?:https?:\/\/|www\.)[^\s<>"')]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|id|co\.id|xyz|top|click|site|online|my\.id|link|me|ly)\b(?:\/[^\s<>"')]*)?/gi) ?? []));
  const phones = Array.from(new Set((text.match(/(?:\+?62|0)8[\d\s-]{8,14}\d/g) ?? []).map((p) => p.replace(/[\s-]/g, ''))));
  const accounts = Array.from(new Set((text.match(/\b\d{9,16}\b/g) ?? []).filter((n) => !phones.some((p) => [p, p.replace(/^\+/, ''), p.replace(/^\+?62/, '0')].includes(n)) && !/^(62|08)/.test(n))));
  return { score, level, reasons: hits.map((h) => h.why), urls, phones, accounts };
}

/* ---------- header email ---------- */
export interface Hop { from: string; by: string; ip: string; date: string }

function publicIp(ip: string) {
  if (isIPv4(ip)) return !isPrivateIPv4(ip);
  const v = ip.toLowerCase();
  return !(v === '::1' || v.startsWith('fe80') || v.startsWith('fc') || v.startsWith('fd'));
}

export function parseHeaders(raw: string) {
  const unfolded = raw.replace(/\r/g, '').replace(/\n[ \t]+/g, ' ');
  const lines = unfolded.split('\n');
  const headers: [string, string][] = [];
  for (const l of lines) {
    const m = /^([A-Za-z][A-Za-z0-9-]*):\s*(.*)$/.exec(l);
    if (m) headers.push([m[1].toLowerCase(), m[2]]);
  }
  const all = (k: string) => headers.filter(([n]) => n === k).map(([, v]) => v);
  const one = (k: string) => all(k)[0] ?? '';
  const domainOf = (v: string) => (/@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/.exec(v)?.[1] ?? '').toLowerCase();

  const hops: Hop[] = all('received').map((v) => {
    const ips = (v.match(/\[?((?:\d{1,3}\.){3}\d{1,3})\]?|\[(IPv6:)?([0-9a-f:]{3,})\]/gi) ?? [])
      .map((s) => s.replace(/[[\]]|IPv6:/gi, ''))
      .filter((s) => isIPv4(s) || isIPv6(s));
    return {
      from: /from\s+([^\s(]+)/i.exec(v)?.[1] ?? '',
      by: /by\s+([^\s(]+)/i.exec(v)?.[1] ?? '',
      ip: ips.find(publicIp) ?? ips[0] ?? '',
      date: /;\s*(.+)$/.exec(v)?.[1]?.trim() ?? '',
    };
  });
  const chain = [...hops].reverse(); // urutan dari pengirim ke penerima
  const origin = chain.find((h) => h.ip && publicIp(h.ip))?.ip ?? '';
  const x = one('x-originating-ip').replace(/[[\]\s]/g, '');
  const auth = (name: string) => {
    const v = [...all('authentication-results'), ...all('received-spf')].join(' ');
    return new RegExp(`${name}=([a-z]+)`, 'i').exec(v)?.[1]?.toLowerCase() ?? (name === 'spf' ? /^(pass|fail|softfail|neutral|none)/i.exec(one('received-spf'))?.[1]?.toLowerCase() : undefined) ?? '';
  };
  const spf = auth('spf'), dkim = auth('dkim'), dmarc = auth('dmarc');

  const fromD = domainOf(one('from'));
  const retD = domainOf(one('return-path'));
  const replyD = domainOf(one('reply-to'));
  const midD = domainOf(one('message-id'));
  const findings: Finding[] = [];
  const add = (level: Level, text: string) => findings.push({ level, text });
  if (!headers.length) add('info', 'Tidak ada header yang terbaca. Tempel header lengkap ("Show original" di Gmail).');
  for (const [name, v] of [['SPF', spf], ['DKIM', dkim], ['DMARC', dmarc]] as const) {
    if (!v) add('info', `${name}: tidak ditemukan di header.`);
    else if (v === 'pass') add('aman', `${name}: lulus.`);
    else add(v === 'fail' || v === 'softfail' ? 'bahaya' : 'curiga', `${name}: ${v}. Pengirim tidak terbukti sah.`);
  }
  if (fromD && retD && registrable(fromD) !== registrable(retD)) add('curiga', `Domain "From" (${fromD}) berbeda dengan "Return-Path" (${retD}).`);
  if (fromD && replyD && registrable(fromD) !== registrable(replyD)) add('bahaya', `Balasan diarahkan ke domain lain (${replyD}), bukan ${fromD}. Pola umum penipuan.`);
  if (fromD && midD && registrable(fromD) !== registrable(midD)) add('info', `Domain Message-ID (${midD}) berbeda dengan pengirim.`);
  if (/[<\s][a-z0-9._-]+@(gmail|yahoo|outlook|hotmail)\.com/i.test(one('from')) && /(bank|resmi|official|support|cs|admin)/i.test(one('from'))) add('curiga', 'Mengaku lembaga resmi tetapi memakai email gratisan.');
  return {
    headers: { From: one('from'), 'Reply-To': one('reply-to'), 'Return-Path': one('return-path'), To: one('to'), Subject: one('subject'), Date: one('date'), 'Message-ID': one('message-id') },
    chain, origin: origin || x, spf, dkim, dmarc, findings,
  };
}

/* ---------- nomor telepon (Indonesia) ---------- */
const OPERATORS: Record<string, string> = {};
([
  ['Telkomsel', '811 812 813 821 822 823 851 852 853'],
  ['Indosat Ooredoo Hutchison', '814 815 816 855 856 857 858 895 896 897 898 899'],
  ['XL Axiata', '817 818 819 859 877 878'],
  ['Axis (XL)', '831 832 833 838'],
  ['Smartfren', '881 882 883 884 885 886 887 888 889'],
] as const).forEach(([n, list]) => list.split(' ').forEach((p) => { OPERATORS[p] = n; }));
// Catatan: 895-899 awalnya milik Tri, kini tergabung dengan Indosat.

export function operatorOf(nationalNumber: string) {
  return OPERATORS[nationalNumber.slice(0, 3)] ?? '';
}

/* ---------- format lain ---------- */
export const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`;

export function wib(d = new Date()) {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeStyle: 'long', timeZone: 'Asia/Jakarta' }).format(d);
}

export function daysSince(iso: string) {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : Math.floor((Date.now() - t) / 86400000);
}

export interface RdapSummary {
  domain: string; registrar: string; ianaId: string; created: string; updated: string; expires: string; transferred: string;
  status: string[]; nameservers: string[]; registrantHint: string; dnssec: boolean | null;
  abuseEmail: string; abusePhone: string; registrarUrl: string;
}

const STATUS_ID: Record<string, string> = {
  'ok': 'Aktif normal', 'active': 'Aktif normal',
  'client transfer prohibited': 'Dikunci dari pemindahan registrar (normal)', 'server transfer prohibited': 'Dikunci dari pemindahan oleh registry',
  'client delete prohibited': 'Dikunci dari penghapusan (normal)', 'server delete prohibited': 'Dikunci dari penghapusan oleh registry',
  'client update prohibited': 'Dikunci dari perubahan data (normal)', 'server update prohibited': 'Dikunci dari perubahan oleh registry',
  'client hold': 'DITAHAN registrar: domain tidak aktif di DNS (sering akibat penyalahgunaan atau tagihan)',
  'server hold': 'DITAHAN registry: domain tidak aktif di DNS (sering akibat penyalahgunaan)',
  'pending delete': 'Akan segera dihapus', 'redemption period': 'Masa tebus: domain sudah kedaluwarsa',
  'pending transfer': 'Sedang dipindah registrar', 'pending create': 'Baru didaftarkan, masih diproses', 'inactive': 'Tidak aktif',
};
export const explainStatus = (st: string) => STATUS_ID[st] ?? '';
const normStatus = (st: string) => st.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().trim();

/** Ringkas respons RDAP (RFC 9083) tanpa bergantung pada registry tertentu. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function summarizeRdap(j: any): RdapSummary {
  const ev = (a: string) => (j.events ?? []).find((e: any) => e.eventAction === a)?.eventDate ?? '';
  const reg = (j.entities ?? []).find((e: any) => (e.roles ?? []).includes('registrar'));
  const vc = (e: any, k: string) => e?.vcardArray?.[1]?.find((x: any) => x[0] === k)?.[3];
  const abuse = (reg?.entities ?? []).find((e: any) => (e.roles ?? []).includes('abuse'));
  const registrantRole = (j.entities ?? []).some((e: any) => (e.roles ?? []).includes('registrant'));
  const redactedText = JSON.stringify(j.entities ?? []).toLowerCase();
  const hiddenData = !registrantRole || /redacted|privacy|withheld|data protected/.test(redactedText);
  const link = (reg?.links ?? j.links ?? []).find((l: any) => l.rel === 'about' || l.rel === 'related')?.href ?? '';
  return {
    domain: String(j.ldhName ?? '').toLowerCase(),
    registrar: String(vc(reg, 'fn') ?? reg?.handle ?? ''),
    ianaId: String((reg?.publicIds ?? []).find((p: any) => /iana/i.test(p.type))?.identifier ?? ''),
    created: ev('registration'), updated: ev('last changed'), expires: ev('expiration'), transferred: ev('transfer'),
    status: (j.status ?? []).map(normStatus),
    nameservers: (j.nameservers ?? []).map((n: any) => String(n.ldhName).toLowerCase()),
    registrantHint: hiddenData ? 'Data pemilik disembunyikan atau disamarkan (privasi)' : 'Sebagian data pemilik terlihat di registry',
    dnssec: typeof j.secureDNS?.delegationSigned === 'boolean' ? j.secureDNS.delegationSigned : null,
    abuseEmail: String(vc(abuse, 'email') ?? ''), abusePhone: String(vc(abuse, 'tel') ?? '').replace(/^tel:/, ''),
    registrarUrl: String(link),
  };
}

export function parseSpf(txts: string[]) {
  const rec = txts.find((t) => /^v=spf1\b/i.test(t.trim()));
  if (!rec) return null;
  const all = /([+\-~?]?)all\b/i.exec(rec)?.[1] ?? '';
  return { record: rec, policy: all === '-' ? 'ketat (-all)' : all === '~' ? 'longgar (~all)' : all === '?' ? 'netral (?all)' : all === '+' ? 'TERBUKA (+all)' : 'tanpa "all"', level: (all === '-' ? 'aman' : all === '+' || all === '?' ? 'bahaya' : 'curiga') as Level };
}

export function parseDmarc(txts: string[]) {
  const rec = txts.find((t) => /^v=DMARC1\b/i.test(t.trim()));
  if (!rec) return null;
  const tag = (k: string) => new RegExp(`(?:^|;)\\s*${k}=([^;\\s]+)`, 'i').exec(rec)?.[1] ?? '';
  const p = tag('p').toLowerCase();
  return { record: rec, policy: p, rua: tag('rua'), level: (p === 'reject' ? 'aman' : p === 'quarantine' ? 'curiga' : 'bahaya') as Level };
}

const FREE_HOSTS = ['pages.dev', 'workers.dev', 'vercel.app', 'netlify.app', 'github.io', 'blogspot.com', 'weebly.com', 'wixsite.com', 'webflow.io', '000webhostapp.com', 'web.app', 'firebaseapp.com', 'glitch.me', 'herokuapp.com', 'trycloudflare.com', 'ngrok.io', 'ngrok-free.app', 'repl.co', 'infinityfreeapp.com', 'rf.gd', 'epizy.com', 'my.canva.site', 'carrd.co', 'godaddysites.com'];
export const freeHostOf = (host: string) => FREE_HOSTS.find((h) => host === h || host.endsWith(`.${h}`)) ?? '';

export interface DomainFacts {
  host: string; ageDays: number | null; termDays: number | null; expiresInDays: number | null; privacy: boolean;
  statuses: string[]; dnssec: boolean | null; hasA: boolean; hasMx: boolean; spf: ReturnType<typeof parseSpf>; dmarc: ReturnType<typeof parseDmarc>;
  cdn: string; ipCountries: string[]; certFirstDays: number | null; certCount: number | null; web: { status: number; https: boolean; hops: number } | null;
}

/** Gabungkan semua temuan menjadi skor dan daftar alasan yang bisa dipahami orang awam. */
export function domainRisk(d: DomainFacts) {
  const f: Finding[] = [];
  const add = (level: Level, text: string) => f.push({ level, text });
  let score = 0;
  const bump = (n: number) => { score += n; };
  const url = analyzeUrl(d.host);
  url.findings.filter((x) => x.level === 'bahaya' || x.level === 'curiga').forEach((x) => { add(x.level, x.text); bump(x.level === 'bahaya' ? 4 : 1); });
  const free = freeHostOf(d.host);
  if (free) { add('curiga', `Memakai layanan hosting gratis (${free}). Penipu sering memakainya karena murah dan anonim, tetapi banyak situs sah juga di sini. Laporkan penyalahgunaan ke penyedianya.`); bump(2); }
  if (d.ageDays != null) {
    if (d.ageDays < 30) { add('bahaya', `Domain baru berumur ${d.ageDays} hari. Situs penipuan biasanya baru dibuat dan cepat dibuang.`); bump(4); }
    else if (d.ageDays < 180) { add('curiga', `Domain berumur ${d.ageDays} hari (kurang dari 6 bulan).`); bump(2); }
    else add('aman', `Domain sudah berumur ${Math.floor(d.ageDays / 365)} tahun ${Math.floor((d.ageDays % 365) / 30)} bulan.`);
  }
  if (d.termDays != null && d.termDays <= 380 && d.ageDays != null && d.ageDays < 365) { add('curiga', 'Didaftarkan hanya untuk 1 tahun. Pemilik jangka panjang biasanya mendaftar lebih lama.'); bump(1); }
  if (d.expiresInDays != null && d.expiresInDays < 0) add('curiga', `Domain sudah kedaluwarsa ${-d.expiresInDays} hari lalu.`);
  else if (d.expiresInDays != null && d.expiresInDays < 30) add('info', `Domain akan kedaluwarsa dalam ${d.expiresInDays} hari.`);
  if (d.statuses.some((s) => s.includes('hold'))) { add('bahaya', 'Status domain DITAHAN (hold). Biasanya karena penyalahgunaan atau masalah pembayaran.'); bump(3); }
  if (d.privacy) add('info', 'Data pemilik disamarkan. Umum dan sah, tetapi membuat pelaku sulit dikenali tanpa permintaan aparat ke registrar.');
  if (!d.hasA) { add('curiga', 'Domain tidak punya alamat IP (catatan A/AAAA). Mungkin sudah dimatikan atau belum dipakai.'); bump(1); }
  if (d.cdn) add('info', `Berada di balik ${d.cdn}: alamat IP server aslinya tersembunyi. Laporan penyalahgunaan sebaiknya dikirim juga ke ${d.cdn}.`);
  if (d.certFirstDays != null && d.certFirstDays < 14) { add('curiga', `Sertifikat HTTPS pertama baru terbit ${d.certFirstDays} hari lalu.`); bump(1); }
  if (d.web && !d.web.https) { add('curiga', 'Situs tidak bisa dibuka lewat HTTPS.'); bump(1); }
  if (d.hasMx) {
    if (!d.spf) { add('curiga', 'Menerima email tetapi tidak punya SPF. Email atas nama domain ini mudah dipalsukan.'); bump(1); }
    else if (d.spf.level === 'bahaya') { add('curiga', `SPF ${d.spf.policy}.`); bump(1); }
    if (!d.dmarc) add('info', 'Tidak ada DMARC; surel palsu atas nama domain ini tidak ditolak otomatis.');
  } else add('info', 'Tidak ada catatan MX; domain ini tidak dipakai menerima email.');
  const verdict: Level = f.some((x) => x.level === 'bahaya') || score >= 6 ? 'bahaya' : score >= 2 ? 'curiga' : 'aman';
  return { findings: f.sort((a, b) => ['bahaya', 'curiga', 'info', 'aman'].indexOf(a.level) - ['bahaya', 'curiga', 'info', 'aman'].indexOf(b.level)), score, verdict };
}

export function cdnOf(org: string) {
  const m = /cloudflare|akamai|fastly|cloudfront|incapsula|imperva|sucuri|stackpath|bunny/i.exec(org);
  return m ? m[0].replace(/^./, (c) => c.toUpperCase()) : '';
}
