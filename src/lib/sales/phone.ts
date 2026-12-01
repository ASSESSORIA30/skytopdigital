/** Normalises a Spanish/international phone number to digits with country code (E.164 without "+"), or null. */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/[^\d+]/g, '');
  if (d.startsWith('00')) d = `+${d.slice(2)}`;
  if (!d.startsWith('+')) d = /^[6789]\d{8}$/.test(d) ? `+34${d}` : `+${d}`;
  const digits = d.slice(1);
  return /^\d{8,15}$/.test(digits) ? digits : null;
}
