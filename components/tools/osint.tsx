'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Check, Copy, Download, ExternalLink, Loader2 } from 'lucide-react';
import { Stat, Warn, inputClass } from './shared';
import { analyzeUrl, cdnOf, daysSince, domainRisk, explainStatus, hostOf, isIPv4, isIPv6, operatorOf, parseDmarc, parseHeaders, parseSpf, rupiah, scanMessage, wib, type Finding, type Level, type RdapSummary } from '@/lib/tools/osint';
import { baseName, download, fmtSize } from '@/lib/tools/files';

const btn = 'inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40';
const TONE: Record<Level, string> = { bahaya: 'border-red-500/50 bg-red-500/10 text-red-200', curiga: 'border-amber-400/40 bg-amber-400/10 text-amber-100', info: 'border-white/10 bg-white/[0.03] text-white/70', aman: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-100' };
const LABEL: Record<Level, string> = { bahaya: 'BAHAYA', curiga: 'CURIGA', info: 'INFO', aman: 'AMAN' };
const TXT: Record<Level, string> = { bahaya: 'text-red-400', curiga: 'text-amber-300', info: 'text-white', aman: 'text-emerald-300' };

const Busy = ({ children }: { children: ReactNode }) => <span className="inline-flex items-center gap-2 text-sm text-white/60"><Loader2 size={16} className="animate-spin" />{children}</span>;
const Note = ({ children }: { children: ReactNode }) => <p className="text-xs leading-relaxed text-white/40">{children}</p>;
const Label = ({ label, children }: { label: string; children: ReactNode }) => <label className="block text-[11px] uppercase tracking-[0.15em] text-white/50">{label}{children}</label>;

function Findings({ items }: { items: Finding[] }) {
  return (
    <ul className="space-y-2" aria-live="polite">
      {items.map((f, i) => (
        <li key={i} className={`flex gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${TONE[f.level]}`}>
          <span className="mt-0.5 shrink-0 font-mono text-[10px] font-semibold tracking-[0.15em]">{LABEL[f.level]}</span>
          <span>{f.text}</span>
        </li>
      ))}
    </ul>
  );
}

function Verdict({ level, text }: { level: Level; text: string }) {
  return <div className={`rounded-xl border px-4 py-3 text-lg font-semibold ${TONE[level]}`}>{text}</div>;
}

function CopyBtn({ text, label = 'Salin' }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500); } catch { setOk(false); } }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/80 hover:border-white/40">
      {ok ? <Check size={13} /> : <Copy size={13} />}{ok ? 'Tersalin' : label}
    </button>
  );
}

const Rows = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10">
    {rows.filter(([, v]) => v !== '' && v != null).map(([k, v]) => (
      <div key={k} className="grid gap-1 px-4 py-2.5 text-sm sm:grid-cols-[170px_1fr]">
        <dt className="text-[11px] uppercase tracking-[0.15em] text-white/40">{k}</dt>
        <dd className="min-w-0 break-words font-mono text-white">{v}</dd>
      </div>
    ))}
  </dl>
);

/* ---------- jaringan (dipanggil dari browser) ---------- */
async function dns(name: string, type: string): Promise<string[]> {
  const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`);
  const j = await r.json();
  return (j.Answer ?? []).filter((a: { type: number }) => a.type !== 5).map((a: { data: string }) => a.data.replace(/^"|"$/g, ''));
}

interface IpInfo { ip: string; type?: string; country?: string; region?: string; city?: string; latitude?: number; longitude?: number; connection?: { asn?: number; org?: string; isp?: string; domain?: string }; timezone?: { id?: string } }
async function lookupIp(ip: string): Promise<IpInfo> {
  const r = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`);
  const j = await r.json();
  if (!j.success) throw new Error(j.message || 'IP tidak ditemukan');
  return j;
}

function IpCard({ d }: { d: IpInfo }) {
  return (
    <>
      <Rows rows={[
        ['IP', d.ip], ['Jenis', d.type], ['Negara', d.country], ['Provinsi / kota', [d.region, d.city].filter(Boolean).join(' / ')],
        ['Koordinat (perkiraan)', d.latitude != null ? `${d.latitude}, ${d.longitude}` : ''],
        ['ISP / organisasi', d.connection?.isp || d.connection?.org], ['ASN', d.connection?.asn ? `AS${d.connection.asn} ${d.connection.org ?? ''}` : ''], ['Domain ISP', d.connection?.domain], ['Zona waktu', d.timezone?.id],
      ]} />
      <Note>Data dari ipwho.is (IP yang kamu cek dikirim ke layanan itu). Lokasi IP hanya perkiraan tingkat kota dan sering menunjuk kantor ISP, data center, atau VPN, bukan rumah pelaku. Untuk mengetahui pemilik sebenarnya, aparat harus meminta data pelanggan ke ISP lewat jalur hukum.</Note>
    </>
  );
}

