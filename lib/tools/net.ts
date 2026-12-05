/** Fungsi murni untuk perhitungan alamat IP */
export function parseIPv4(text: string): number | null {
  const m = text.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const parts = m.slice(1);
  if (parts.some((p) => Number(p) > 255 || (p.length > 1 && p.startsWith('0')))) return null;
  return parts.reduce((acc, p) => acc * 256 + Number(p), 0);
}

export const toDotted = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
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
