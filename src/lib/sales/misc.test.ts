import { describe, expect, it } from 'vitest';
import { auditHtml } from './html-audit';
import { normalizePhone } from './phone';
import { ruleBasedQualification, sanitizeProductIds } from './qualification-rules';
import { SlidingWindowLimiter } from './rate-limit';

describe('auditHtml', () => {
  const meta = { url: 'https://exemple.test/', finalUrl: 'https://exemple.test/', status: 200, bytes: 1000, truncated: false };
  it('extracts signals', () => {
    const a = auditHtml(
      `<html lang="ca"><head><title>Fusteria Exemple · Mobles a mida</title><meta name="description" content="Desc &amp; més"><meta name="viewport" content="width=device-width"><link rel="alternate" hreflang="es" href="/es"><script type="application/ld+json">{}</script></head><body><h1>Hola</h1><img src="a" alt="x"><img src="b"></body></html>`,
      meta,
    );
    expect(a).toMatchObject({ title: 'Fusteria Exemple · Mobles a mida', metaDescription: 'Desc & més', lang: 'ca', hreflang: ['es'], viewport: true, h1Count: 1, images: 2, imagesWithAlt: 1, altCoverage: 50, schemaOrg: true, https: true });
    expect(a.findings.find((f) => f.key === 'alt')?.severity).toBe('improve');
  });
  it('flags missing basics', () => {
    const a = auditHtml('<html><body></body></html>', { ...meta, finalUrl: 'http://exemple.test/' });
    const keys = a.findings.filter((f) => f.severity !== 'good').map((f) => f.key);
    expect(keys).toEqual(expect.arrayContaining(['https', 'title', 'meta_description', 'lang', 'viewport', 'h1', 'schema']));
  });
});

describe('qualification rules', () => {
  it('only recommends catalog ids', () => expect(sanitizeProductIds(['crm', 'made-up', 'crm', 'web-premium'], ['crm', 'web-premium'])).toEqual(['crm', 'web-premium']));
  it('scores within 0-100 and flags custom quotes for a human', () => {
    const q = ruleBasedQualification(
      { locale: 'es', company: 'X SL', website: 'x.test', phone: '600000000', needs: { urgency: 'asap' }, budgetMonthlyCents: 5000, quoteNetCents: 20000, quoteItems: ['crm', 'nope'], requiresCustomQuote: true, hasBooking: false },
      ['crm'],
    );
    expect(q.score).toBeGreaterThanOrEqual(0);
    expect(q.score).toBeLessThanOrEqual(100);
    expect(q.recommendedProducts).toEqual(['crm']);
    expect(q.budgetAlignment).toBe('below');
    expect(q.needsHuman).toBe(true);
    expect(q.summary).toMatch(/reglas fijas/);
  });
});

describe('normalizePhone', () => {
  it.each([
    ['612 34 56 78', '34612345678'],
    ['+34 612-345-678', '34612345678'],
    ['0034612345678', '34612345678'],
    ['abc', null],
  ])('%s → %s', (raw, out) => expect(normalizePhone(raw)).toBe(out));
});

describe('SlidingWindowLimiter', () => {
  it('limits within the window and recovers after it', () => {
    const l = new SlidingWindowLimiter(2, 1000);
    expect(l.hit('k', 0).allowed).toBe(true);
    expect(l.hit('k', 10).allowed).toBe(true);
    expect(l.hit('k', 20)).toMatchObject({ allowed: false });
    expect(l.hit('other', 20).allowed).toBe(true);
    expect(l.hit('k', 1001).allowed).toBe(true);
  });
});