/* ---------- 1. cek domain ---------- */
type DnsMap = Record<string, string[]>;
interface DomainData {
  host: string; domain: string; rdap: RdapSummary | null; rdapErr: string;
  certs: { count: number; first: string; subdomains: string[]; subdomainTotal: number; issuers: string[] } | null; certsErr: string;
  web: { https: boolean; final: string; hops: { url: string; status: number }[]; headers: Record<string, string>; truncated: boolean } | null;
  dns: DnsMap; dnsOk: boolean; ips: IpInfo[];
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-2"><h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-red-300/80">{title}</h3>{children}</section>
);
const day = (iso: string) => (iso ? iso.slice(0, 10) : '');
const until = (iso: string) => { const t = Date.parse(iso); return Number.isNaN(t) ? null : Math.ceil((t - Date.now()) / 86400000); };

function summaryText(d: DomainData, risk: ReturnType<typeof domainRisk>) {
  const r = d.rdap;
  const lines = [
    `HASIL PEMERIKSAAN DOMAIN: ${d.host}`, `Diperiksa: ${wib()}`, `Penilaian: ${risk.verdict.toUpperCase()}`, '',
    ...risk.findings.filter((x) => x.level !== 'aman').map((x) => `- [${x.level}] ${x.text}`), '',
    r ? `Registrar: ${r.registrar || '-'}${r.ianaId ? ` (IANA ${r.ianaId})` : ''}\nDidaftarkan: ${day(r.created) || '-'}\nKedaluwarsa: ${day(r.expires) || '-'}\nEmail penyalahgunaan: ${r.abuseEmail || '-'}\nNameserver: ${r.nameservers.join(', ') || '-'}` : 'Data registrasi: tidak tersedia',
    d.ips.length ? `IP: ${d.ips.map((i) => `${i.ip} (${i.country ?? '?'}, ${i.connection?.org ?? i.connection?.isp ?? '?'})`).join('; ')}` : '',
    d.web ? `Tujuan akhir situs: ${d.web.final}` : '',
  ];
  return lines.filter((l) => l !== undefined).join('\n');
}

