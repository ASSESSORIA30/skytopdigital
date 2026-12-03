import type { Locale } from '@/i18n/routing';
import type { Product } from './types';

/** The three public web plans, in order. */
export const PUBLIC_PLANS = ['web-essential', 'web-premium', 'web-signature'] as const;
export type PublicPlanId = (typeof PUBLIC_PLANS)[number];

export const publicPlans = (products: Product[]) =>
  PUBLIC_PLANS.map((id) => products.find((p) => p.id === id && p.active)).filter((p): p is Product => Boolean(p));

/**
 * Comparison rows. Every value shown is a line of the plan's own `includes` in the catalog, never
 * a rewritten or inferred feature: each row only says which catalog lines belong to it. Lines that
 * match no row are listed as "also includes" for that plan, so nothing in the catalog is lost.
 */
export const ROWS = [
  { key: 'pages', match: /p[àá]gin/i },
  { key: 'languages', match: /idiom/i },
  { key: 'design', match: /disseny|diseño|direcci[óo]|animaci/i },
  { key: 'seo', match: /\bSEO\b/ },
  { key: 'changes', match: /h\/mes/i },
  { key: 'reports', match: /informe/i },
  { key: 'revisions', match: /ronde|ronda/i },
] as const;
export type RowKey = (typeof ROWS)[number]['key'];

/** Rows that help decide at a glance (home). */
export const KEY_ROWS: RowKey[] = ['pages', 'languages', 'changes'];

export interface PlanComparison {
  product: Product;
  /** Catalog lines per row (empty when the plan has none). */
  rows: Record<RowKey, string[]>;
  /** Catalog lines that belong to no row. */
  extras: string[];
}

export function comparePlan(product: Product, locale: Locale): PlanComparison {
  const rows = Object.fromEntries(ROWS.map((r) => [r.key, [] as string[]])) as Record<RowKey, string[]>;
  const extras: string[] = [];
  for (const line of product.includes[locale]) {
    const row = ROWS.find((r) => r.match.test(line));
    if (row) rows[row.key].push(line);
    else extras.push(line);
  }
  return { product, rows, extras };
}
