import type { QuoteInput } from '@/lib/pricing/engine';
import type { Solution } from '@/content/solutions';

type Items = QuoteInput['items'];

/** Web plans are mutually exclusive; this order is used to keep the most capable one when merging. */
export const WEB_PLAN_IDS = ['web-essential', 'web-premium', 'web-signature', 'business-360'] as const;
const webRank = (id: string) => (WEB_PLAN_IDS as readonly string[]).indexOf(id);
export const isWebPlan = (id: string) => webRank(id) >= 0;

/**
 * Merges catalog items into an existing selection without ever creating an invalid combination:
 * - only one web plan survives (the higher tier of the two), so add-ons that need a better plan stay valid;
 * - an item already selected keeps the larger quantity of each unit.
 * Amounts are not computed here: the result goes through the pricing engine (browser preview + /api/quote).
 */
export function mergeItems(current: Items, add: Items): Items {
  let out: Items = current.map((i) => (i.units ? { productId: i.productId, units: { ...i.units } } : { productId: i.productId }));
  for (const item of add) {
    if (isWebPlan(item.productId)) {
      const existing = out.find((i) => isWebPlan(i.productId));
      if (existing && webRank(existing.productId) >= webRank(item.productId)) continue;
      out = [...out.filter((i) => !isWebPlan(i.productId)), { productId: item.productId }];
      continue;
    }
    const existing = out.find((i) => i.productId === item.productId);
    if (!existing) {
      out.push({ productId: item.productId, ...(item.units ? { units: { ...item.units } } : {}) });
      continue;
    }
    if (item.units) {
      const units = { ...existing.units };
      for (const [k, v] of Object.entries(item.units)) units[k] = Math.max(units[k] ?? 0, v);
      existing.units = units;
    }
  }
  return out;
}

/** Adds a solution's products to the selection. */
export function addSolution(current: Items, solution: Pick<Solution, 'preselect'>): Items {
  return mergeItems(current, solution.preselect);
}

/**
 * Removes the products a solution added, except web plans (they are the base of other choices) and
 * products another still-selected solution needs.
 */
export function removeSolution(current: Items, solution: Pick<Solution, 'preselect'>, stillSelected: Pick<Solution, 'preselect'>[]): Items {
  const needed = new Set(stillSelected.flatMap((s) => s.preselect.map((p) => p.productId)));
  const drop = new Set(solution.preselect.map((p) => p.productId).filter((id) => !isWebPlan(id) && !needed.has(id)));
  return current.filter((i) => !drop.has(i.productId));
}