export function DomainCheck() {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState('');
  const [err, setErr] = useState('');
  const [d, setD] = useState<DomainData | null>(null);
  const go = async () => {
    const host = hostOf(q);
    if (!host || isIPv4(host) || !host.includes('.')) { setErr('Masukkan nama domain, misalnya contoh.com'); return; }
    setErr(''); setBusy(true); setD(null); setStep('Mengambil data registrasi, sertifikat, dan situs...');
    const types = ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CAA', 'SOA'];
    const [srv, ...recs] = await Promise.allSettled([
      fetch(`/api/osint/domain?d=${encodeURIComponent(host)}`).then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }),
      ...types.map((t) => dns(host, t)), dns(`_dmarc.${host}`, 'TXT'),
    ]);
    if (srv.status === 'rejected') { setErr((srv.reason as Error).message || 'Server tidak merespons.'); setBusy(false); return; }
    const dnsMap: DnsMap = {};
    [...types, 'DMARC'].forEach((t, i) => { const r = recs[i]; if (r.status === 'fulfilled') dnsMap[t] = r.value; });
    setStep('Mencari lokasi dan penyedia hosting...');
    const addrs = [...(dnsMap.A ?? []), ...(dnsMap.AAAA ?? [])].filter((x) => isIPv4(x) || isIPv6(x)).slice(0, 3);
    const ips = (await Promise.allSettled(addrs.map(lookupIp))).flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const j = srv.value;
    setD({ host, domain: j.domain, rdap: j.rdap, rdapErr: j.rdapErr, certs: j.certs, certsErr: j.certsErr, web: j.web, dns: dnsMap, dnsOk: Object.keys(dnsMap).length > 0, ips });
    setBusy(false);
  };

  const r = d?.rdap ?? null;
  const risk = d ? (() => {
    const age = r?.created ? daysSince(r.created) : null;
    const term = r?.created && r.expires ? Math.round((Date.parse(r.expires) - Date.parse(r.created)) / 86400000) : null;
    const txt = d.dns.TXT ?? [];
    const cdn = d.ips.map((i) => cdnOf(`${i.connection?.org ?? ''} ${i.connection?.isp ?? ''}`)).find(Boolean) ?? '';
    return domainRisk({
      host: d.host, ageDays: age, termDays: term, expiresInDays: r?.expires ? until(r.expires) : null, privacy: !!r && r.registrantHint.includes('disembunyikan'),
      statuses: r?.status ?? [], dnssec: r?.dnssec ?? null, hasA: (d.dns.A?.length ?? 0) + (d.dns.AAAA?.length ?? 0) > 0 || !d.dnsOk, hasMx: (d.dns.MX?.length ?? 0) > 0,
      spf: parseSpf(txt), dmarc: parseDmarc(d.dns.DMARC ?? []), cdn, ipCountries: d.ips.map((i) => i.country ?? ''),
      certFirstDays: d.certs?.first ? daysSince(d.certs.first) : null, certCount: d.certs?.count ?? null,
      web: d.web ? { status: d.web.hops.at(-1)?.status ?? 0, https: d.web.https, hops: d.web.hops.length } : null,
    });
  })() : null;
  const age = r?.created ? daysSince(r.created) : null;
  const spf = d ? parseSpf(d.dns.TXT ?? []) : null;
  const dmarc = d ? parseDmarc(d.dns.DMARC ?? []) : null;
  const enc = encodeURIComponent(d?.host ?? '');
  const links: [string, string][] = d ? [
    ['VirusTotal', `https://www.virustotal.com/gui/domain/${enc}`], ['urlscan.io', `https://urlscan.io/search/#domain:${enc}`], ['URLhaus', `https://urlhaus.abuse.ch/browse.php?search=${enc}`],
    ['Google Safe Browsing', `https://transparencyreport.google.com/safe-browsing/search?url=${enc}`], ['crt.sh', `https://crt.sh/?q=${enc}`], ['Web Archive', `https://web.archive.org/web/*/${enc}`],
    ...(d.host.endsWith('.id') ? ([['PANDI (domain .id)', 'https://pandi.id']] as [string, string][]) : []),
  ] : [];

  return (
    <>
      <Label label="Domain atau tautan"><input className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="contoh.com" /></Label>
      <div className="flex flex-wrap items-center gap-4"><button type="button" className={btn} disabled={busy || !q.trim()} onClick={go}>Periksa domain</button>{busy && <Busy>{step}</Busy>}</div>
      {err && <Warn>{err}</Warn>}
      {d && risk && (
        <div className="space-y-6">
          <Verdict level={risk.verdict} text={risk.verdict === 'bahaya' ? 'Berisiko tinggi. Jangan beri data atau uang.' : risk.verdict === 'curiga' ? 'Ada tanda yang perlu diwaspadai.' : 'Tidak ada tanda bahaya yang mencolok.'} />
          <Section title="Ringkasan temuan"><Findings items={risk.findings} /></Section>

          <Section title="Registrasi">
            {r ? (
              <>
                <Rows rows={[
                  ['Domain terdaftar', r.domain || d.domain], ['Registrar', r.registrar ? `${r.registrar}${r.ianaId ? ` (IANA ${r.ianaId})` : ''}` : ''],
                  ['Didaftarkan', r.created ? `${day(r.created)} (${age} hari lalu)` : ''], ['Terakhir diubah', day(r.updated)], ['Dipindah registrar', day(r.transferred)],
                  ['Kedaluwarsa', r.expires ? `${day(r.expires)} (${until(r.expires)} hari lagi)` : ''], ['DNSSEC', r.dnssec == null ? '' : r.dnssec ? 'Aktif' : 'Tidak aktif'], ['Pemilik', r.registrantHint],
                  ['Nameserver', r.nameservers.join('\n')],
                ]} />
                {r.status.length > 0 && <ul className="space-y-1 text-xs text-white/60">{r.status.map((st) => <li key={st}><span className="font-mono text-white/80">{st}</span>{explainStatus(st) && ` : ${explainStatus(st)}`}</li>)}</ul>}
              </>
            ) : <Warn>Data registrasi tidak tersedia: {d.rdapErr || 'registry tidak merespons'}</Warn>}
          </Section>

          {r && (r.abuseEmail || r.abusePhone) && (
            <Section title="Kontak laporan penyalahgunaan registrar">
              <Rows rows={[['Email abuse', r.abuseEmail], ['Telepon', r.abusePhone]]} />
              <div className="flex flex-wrap gap-2">{r.abuseEmail && <CopyBtn text={r.abuseEmail} label="Salin email abuse" />}<CopyBtn text={summaryText(d, risk)} label="Salin ringkasan untuk laporan" /></div>
              <Note>Kirim bukti (tangkapan layar, tautan, ringkasan ini) ke email tersebut dan minta domain ditangguhkan. Registrar wajib menanggapi laporan penyalahgunaan.</Note>
            </Section>
          )}

          <Section title="Hosting dan alamat IP">
            {d.ips.length ? d.ips.map((i) => <IpCard key={i.ip} d={i} />) : <Note>Tidak ada IP yang bisa dilacak.</Note>}
          </Section>

          <Section title="Catatan DNS">
            {d.dnsOk ? <Rows rows={Object.entries(d.dns).map(([k, v]) => [k === 'DMARC' ? '_dmarc (TXT)' : k, v.length ? v.join('\n') : '(kosong)'] as [string, ReactNode])} /> : <Warn>Data DNS tidak bisa diambil dari browser ini.</Warn>}
          </Section>

          {(d.dns.MX?.length ?? 0) > 0 && (
            <Section title="Keamanan email domain">
              <Findings items={[
                spf ? { level: spf.level, text: `SPF ${spf.policy}` } : { level: 'curiga', text: 'SPF tidak ada.' },
                dmarc ? { level: dmarc.level, text: `DMARC kebijakan "${dmarc.policy || 'tidak jelas'}"${dmarc.rua ? `, laporan ke ${dmarc.rua}` : ''}` } : { level: 'info', text: 'DMARC tidak ada.' },
              ]} />
            </Section>
          )}

          <Section title="Sertifikat HTTPS dan subdomain">
            {d.certs ? (
              <>
                <Rows rows={[['Jumlah sertifikat tercatat', String(d.certs.count)], ['Sertifikat pertama', d.certs.first ? `${day(d.certs.first)} (${daysSince(d.certs.first)} hari lalu)` : ''], ['Penerbit', d.certs.issuers.join(', ')], [`Subdomain terlihat (${d.certs.subdomainTotal})`, d.certs.subdomains.join('\n')]]} />
                <Note>Dari log Certificate Transparency. Subdomain yang pernah mendapat sertifikat ikut terlihat, kadang membuka layanan tersembunyi.</Note>
              </>
            ) : <Note>{d.certsErr || 'Tidak ada data sertifikat.'}</Note>}
          </Section>

          <Section title="Situs web">
            {d.web ? (
              <>
                <Rows rows={[['Protokol', d.web.https ? 'HTTPS' : 'Hanya HTTP'], ['Jumlah pengalihan', String(d.web.hops.length - 1)], ['Tujuan akhir', d.web.final], ['Kode respons', String(d.web.hops.at(-1)?.status ?? '')], ...Object.entries(d.web.headers).map(([k, v]) => [k, v] as [string, ReactNode])]} />
                {!d.web.headers['strict-transport-security'] && d.web.https && <Note>Tidak ada header HSTS dan keamanan lain; umum pada situs buatan cepat, bukan bukti penipuan.</Note>}
              </>
            ) : <Note>Situs tidak merespons dari server kami (mati, memblokir, atau tidak punya halaman).</Note>}
          </Section>

          <Section title="Periksa lebih lanjut">
            <div className="flex flex-wrap gap-2">{links.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/80 hover:border-white/40">{n} <ExternalLink size={12} /></a>)}</div>
            <div className="pt-1"><CopyBtn text={summaryText(d, risk)} label="Salin ringkasan hasil" /></div>
          </Section>
          <Note>Data DNS dari dns.google, registrasi dari rdap.org, sertifikat dari crt.sh, dan lokasi IP dari ipwho.is. Domain yang kamu cek ikut dikirim ke layanan itu. Identitas pemilik hanya bisa dibuka registrar atas permintaan aparat.</Note>
        </div>
      )}
    </>
  );
}

