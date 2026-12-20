import { NextResponse } from 'next/server';
import { hostOf, isIPv4, registrable, summarizeRdap } from '@/lib/tools/osint';
import { rateLimited } from '@/lib/tools/server-net';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'anon';
  if (rateLimited(`d:${ip}`)) return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, { status: 429 });
  const host = hostOf(new URL(req.url).searchParams.get('d') ?? '');
  if (!host || isIPv4(host) || !host.includes('.')) return NextResponse.json({ error: 'Masukkan nama domain yang valid.' }, { status: 400 });
  const domain = registrable(host);
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, { headers: { accept: 'application/rdap+json' }, redirect: 'follow', signal: AbortSignal.timeout(9000) });
    if (res.status === 404) return NextResponse.json({ error: 'Domain tidak terdaftar atau registry tidak menyediakan RDAP.', domain }, { status: 404 });
    if (!res.ok) return NextResponse.json({ error: `Registry membalas ${res.status}.`, domain }, { status: 502 });
    return NextResponse.json({ domain, rdap: summarizeRdap(await res.json()) });
  } catch {
    return NextResponse.json({ error: 'Registry tidak bisa dihubungi. Untuk domain .id coba pandi.id.', domain }, { status: 502 });
  }
}
