/** Fungsi murni untuk perhitungan alamat IP */
export function parseIPv4(text: string): number | null {
  const m = text.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const parts = m.slice(1);
  if (parts.some((p) => Number(p) > 255 || (p.length > 1 && p.startsWith('0')))) return null;
  return parts.reduce((acc, p) => acc * 256 + Number(p), 0);
}

export const toDotted = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
export const toBinary = (n: number) => [24, 16, 8, 0].map((s) => ((n >>> s) & 255).toString(2).padStart(8, '0')).join('.');

export function isIPv6(text: string): boolean {
  const t = text.trim();
  if (!t.includes(':') || !/^[0-9a-fA-F:.]+$/.test(t)) return false;
  try {
    new URL(`http://[${t}]`);
    return true;
  } catch {
    return false;
  }
}

export function ipv4Type(n: number): string {
  const inside = (base: string, bits: number) => n >>> (32 - bits) === parseIPv4(base)! >>> (32 - bits);
  if (inside('10.0.0.0', 8) || inside('172.16.0.0', 12) || inside('192.168.0.0', 16)) return 'Privat';
  if (inside('127.0.0.0', 8)) return 'Loopback';
  if (inside('169.254.0.0', 16)) return 'Link-local';
  if (inside('100.64.0.0', 10)) return 'CGNAT';
  if (inside('224.0.0.0', 4)) return 'Multicast';
  if (inside('0.0.0.0', 8) || inside('240.0.0.0', 4)) return 'Cadangan';
  if (inside('192.0.2.0', 24) || inside('198.51.100.0', 24) || inside('203.0.113.0', 24)) return 'Dokumentasi';
  return 'Publik';
}

export function subnet(input: string) {
  const [ip, prefixText, extra] = input.trim().split('/');
  const addr = parseIPv4(ip ?? '');
  if (addr === null || extra !== undefined || !/^\d{1,2}$/.test(prefixText ?? '')) return null;
  const prefix = Number(prefixText);
  if (prefix > 32) return null;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (addr & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const total = 2 ** (32 - prefix);
  const small = prefix >= 31;
  return {
    network: toDotted(network),
    broadcast: prefix >= 31 ? '-' : toDotted(broadcast),
    mask: toDotted(mask),
    wildcard: toDotted(~mask >>> 0),
    first: toDotted(small ? network : network + 1),
    last: toDotted(small ? broadcast : broadcast - 1),
    hosts: small ? total : total - 2,
  };
}