/* ---------- 2. analisis tautan ---------- */
export function LinkCheck() {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ a: ReturnType<typeof analyzeUrl>; hops?: { url: string; status: number; location?: string }[]; final?: string; fa?: ReturnType<typeof analyzeUrl>; err?: string; trunc?: boolean } | null>(null);
  const go = async () => {
    setBusy(true); setOut(null);
    const a = analyzeUrl(q);
    try {
      const r = await fetch(`/api/osint/redirect?u=${encodeURIComponent(q.trim())}`);
      const j = await r.json();
      if (!r.ok) setOut({ a, err: j.error });
      else setOut({ a, hops: j.hops, final: j.final, trunc: j.truncated, fa: hostOf(j.final) !== a.host ? analyzeUrl(j.final) : undefined });
    } catch { setOut({ a, err: 'Server tidak bisa menelusuri tautan ini.' }); }
    setBusy(false);
  };
  const worst = out && (out.fa && out.fa.verdict === 'bahaya' ? 'bahaya' : out.a.verdict);
  return (
    <>
      <Label label="Tautan yang mencurigakan"><input className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="https://bit.ly/..." /></Label>
      <div className="flex flex-wrap items-center gap-4"><button type="button" className={btn} disabled={busy || !q.trim()} onClick={go}>Analisis tautan</button>{busy && <Busy>Menelusuri tujuan...</Busy>}</div>
      <Note>Tautan hanya diperiksa lewat server kami tanpa dibuka di perangkatmu, dan isi halamannya tidak diunduh. Jangan klik tautan penipuan dari HP atau komputer pribadi.</Note>
      {out && worst && (
        <>
          <Verdict level={worst} text={worst === 'bahaya' ? 'Sangat mencurigakan. Jangan dibuka.' : worst === 'curiga' ? 'Ada tanda mencurigakan. Hati-hati.' : 'Tidak ada ciri mencolok dari bentuk tautannya'} />
          <Findings items={out.a.findings} />
          {out.err && <Warn>Penelusuran redirect gagal: {out.err}</Warn>}
          {out.hops && (
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.15em] text-white/50">Jejak pengalihan ({out.hops.length} langkah)</p>
              <ol className="space-y-2">{out.hops.map((h, i) => (
                <li key={i} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 font-mono text-xs text-white/80"><span className="mr-2 text-white/40">{i + 1}.</span><span className="break-all">{h.url}</span> <span className="text-amber-300">[{h.status}]</span></li>
              ))}</ol>
              <p className="text-sm text-white">Tujuan akhir: <span className="break-all font-mono text-red-300">{out.final}</span></p>
              {out.trunc && <Warn>Pengalihan terlalu panjang dan dihentikan di langkah ke-10.</Warn>}
              {out.fa && <><p className="pt-2 text-[11px] uppercase tracking-[0.15em] text-white/50">Analisis tujuan akhir</p><Findings items={out.fa.findings} /></>}
            </div>
          )}
        </>
      )}
    </>
  );
}

