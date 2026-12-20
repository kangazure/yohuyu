import { NextResponse } from 'next/server';
import { GuardError, rateLimited, traceRedirects } from '@/lib/tools/server-net';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'anon';
  if (rateLimited(`r:${ip}`, 15)) return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, { status: 429 });
  let url = (new URL(req.url).searchParams.get('u') ?? '').trim();
  if (!url) return NextResponse.json({ error: 'Masukkan tautan.' }, { status: 400 });
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) url = `https://${url}`;
  try {
    return NextResponse.json(await traceRedirects(url));
  } catch (e) {
    if (e instanceof GuardError) return NextResponse.json({ error: e.message }, { status: 400 });
    return NextResponse.json({ error: 'Situs tidak merespons atau menolak koneksi.' }, { status: 502 });
  }
}
