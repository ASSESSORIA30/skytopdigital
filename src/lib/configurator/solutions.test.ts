import { describe, expect, it } from 'vitest';
import { addSolution, mergeItems, removeSolution } from './solutions';
import { solutions, solutionById } from '@/content/solutions';
import { computeQuote } from '@/lib/pricing/engine';
import { defaultCatalog } from '@/lib/catalog/default-catalog';

const ids = (items: { productId: string }[]) => items.map((i) => i.productId);

describe('solutions → configurator items', () => {
  it('every solution maps to active catalog products the engine accepts on its own', () => {
    for (const s of solutions) {
      const q = computeQuote({ items: addSolution([], s) }, defaultCatalog);
      expect(q.issues, s.id).toEqual([]);
      expect(q.lines.length, s.id).toBe(s.preselect.length);
    }
  });

  it('keeps a single web plan, upgrading when the solution needs a higher tier', () => {
    const out = addSolution([{ productId: 'web-essential' }, { productId: 'crm' }], solutionById('online-store')!);
    expect(ids(out)).toEqual(['crm', 'web-premium', 'addon-shop']);
    expect(computeQuote({ items: out }, defaultCatalog).issues).toEqual([]);
  });

  it('never downgrades an existing web plan', () => {
    const out = addSolution([{ productId: 'web-signature' }], solutionById('bookings')!);
    expect(ids(out)).toEqual(['web-signature', 'addon-booking']);
  });

  it('keeps the larger unit quantity when a product is already selected', () => {
    expect(mergeItems([{ productId: 'automation', units: { workflows: 4 } }], [{ productId: 'automation', units: { workflows: 2 } }])).toEqual([
      { productId: 'automation', units: { workflows: 4 } },
    ]);
    expect(mergeItems([{ productId: 'automation' }], [{ productId: 'automation', units: { workflows: 2 } }])).toEqual([
      { productId: 'automation', units: { workflows: 2 } },
    ]);
  });

  it('is idempotent (reloading /configurador?s= does not duplicate items)', () => {
    const s = solutionById('seo-growth')!;
    const once = addSolution([], s);
    expect(addSolution(once, s)).toEqual(once);
  });

  it('removing a solution keeps the web plan and products other solutions still need', () => {
    const dashboards = solutionById('dashboards')!;
    const portals = solutionById('client-portals')!;
    const store = solutionById('online-store')!;
    let items = addSolution(addSolution(addSolution([], dashboards), portals), store);
    items = removeSolution(items, dashboards, [portals, store]);
    expect(ids(items)).toContain('software');
    items = removeSolution(items, store, [portals]);
    expect(ids(items)).toEqual(['software', 'web-premium']);
  });

  it('every solution and every combination of all solutions stays valid for the engine', () => {
    const all = solutions.reduce((acc, s) => addSolution(acc, s), [] as { productId: string }[]);
    const q = computeQuote({ items: all }, defaultCatalog);
    expect(q.issues).toEqual([]);
    expect(ids(all).filter((id) => id.startsWith('web-') || id === 'business-360')).toHaveLength(1);
  });
});