/* ---------- 3. cek pesan ---------- */
export function MessageCheck() {
  const [t, setT] = useState('');
  const r = t.trim() ? scanMessage(t) : null;
  return (
    <>
      <Label label="Tempel pesan SMS, WhatsApp, atau email"><textarea className={`${inputClass} min-h-40 font-sans`} value={t} onChange={(e) => setT(e.target.value)} placeholder="Selamat! Anda mendapat hadiah..." /></Label>
      {r && (
        <>
          <Verdict level={r.level} text={r.level === 'bahaya' ? `Sangat mirip penipuan (skor ${r.score})` : r.level === 'curiga' ? `Ada ciri penipuan (skor ${r.score})` : 'Tidak terdeteksi pola penipuan umum'} />
          {r.reasons.length > 0 && <Findings items={r.reasons.map((text) => ({ level: 'curiga' as Level, text }))} />}
          {(r.urls.length > 0 || r.phones.length > 0 || r.accounts.length > 0) && (
            <Rows rows={[['Tautan ditemukan', r.urls.join('\n')], ['Nomor HP ditemukan', r.phones.join('\n')], ['Kemungkinan no. rekening', r.accounts.join('\n')]]} />
          )}
          <Note>Hasil berdasarkan pola kata yang umum dipakai penipu, bukan kepastian. Pesan yang tidak terdeteksi belum tentu aman. Kalau diminta OTP, PIN, atau uang, anggap penipuan.</Note>
        </>
      )}
    </>
  );
}

/* ---------- 4. header email ---------- */
export function EmailHeader() {
  const [t, setT] = useState('');
  const [ip, setIp] = useState<IpInfo | null>(null);
  const [ipErr, setIpErr] = useState('');
  const r = t.trim() ? parseHeaders(t) : null;
  const trace = async (addr: string) => { setIp(null); setIpErr(''); try { setIp(await lookupIp(addr)); } catch (e) { setIpErr((e as Error).message || 'Gagal melacak IP'); } };
  return (
    <>
      <Label label="Tempel header email lengkap"><textarea className={`${inputClass} min-h-48`} value={t} onChange={(e) => { setT(e.target.value); setIp(null); }} placeholder={'Received: from ...\nAuthentication-Results: ...\nFrom: ...'} /></Label>
      <Note>Di Gmail: buka email, titik tiga, "Tampilkan asli" (Show original). Di Outlook: File, Properti, Header internet.</Note>
      {r && (
        <>
          <Findings items={r.findings} />
          <Rows rows={Object.entries(r.headers) as [string, ReactNode][]} />
          {r.chain.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.15em] text-white/50">Jalur email (dari pengirim ke penerima)</p>
              <ol className="space-y-2">{r.chain.map((h, i) => (
                <li key={i} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 font-mono text-xs text-white/80"><span className="mr-2 text-white/40">{i + 1}.</span>{h.from || '?'} → {h.by || '?'} {h.ip && <span className="text-emerald-300">[{h.ip}]</span>}<span className="block text-white/40">{h.date}</span></li>
              ))}</ol>
            </div>
          )}
          {r.origin && <div className="flex flex-wrap items-center gap-3"><Stat label="Perkiraan IP asal" value={r.origin} /><button type="button" className={btn} onClick={() => trace(r.origin)}>Lacak IP ini</button></div>}
          {ipErr && <Warn>{ipErr}</Warn>}
          {ip && <IpCard d={ip} />}
        </>
      )}
    </>
  );
}

/* ---------- 5. lacak IP ---------- */
export function IpLookup() {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [d, setD] = useState<IpInfo | null>(null);
  const go = async (own = false) => {
    const v = q.trim();
    if (!own && !isIPv4(v) && !isIPv6(v)) { setErr('Masukkan alamat IPv4 atau IPv6 yang valid.'); return; }
    setErr(''); setBusy(true); setD(null);
    try { setD(await lookupIp(own ? '' : v)); } catch (e) { setErr((e as Error).message || 'Gagal mengambil data'); }
    setBusy(false);
  };
  return (
    <>
      <Label label="Alamat IP"><input className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="8.8.8.8" /></Label>
      <div className="flex flex-wrap items-center gap-3"><button type="button" className={btn} disabled={busy || !q.trim()} onClick={() => go()}>Lacak IP</button><button type="button" className="rounded-xl border border-white/20 px-5 py-3 text-sm text-white hover:border-white/50 disabled:opacity-40" disabled={busy} onClick={() => go(true)}>IP saya</button>{busy && <Busy>Mencari...</Busy>}</div>
      {err && <Warn>{err}</Warn>}
      {d && <IpCard d={d} />}
    </>
  );
}

