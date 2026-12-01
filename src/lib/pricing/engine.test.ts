import { describe, expect, it } from 'vitest';
import { computeQuote } from './engine';
import { defaultCatalog } from '@/lib/catalog/default-catalog';
import { catalogSchema } from '@/lib/catalog/types';

const q = (items: { productId: string; units?: Record<string, number> }[], discountCode?: string) =>
  computeQuote({ items, discountCode }, defaultCatalog, new Date('2026-12-01'));

describe('catalog', () => {
  it('default catalog is valid', () => {
    expect(() => catalogSchema.parse(defaultCatalog)).not.toThrow();
  });
  it('has the approved list prices', () => {
    const p = Object.fromEntries(defaultCatalog.products.map((x) => [x.id, x.monthlyPriceCents]));
    expect(p).toMatchObject({
      'web-essential': 3900, 'web-premium': 7900, 'web-signature': 14900, 'business-360': 24900,
      crm: 9900, software: 14900, automation: 2900, 'ai-web-agent': 3900, 'ai-whatsapp-agent': 5900,
    });
  });
});

describe('computeQuote', () => {
  it('prices a single web plan with VAT on top', () => {
    const r = q([{ productId: 'web-essential' }]);
    expect(r.subtotalCents).toBe(3900);
    expect(r.vatCents).toBe(819);
    expect(r.totalCents).toBe(4719);
    expect(r.minTermMonths).toBe(24);
    expect(r.issues).toEqual([]);
  });

  it('charges extra units above the included amount', () => {
    const r = q([{ productId: 'crm', units: { users: 5 } }]);
    expect(r.subtotalCents).toBe(9900 + 2 * 1900);
  });

  it('never charges below the included amount', () => {
    const r = q([{ productId: 'crm', units: { users: 0 } }]);
    expect(r.subtotalCents).toBe(9900);
  });

  it('flags quantities above the maximum as custom quote', () => {
    const r = q([{ productId: 'crm', units: { users: 80 } }]);
    expect(r.requiresCustomQuote).toBe(true);
    expect(r.issues).toContainEqual({ type: 'above_max', productId: 'crm', unit: 'users', max: 25 });
  });

  it('rejects two web plans together', () => {
    const r = q([{ productId: 'web-essential' }, { productId: 'web-premium' }]);
    expect(r.issues.some((i) => i.type === 'conflict')).toBe(true);
  });

  it('requires a web plan for web add-ons', () => {
    const r = q([{ productId: 'addon-language' }]);
    expect(r.issues.some((i) => i.type === 'missing_requirement')).toBe(true);
    expect(q([{ productId: 'web-premium' }, { productId: 'addon-language' }]).issues).toEqual([]);
  });

  it('ignores unknown products instead of pricing them', () => {
    const r = q([{ productId: 'free-money' }]);
    expect(r.subtotalCents).toBe(0);
    expect(r.issues[0]).toEqual({ type: 'unknown_product', productId: 'free-money' });
  });

  it('ignores duplicates', () => {
    expect(q([{ productId: 'crm' }, { productId: 'crm' }]).subtotalCents).toBe(9900);
  });

  it('does not accept discount codes that are not defined by an admin', () => {
    const r = q([{ productId: 'web-premium' }], 'GRATIS100');
    expect(r.discount).toBeNull();
    expect(r.netCents).toBe(7900);
  });

  it('applies an active admin discount only to its products', () => {
    const catalog = {
      ...defaultCatalog,
      discounts: [{ id: 'launch', label: { ca: 'Llançament', es: 'Lanzamiento' }, percent: 10, appliesTo: ['crm'], code: 'LAUNCH', active: true, validUntil: null }],
    };
    const r = computeQuote({ items: [{ productId: 'crm' }, { productId: 'web-premium' }], discountCode: 'launch' }, catalog);
    expect(r.discount?.cents).toBe(990);
    expect(r.netCents).toBe(9900 + 7900 - 990);
  });

  it('suggests Business 360 when it is cheaper than the parts', () => {
    const r = q([{ productId: 'web-signature' }, { productId: 'crm' }, { productId: 'automation' }, { productId: 'ai-web-agent' }]);
    expect(r.suggestions[0]?.productId).toBe('business-360');
    expect(r.suggestions[0]?.savingCents).toBe(14900 + 9900 + 2900 + 3900 - 24900);
  });

  it('does not suggest Business 360 when quantities exceed what it includes', () => {
    const r = q([{ productId: 'web-premium' }, { productId: 'crm' }, { productId: 'automation', units: { workflows: 3 } }, { productId: 'ai-web-agent' }]);
    expect(r.suggestions).toEqual([]);
    const ok = q([{ productId: 'web-premium' }, { productId: 'crm', units: { users: 3 } }, { productId: 'automation', units: { workflows: 2 } }, { productId: 'ai-web-agent' }]);
    expect(ok.suggestions[0]?.productId).toBe('business-360');
  });

  it('marks from-prices as indicative', () => {
    expect(q([{ productId: 'software' }]).indicative).toBe(true);
    expect(q([{ productId: 'web-premium' }]).indicative).toBe(false);
  });
});
