import { describe, expect, it } from 'vitest';
import { buildAcceptanceEvidence, clientIp, hashIp, hashQuote, looksLikeTaxId, stableStringify } from './evidence';

describe('stableStringify / hashQuote', () => {
  it('is independent of key order', () => {
    expect(stableStringify({ b: 1, a: { d: [1, 2], c: null } })).toBe(stableStringify({ a: { c: null, d: [1, 2] }, b: 1 }));
    expect(hashQuote({ x: 1, y: 2 })).toBe(hashQuote({ y: 2, x: 1 }));
  });
  it('changes when an amount changes', () => expect(hashQuote({ netCents: 100 })).not.toBe(hashQuote({ netCents: 101 })));
});

describe('hashIp', () => {
  it('never returns the raw IP and depends on the salt', () => {
    const h = hashIp('203.0.113.7', 'salt-a')!;
    expect(h).toMatch(/^[a-f0-9]{64}$/);
    expect(h).not.toContain('203.0.113.7');
    expect(hashIp('203.0.113.7', 'salt-b')).not.toBe(h);
    expect(hashIp(null, 's')).toBeNull();
  });
});

describe('clientIp', () => {
  it('takes the first forwarded address', () => expect(clientIp(new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }))).toBe('203.0.113.7'));
  it('falls back to x-real-ip', () => expect(clientIp(new Headers({ 'x-real-ip': '198.51.100.1' }))).toBe('198.51.100.1'));
});

describe('buildAcceptanceEvidence', () => {
  it('captures every required field without the raw IP', () => {
    const e = buildAcceptanceEvidence({
      now: new Date('2026-12-01T10:00:00Z'),
      name: '  Marta Exemple ',
      taxId: 'b-1234567.8',
      conditionsText: 'Accepto',
      proposalNumber: 'STD-2026-0001',
      catalogVersion: '2026-12-01',
      quote: { netCents: 100 },
      ip: '203.0.113.7',
      userAgent: 'x'.repeat(500),
      salt: 's',
      locale: 'ca',
    });
    expect(e).toMatchObject({ acceptedAt: '2026-12-01T10:00:00.000Z', name: 'Marta Exemple', taxId: 'B12345678', conditionsAccepted: true, quoteHash: hashQuote({ netCents: 100 }) });
    expect(e.userAgent).toHaveLength(300);
    expect(JSON.stringify(e)).not.toContain('203.0.113.7');
  });
});

describe('looksLikeTaxId', () => {
  it.each(['12345678Z', 'X1234567L', 'B12345678', 'b-1234567-8', 'ESB12345678'])('accepts %s', (v) => expect(looksLikeTaxId(v)).toBe(true));
  it.each(['123', 'hello world', '1234567890123456789'])('rejects %s', (v) => expect(looksLikeTaxId(v)).toBe(false));
});