/* ---------- 6. nomor telepon ---------- */
export function PhoneCheck() {
  const [q, setQ] = useState('');
  const [r, setR] = useState<{ valid: boolean; intl: string; e164: string; country: string; nat: string; op: string; mobile: boolean } | null>(null);
  const [err, setErr] = useState('');
  const go = async () => {
    const { parsePhoneNumberFromString } = await import('libphonenumber-js/min');
    const p = parsePhoneNumberFromString(q.trim(), 'ID');
    if (!p) { setErr('Nomor tidak bisa dibaca. Contoh: 0812 3456 7890 atau +62 812 3456 7890'); setR(null); return; }
    setErr('');
    const nat = String(p.nationalNumber);
    setR({ valid: p.isValid(), intl: p.formatInternational(), e164: p.number, country: p.country ?? `+${p.countryCallingCode}`, nat, op: p.countryCallingCode === '62' ? operatorOf(nat) : '', mobile: p.countryCallingCode === '62' && nat.startsWith('8') });
  };
  return (
    <>
      <Label label="Nomor telepon"><input className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="0812 3456 7890" inputMode="tel" /></Label>
      <button type="button" className={btn} disabled={!q.trim()} onClick={go}>Periksa nomor</button>
      {err && <Warn>{err}</Warn>}
      {r && (
        <>
          <Findings items={[
            r.valid ? { level: 'aman', text: 'Format nomor valid.' } : { level: 'curiga', text: 'Format nomor tidak valid atau tidak lengkap.' },
            ...(r.country !== 'ID' ? [{ level: 'curiga' as Level, text: `Nomor berkode negara ${r.country}. Hati-hati bila mengaku dari Indonesia.` }] : []),
            ...(r.country === 'ID' && !r.mobile ? [{ level: 'info' as Level, text: 'Bukan nomor seluler (telepon rumah atau layanan).' }] : []),
          ]} />
          <Rows rows={[['Format internasional', r.intl], ['Format E.164', r.e164], ['Negara', r.country], ['Operator (awal nomor)', r.op ? `${r.op}*` : r.mobile ? 'Tidak dikenali' : '']]} />
          <div className="flex flex-wrap gap-2">
            <a href="https://aduannomor.id" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm text-white hover:border-white/50">Cek di AduanNomor.id <ExternalLink size={14} /></a>
            <CopyBtn text={r.e164} label="Salin E.164" />
          </div>
          <Note>*Operator ditebak dari awalan nomor. Nomor bisa dipindah antaroperator, jadi tidak selalu tepat. Alat ini tidak bisa dan tidak dimaksudkan untuk mengetahui siapa pemilik nomor. Untuk itu, laporkan ke AduanNomor.id atau polisi.</Note>
        </>
      )}
    </>
  );
}

