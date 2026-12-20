import { lookup } from 'node:dns/promises';
import { isIPv4, isPrivateIPv4 } from './osint';

export class GuardError extends Error {}

/** Tolak alamat internal agar server tidak bisa dipakai memindai jaringan sendiri (SSRF). */
export function blockedAddress(addr: string) {
  if (isIPv4(addr)) return isPrivateIPv4(addr);
  const v = addr.toLowerCase();
  if (v.startsWith('::ffff:')) return blockedAddress(v.slice(7));
  return v === '::1' || v === '::' || v.startsWith('fe80') || v.startsWith('fc') || v.startsWith('fd');
}

export type Resolver = (host: string) => Promise<string[]>;
const realResolve: Resolver = async (h) => (await lookup(h, { all: true })).map((a) => a.address);

export async function assertPublicUrl(raw: string, resolve: Resolver = realResolve): Promise<URL> {
  let u: URL;
  try { u = new URL(raw); } catch { throw new GuardError('Tautan tidak valid.'); }
  if (!['http:', 'https:'].includes(u.protocol)) throw new GuardError('Hanya http dan https.');
  if (u.port && !['80', '443'].includes(u.port)) throw new GuardError('Port tidak diizinkan.');
  if (u.username || u.password) throw new GuardError('Tautan berisi kredensial.');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const addrs = isIPv4(host) || host.includes(':') ? [host] : await resolve(host).catch(() => { throw new GuardError('Domain tidak ditemukan.'); });
  if (!addrs.length || addrs.some(blockedAddress)) throw new GuardError('Alamat tujuan tidak diizinkan.');
  return u;
}

const SHOW = ['server', 'content-type', 'x-powered-by', 'via', 'cf-ray', 'strict-transport-security', 'content-security-policy', 'x-frame-options', 'x-content-type-options', 'set-cookie', 'x-vercel-id', 'x-served-by'];
export function pickHeaders(h: Headers) {
  const out: Record<string, string> = {};
  for (const k of SHOW) { const v = h.get(k); if (v) out[k] = k === 'set-cookie' ? '(ada cookie)' : v.slice(0, 160); }
  return out;
}

export interface Hop { url: string; status: number; location?: string }

export async function traceRedirects(start: string, opts: { resolve?: Resolver; fetchFn?: typeof fetch; max?: number } = {}) {
  const { resolve = realResolve, fetchFn = fetch, max = 10 } = opts;
  const hops: Hop[] = [];
  let current = start;
  for (let i = 0; i < max; i++) {
    const u = await assertPublicUrl(current, resolve);
    const res = await fetchFn(u.href, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(7000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; RikoToolsBot/1.0)' } });
    res.body?.cancel().catch(() => {});
    const loc = res.headers.get('location');
    hops.push({ url: u.href, status: res.status, location: loc ?? undefined });
    if (res.status >= 300 && res.status < 400 && loc) { current = new URL(loc, u).href; continue; }
    return { hops, final: u.href, truncated: false, headers: pickHeaders(res.headers) };
  }
  return { hops, final: hops[hops.length - 1]?.url ?? start, truncated: true, headers: {} as Record<string, string> };
}

/* pembatas laju sederhana per IP (memori proses) */
const bucket = new Map<string, number[]>();
export function rateLimited(key: string, limit = 20, windowMs = 60000) {
  const now = Date.now();
  const hits = (bucket.get(key) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  bucket.set(key, hits);
  if (bucket.size > 5000) bucket.clear();
  return hits.length > limit;
}
