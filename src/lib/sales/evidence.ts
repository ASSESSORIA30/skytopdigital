import { createHash } from 'node:crypto';

/** Deterministic JSON (sorted keys) so the same quote always hashes the same. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value ?? null);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
    .join(',')}}`;
}

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

/** Hash of the quote snapshot the client accepted. */
export const hashQuote = (quote: unknown) => sha256(stableStringify(quote));

/** Salted IP hash. The raw IP is never stored. */
export function hashIp(ip: string | null | undefined, salt: string): string | null {
  if (!ip) return null;
  return sha256(`${salt}:${ip.trim().toLowerCase()}`);
}

/** First public-facing client IP from proxy headers (Vercel sets x-forwarded-for / x-real-ip). */
export function clientIp(headers: Headers): string | null {
  const fwd = headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]!.trim() || null;
  return headers.get('x-real-ip');
}

export interface AcceptanceEvidence {
  version: 1;
  acceptedAt: string;
  name: string;
  taxId: string;
  conditionsAccepted: true;
  conditionsText: string;
  proposalNumber: string;
  catalogVersion: string;
  quoteHash: string;
  ipHash: string | null;
  userAgent: string | null;
  locale: 'ca' | 'es';
}

export function buildAcceptanceEvidence(input: {
  now: Date;
  name: string;
  taxId: string;
  conditionsText: string;
  proposalNumber: string;
  catalogVersion: string;
  quote: unknown;
  ip: string | null;
  userAgent: string | null;
  salt: string;
  locale: 'ca' | 'es';
}): AcceptanceEvidence {
  return {
    version: 1,
    acceptedAt: input.now.toISOString(),
    name: input.name.trim(),
    taxId: normalizeTaxId(input.taxId),
    conditionsAccepted: true,
    conditionsText: input.conditionsText,
    proposalNumber: input.proposalNumber,
    catalogVersion: input.catalogVersion,
    quoteHash: hashQuote(input.quote),
    ipHash: hashIp(input.ip, input.salt),
    userAgent: input.userAgent ? input.userAgent.slice(0, 300) : null,
    locale: input.locale,
  };
}

export const normalizeTaxId = (v: string) => v.replace(/[\s.-]/g, '').toUpperCase();

/** Loose format check for Spanish NIF / NIE / CIF and EU VAT numbers. Not a legal validation. */
export function looksLikeTaxId(v: string): boolean {
  const t = normalizeTaxId(v);
  if (/^([0-9]{8}[A-Z]|[XYZ][0-9]{7}[A-Z]|[ABCDEFGHJNPQRSUVW][0-9]{7}[0-9A-J])$/.test(t)) return true;
  // EU VAT number: country prefix + 2-12 alphanumerics with at least 2 digits.
  return /^(AT|BE|BG|CY|CZ|DE|DK|EE|EL|ES|FI|FR|HR|HU|IE|IT|LT|LU|LV|MT|NL|PL|PT|RO|SE|SI|SK|XI)[0-9A-Z]{2,12}$/.test(t) && (t.slice(2).match(/\d/g)?.length ?? 0) >= 2;
}
