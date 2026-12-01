import { isIP } from 'node:net';

/**
 * SSRF guards (pure, no I/O). Used by the website analysis fetcher before connecting anywhere.
 * Only public unicast addresses are allowed; everything private, loopback, link-local, CGNAT,
 * multicast, reserved or cloud-metadata is rejected.
 */

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const v = Number(p);
    if (v > 255) return null;
    n = n * 256 + v;
  }
  return n;
}

const V4_BLOCKS: [string, number][] = [
  ['0.0.0.0', 8], // "this" network
  ['10.0.0.0', 8], // private
  ['100.64.0.0', 10], // CGNAT
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local + cloud metadata (169.254.169.254)
  ['172.16.0.0', 12], // private
  ['192.0.0.0', 24], // IETF protocol assignments
  ['192.0.2.0', 24], // TEST-NET-1
  ['192.88.99.0', 24], // 6to4 relay
  ['192.168.0.0', 16], // private
  ['198.18.0.0', 15], // benchmarking
  ['198.51.100.0', 24], // TEST-NET-2
  ['203.0.113.0', 24], // TEST-NET-3
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved + broadcast
];

function inV4Block(n: number, base: string, bits: number) {
  const b = ipv4ToInt(base)!;
  const size = 2 ** (32 - bits);
  return n >= b && n < b + size;
}

export function isPrivateIPv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  if (n === null) return true; // unparsable → unsafe
  return V4_BLOCKS.some(([base, bits]) => inV4Block(n, base, bits));
}

/** Expands an IPv6 address into 8 16-bit groups. Returns null if invalid. */
function expandIPv6(ip: string): number[] | null {
  let addr = ip.toLowerCase();
  const zone = addr.indexOf('%');
  if (zone >= 0) addr = addr.slice(0, zone);
  // Embedded IPv4 (e.g. ::ffff:1.2.3.4)
  const lastColon = addr.lastIndexOf(':');
  const tail = addr.slice(lastColon + 1);
  if (tail.includes('.')) {
    const n = ipv4ToInt(tail);
    if (n === null) return null;
    addr = `${addr.slice(0, lastColon + 1)}${((n >>> 16) & 0xffff).toString(16)}:${(n & 0xffff).toString(16)}`;
  }
  const halves = addr.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 1 && missing !== 0) return null;
  if (missing < 0) return null;
  const groups = [...head, ...Array(halves.length === 2 ? missing : 0).fill('0'), ...rest];
  if (groups.length !== 8) return null;
  const out: number[] = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    out.push(parseInt(g, 16));
  }
  return out;
}

export function isPrivateIPv6(ip: string): boolean {
  const g = expandIPv6(ip);
  if (!g) return true;
  const [a, b, c, d, e, f, g6, h] = g as [number, number, number, number, number, number, number, number];
  const allZeroPrefix = a === 0 && b === 0 && c === 0 && d === 0 && e === 0;
  if (allZeroPrefix && f === 0 && g6 === 0 && (h === 0 || h === 1)) return true; // :: and ::1
  // IPv4-mapped (::ffff:x.x.x.x) and IPv4-compatible (::x.x.x.x) → check the IPv4 part
  if (allZeroPrefix && (f === 0xffff || f === 0)) {
    return isPrivateIPv4(`${g6 >> 8}.${g6 & 0xff}.${h >> 8}.${h & 0xff}`);
  }
  if (a === 0x64 && b === 0xff9b) return isPrivateIPv4(`${g6 >> 8}.${g6 & 0xff}.${h >> 8}.${h & 0xff}`); // NAT64
  if ((a & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((a & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((a & 0xffc0) === 0xfec0) return true; // fec0::/10 site-local (deprecated)
  if ((a & 0xff00) === 0xff00) return true; // multicast
  if (a === 0x2001 && b === 0x0db8) return true; // documentation
  if (a === 0x2002) return true; // 6to4 (may embed private v4)
  if (a === 0x2001 && b === 0) return true; // Teredo
  if (a === 0x0100 && b === 0 && c === 0 && d === 0) return true; // discard prefix
  if (a === 0xfd00 && b === 0x0ec2) return true; // AWS metadata IPv6 (fd00:ec2::254), covered by fc00::/7 too
  return false;
}

/** True when the address must NOT be contacted. Non-IP strings are treated as unsafe. */
export function isBlockedAddress(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) return isPrivateIPv4(ip);
  if (v === 6) return isPrivateIPv6(ip);
  return true;
}

const BLOCKED_HOSTNAMES = [/^localhost$/i, /\.localhost$/i, /\.local$/i, /\.internal$/i, /^metadata(\.google\.internal)?$/i, /\.home\.arpa$/i];

export type UrlCheck = { ok: true; url: URL } | { ok: false; reason: 'invalid_url' | 'protocol' | 'credentials' | 'port' | 'hostname' | 'ip' };

/** Validates a user-supplied URL before any DNS lookup. Adds https:// when the scheme is missing. */
export function checkPublicUrl(raw: string): UrlCheck {
  const input = raw.trim();
  if (!input || input.length > 2048) return { ok: false, reason: 'invalid_url' };
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(input) ? input : `https://${input}`);
  } catch {
    return { ok: false, reason: 'invalid_url' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { ok: false, reason: 'protocol' };
  if (url.username || url.password) return { ok: false, reason: 'credentials' };
  if (url.port && !['80', '443'].includes(url.port)) return { ok: false, reason: 'port' };
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (!host || BLOCKED_HOSTNAMES.some((r) => r.test(host))) return { ok: false, reason: 'hostname' };
  if (isIP(host)) {
    if (isBlockedAddress(host)) return { ok: false, reason: 'ip' };
  } else if (!host.includes('.')) {
    return { ok: false, reason: 'hostname' };
  }
  url.hash = '';
  return { ok: true, url };
}
