import { NextResponse } from 'next/server';
import { hostOf, isIPv4, registrable, summarizeRdap } from '@/lib/tools/osint';
import { rateLimited, traceRedirects } from '@/lib/tools/server-net';

export const dynamic = 'force-dynamic';

async function rdap(domain: string) {
  const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, { headers: { accept: 'application/rdap+json' }, redirect: 'follow', signal: AbortSignal.timeout(9000) });
  if (res.status === 404) throw new Error('Domain tidak terdaftar atau registry tidak menyediakan RDAP.');
  if (!res.ok) throw new Error(`Registry membalas ${res.status}.`);
  return summarizeRdap(await res.json());
}

/** Riwayat sertifikat dari Certificate Transparency (crt.sh). Dibatasi ukurannya. */
async function certs(domain: string) {
  const res = await fetch(`https://crt.sh/?q=${encodeURIComponent(`%.${domain}`)}&output=json`, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`crt.sh membalas ${res.status}.`);
  const text = await res.text();
  if (text.length > 4_000_000) throw new Error('Terlalu banyak sertifikat untuk ditampilkan.');
  const rows = JSON.parse(text) as { issuer_name: string; name_value: string; not_before: string; not_after: string }[];
  const subs = new Set<string>();
  const issuers = new Set<string>();
  let first = '';
  for (const r of rows) {
    r.name_value.split('\n').forEach((n) => { const v = n.trim().toLowerCase().replace(/^\*\./, ''); if (v.endsWith(domain)) subs.add(v); });
    const cn = /O=([^,]+)/.exec(r.issuer_name)?.[1] ?? r.issuer_name;
    issuers.add(cn.replace(/"/g, ''));
    if (!first || r.not_before < first) first = r.not_before;
  }
  return { count: rows.length, first, subdomains: Array.from(subs).sort().slice(0, 60), subdomainTotal: subs.size, issuers: Array.from(issuers).slice(0, 5) };
}

async function web(host: string) {
  try {
    const t = await traceRedirects(`https://${host}/`);
    return { https: true, ...t };
  } catch {
    try { return { https: false, ...(await traceRedirects(`http://${host}/`)) }; } catch { return null; }
  }
}

export async function GET(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'anon';
  if (rateLimited(`d:${ip}`, 10)) return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, { status: 429 });
  const host = hostOf(new URL(req.url).searchParams.get('d') ?? '');
  if (!host || isIPv4(host) || !host.includes('.')) return NextResponse.json({ error: 'Masukkan nama domain yang valid.' }, { status: 400 });
  const domain = registrable(host);
  const [r, c, w] = await Promise.allSettled([rdap(domain), certs(domain), web(host)]);
  return NextResponse.json({
    domain, host,
    rdap: r.status === 'fulfilled' ? r.value : null, rdapErr: r.status === 'rejected' ? (r.reason as Error).message : '',
    certs: c.status === 'fulfilled' ? c.value : null, certsErr: c.status === 'rejected' ? 'Riwayat sertifikat tidak tersedia saat ini.' : '',
    web: w.status === 'fulfilled' ? w.value : null,
  });
}