/* ---------- 7. metadata foto ---------- */
export function PhotoMeta() {
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState<Record<string, unknown> | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setFile(f); setBusy(true); setData(undefined);
    try {
      const { default: exifr } = await import('exifr');
      const d = (await exifr.parse(f, { gps: true, tiff: true, exif: true, ifd0: {}, mergeOutput: true })) as Record<string, unknown> | undefined;
      const useful = d && ['Make', 'Model', 'Software', 'DateTimeOriginal', 'CreateDate', 'ModifyDate', 'latitude'].some((k) => d[k] != null);
      setData(useful ? d : null);
    } catch { setData(null); }
    setBusy(false);
  };
  const g = (k: string) => { const v = data?.[k]; return v instanceof Date ? v.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' (waktu kamera)' : v == null ? '' : String(v); };
  const lat = data?.latitude as number | undefined, lon = data?.longitude as number | undefined;
  return (
    <>
      <Label label="Foto (JPG, HEIC, atau PNG)"><input type="file" accept="image/*" className={`${inputClass} font-sans file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white`} onChange={(e) => pick(e.target.files?.[0])} /></Label>
      {busy && <Busy>Membaca metadata...</Busy>}
      {file && data === null && <Findings items={[{ level: 'info', text: 'Tidak ada metadata EXIF. Foto dari WhatsApp, Telegram, dan tangkapan layar biasanya sudah dibersihkan.' }]} />}
      {data && (
        <>
          <Rows rows={[['Nama file', file?.name], ['Ukuran', file ? fmtSize(file.size) : ''], ['Merek kamera', g('Make')], ['Model', g('Model')], ['Software', g('Software')], ['Waktu foto', g('DateTimeOriginal') || g('CreateDate')], ['Waktu diubah', g('ModifyDate')], ['Lebar x tinggi', data.ExifImageWidth ? `${g('ExifImageWidth')} x ${g('ExifImageHeight')}` : ''], ['Lensa', g('LensModel')], ['Koordinat GPS', lat != null ? `${lat.toFixed(6)}, ${lon!.toFixed(6)}` : '']]} />
          {lat != null && <a className="inline-flex items-center gap-2 text-sm text-red-300 underline" target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`}>Lihat lokasi di peta <ExternalLink size={13} /></a>}
          {g('Software') && <Findings items={[{ level: 'info', text: `Software pengolah: ${g('Software')}. Bisa menandakan foto pernah diedit.` }]} />}
        </>
      )}
      <Note>Dibaca di perangkatmu, file tidak diunggah. Metadata mudah dipalsukan atau dihapus, jadi hanya petunjuk, bukan bukti utama. Hati-hati: saat membagikan fotomu sendiri, lokasi GPS bisa ikut terbawa.</Note>
    </>
  );
}

/* ---------- 8. hash bukti ---------- */
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
export function EvidenceHash() {
  const [rows, setRows] = useState<{ name: string; size: number; modified: string; sha256: string; sha512: string }[]>([]);
  const [at, setAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (!files.length) return;
    if (files.some((f) => f.size > 400 * 1024 * 1024)) { setErr('Ada file lebih dari 400 MB. Pilih file lebih kecil.'); return; }
    setErr(''); setBusy(true);
    const out: typeof rows = [];
    for (const f of files) {
      const buf = await f.arrayBuffer();
      out.push({ name: f.name, size: f.size, modified: new Date(f.lastModified).toISOString(), sha256: hex(await crypto.subtle.digest('SHA-256', buf)), sha512: hex(await crypto.subtle.digest('SHA-512', buf)) });
    }
    setRows((p) => [...p, ...out]); setAt(wib()); setBusy(false);
  };
  const report = `DAFTAR HASH BARANG BUKTI DIGITAL\nDicatat: ${at}\n\n` + rows.map((r, i) => `${i + 1}. ${r.name}\n   Ukuran   : ${r.size} byte\n   Diubah   : ${r.modified}\n   SHA-256  : ${r.sha256}\n   SHA-512  : ${r.sha512}\n`).join('\n') + '\nCatatan: hash membuktikan file tidak berubah sejak dicatat. Simpan file asli tanpa diedit.\n';
  return (
    <>
      <Label label="File bukti (screenshot, rekaman, bukti transfer, dll.)"><input type="file" multiple className={`${inputClass} font-sans file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white`} onChange={(e) => { pick(e.target.files); e.target.value = ''; }} /></Label>
      {busy && <Busy>Menghitung hash...</Busy>}
      {err && <Warn>{err}</Warn>}
      {rows.length > 0 && (
        <>
          <div className="space-y-2">{rows.map((r, i) => (
            <div key={i} className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs"><p className="text-sm text-white">{r.name} <span className="text-white/40">· {fmtSize(r.size)}</span></p><p className="mt-2 break-all font-mono text-emerald-300">SHA-256: {r.sha256}</p></div>
          ))}</div>
          <div className="flex flex-wrap gap-2"><CopyBtn text={report} label="Salin daftar" /><button type="button" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/80 hover:border-white/40" onClick={() => download(new Blob([report], { type: 'text/plain' }), 'hash-barang-bukti.txt')}><Download size={13} />Unduh .txt</button><button type="button" className="text-xs text-white/50 underline" onClick={() => setRows([])}>Kosongkan</button></div>
        </>
      )}
      <Note>Hash adalah sidik jari file. Catat hash saat bukti masih utuh; bila nanti file dipertanyakan, hash yang sama membuktikan isinya tidak diubah. Hitungannya dilakukan di perangkatmu.</Note>
    </>
  );
}

/* ---------- 9. laporan kronologi ---------- */
const KINDS = ['Penipuan belanja online', 'Penipuan investasi', 'Penipuan mengaku pihak lain (bank, kurir, polisi)', 'Penipuan lowongan kerja', 'Pembobolan rekening atau akun', 'Pencurian (barang atau data)', 'Pemerasan atau ancaman', 'Lainnya'];
const EVIDENCE = ['Tangkapan layar percakapan', 'Bukti transfer', 'Mutasi rekening', 'Rekaman telepon', 'Tautan atau situs pelaku', 'Foto atau video kejadian', 'Email asli (header)'];
export function ReportBuilder() {
  const [f, setF] = useState({ kind: KINDS[0], when: '', story: '', loss: '', suspect: '', phone: '', bank: '', account: '', link: '', name: '', contact: '', hashes: '' });
  const [ev, setEv] = useState<string[]>([]);
  const [stamp, setStamp] = useState('');
  useEffect(() => setStamp(wib()), []); // diisi di browser agar tidak beda dengan HTML server
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const when = f.when ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(f.when)) + ' WIB' : '-';
  const loss = Number(f.loss) > 0 ? rupiah(Number(f.loss)) : '-';
  const text = [
    'LAPORAN KRONOLOGI KEJADIAN', `Disusun: ${stamp}`, '',
    '1. JENIS KEJADIAN', f.kind, '',
    '2. WAKTU KEJADIAN', when, '',
    '3. IDENTITAS PELAPOR', `Nama   : ${f.name || '-'}`, `Kontak : ${f.contact || '-'}`, '',
    '4. DATA TERLAPOR (yang diketahui)', `Nama / akun    : ${f.suspect || '-'}`, `Nomor telepon  : ${f.phone || '-'}`, `Bank / e-wallet: ${f.bank || '-'}`, `No. rekening   : ${f.account || '-'}`, `Tautan / situs : ${f.link || '-'}`, '',
    '5. KERUGIAN', loss, '',
    '6. KRONOLOGI', f.story || '-', '',
    '7. BARANG BUKTI', ev.length ? ev.map((e) => `- ${e}`).join('\n') : '-', ...(f.hashes ? ['', 'Hash file bukti:', f.hashes] : []), '',
    '8. PERMOHONAN', 'Mohon dilakukan penelusuran dan pemblokiran rekening atau nomor terlapor serta tindakan hukum sesuai ketentuan.', '',
    'Demikian laporan ini dibuat dengan sebenarnya.',
  ].join('\n');
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Label label="Jenis kejadian"><select className={inputClass} value={f.kind} onChange={set('kind')}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></Label>
        <Label label="Waktu kejadian"><input type="datetime-local" className={inputClass} value={f.when} onChange={set('when')} /></Label>
        <Label label="Nama pelapor"><input className={inputClass} value={f.name} onChange={set('name')} /></Label>
        <Label label="Kontak pelapor"><input className={inputClass} value={f.contact} onChange={set('contact')} /></Label>
        <Label label="Nama / akun pelaku"><input className={inputClass} value={f.suspect} onChange={set('suspect')} /></Label>
        <Label label="Nomor telepon pelaku"><input className={inputClass} value={f.phone} onChange={set('phone')} /></Label>
        <Label label="Bank atau e-wallet pelaku"><input className={inputClass} value={f.bank} onChange={set('bank')} /></Label>
        <Label label="Nomor rekening pelaku"><input className={inputClass} value={f.account} onChange={set('account')} inputMode="numeric" /></Label>
        <Label label="Tautan / situs pelaku"><input className={inputClass} value={f.link} onChange={set('link')} /></Label>
        <Label label="Total kerugian (Rp)"><input type="number" min="0" className={inputClass} value={f.loss} onChange={set('loss')} /></Label>
      </div>
      <Label label="Kronologi (urut dari awal)"><textarea className={`${inputClass} min-h-36 font-sans`} value={f.story} onChange={set('story')} placeholder="Tanggal, jam, siapa menghubungi, apa yang dijanjikan, berapa kali transfer..." /></Label>
      <fieldset className="space-y-2"><legend className="text-[11px] uppercase tracking-[0.15em] text-white/50">Barang bukti yang kamu punya</legend>
        <div className="flex flex-wrap gap-2">{EVIDENCE.map((e) => (
          <label key={e} className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs transition ${ev.includes(e) ? 'border-red-400 bg-red-500/15 text-white' : 'border-white/15 text-white/60'}`}><input type="checkbox" className="sr-only" checked={ev.includes(e)} onChange={() => setEv((p) => (p.includes(e) ? p.filter((x) => x !== e) : [...p, e]))} />{e}</label>
        ))}</div>
      </fieldset>
      <Label label="Hash file bukti (opsional, dari tool Hash Bukti)"><textarea className={`${inputClass} min-h-20`} value={f.hashes} onChange={set('hashes')} /></Label>
      <div className="overflow-hidden rounded-xl border border-white/10 bg-black/60"><div className="flex items-center justify-between border-b border-white/10 px-4 py-2"><span className="font-mono text-[10px] tracking-[0.2em] text-white/40">PRATINJAU</span><div className="flex gap-2"><CopyBtn text={text} /><button type="button" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/80 hover:border-white/40" onClick={() => download(new Blob([text], { type: 'text/plain' }), `laporan-${baseName(f.kind).slice(0, 20).replace(/\W+/g, '-')}.txt`)}><Download size={13} />.txt</button></div></div><pre className="max-h-96 overflow-auto whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed text-white/80">{text}</pre></div>
      <Note>Isian hanya ada di browser dan tidak disimpan. Salin hasilnya ke formulir IASC, CekRekening.id, atau bawa ke kantor polisi bersama bukti aslinya.</Note>
    </>
  );
}

