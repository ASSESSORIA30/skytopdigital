import { describe, expect, it } from 'vitest';
import { defaultCatalog } from './default-catalog';
import { comparePlan, KEY_ROWS, publicPlans, ROWS } from './compare';

const plans = publicPlans(defaultCatalog.products);

describe('plan comparison', () => {
  it('shows the three public plans in order', () => {
    expect(plans.map((p) => p.id)).toEqual(['web-essential', 'web-premium', 'web-signature']);
  });

  for (const locale of ['ca', 'es'] as const) {
    it(`keeps every catalog line exactly once, unchanged (${locale})`, () => {
      for (const p of plans) {
        const c = comparePlan(p, locale);
        const shown = [...ROWS.flatMap((r) => c.rows[r.key]), ...c.extras];
        expect(shown.sort()).toEqual([...p.includes[locale]].sort());
      }
    });

    it(`every plan has a value in the key rows (${locale})`, () => {
      for (const p of plans) {
        const c = comparePlan(p, locale);
        for (const k of KEY_ROWS) expect(c.rows[k].length, `${p.id} ${k}`).toBeGreaterThan(0);
      }
    });
  }

  it('ca and es put the same number of lines in each row', () => {
    for (const p of plans) {
      const ca = comparePlan(p, 'ca');
      const es = comparePlan(p, 'es');
      for (const r of ROWS) expect(ca.rows[r.key].length, `${p.id} ${r.key}`).toBe(es.rows[r.key].length);
    }
  });
});