/* ---------- 10. kanal resmi ---------- */
const CHANNELS: [string, string, string][] = [
  ['IASC OJK (Indonesia Anti-Scam Centre)', 'https://iasc.ojk.go.id', 'Lapor secepatnya bila sudah transfer. Rekening pelaku bisa diblokir sebelum dananya dipindah.'],
  ['CekRekening.id (Komdigi)', 'https://cekrekening.id', 'Periksa apakah rekening atau e-wallet pernah dilaporkan, dan laporkan rekening penipu.'],
  ['AduanNomor.id (Komdigi)', 'https://aduannomor.id', 'Periksa dan laporkan nomor seluler penipu.'],
  ['Lapor.go.id', 'https://lapor.go.id', 'Portal pengaduan pemerintah; kategori penipuan online diteruskan ke instansi terkait.'],
  ['SIPASTI OJK', 'https://sipasti.ojk.go.id', 'Laporkan pinjol atau investasi ilegal.'],
  ['Kontak OJK 157', 'tel:157', 'Telepon atau WhatsApp bantuan. Email: konsumen@ojk.go.id'],
];
export function Channels() {
  return (
    <>
      <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm leading-relaxed text-red-100">
        <p className="font-semibold">Baru saja tertipu? Lakukan sekarang:</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Hubungi call center banmu, minta rekening pelaku diblokir sementara.</li>
          <li>Laporkan ke IASC OJK secepatnya. Makin cepat, makin besar peluang dana tertahan.</li>
          <li>Jangan transfer lagi, termasuk "biaya pencairan" atau "biaya admin".</li>
          <li>Simpan semua bukti, jangan hapus chat. Catat hash-nya di tool Hash Bukti.</li>
          <li>Bila aplikasi APK sempat terpasang: matikan data seluler, hapus aplikasinya, ganti semua password dari perangkat lain, hubungi bank.</li>
        </ol>
      </div>
      <ul className="space-y-2">{CHANNELS.map(([n, u, d]) => (
        <li key={n}><a href={u} target={u.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 transition hover:border-white/40"><span><span className="block text-sm font-medium text-white">{n}</span><span className="block text-xs text-white/50">{d}</span></span><ExternalLink size={15} className="mt-1 shrink-0 text-white/40" /></a></li>
      ))}</ul>
      <Note>Laporan ke polisi tetap dilakukan di kantor polisi terdekat dengan membawa bukti asli. Pelacakan pelaku, termasuk membuka identitas pemilik rekening, nomor, atau IP, hanya bisa dilakukan aparat lewat jalur hukum.</Note>
    </>
  );
}
