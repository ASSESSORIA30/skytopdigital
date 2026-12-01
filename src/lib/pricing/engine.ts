import { z } from 'zod';
import type { Catalog, Product } from '@/lib/catalog/types';

/**
 * Pricing engine. Pure and deterministic: the same input + catalog always yields the same quote.
 * This is the ONLY place where amounts are computed. The browser preview and the AI advisor call it,
 * and every API route re-runs it on the server before storing or sending anything.
 */

export const quoteItemInput = z.object({
  productId: z.string().max(64),
  /** Quantity per unit key, e.g. { users: 5 }. Missing keys default to the included amount. */
  units: z.record(z.string().max(40), z.number().int().min(0).max(1000)).optional(),
});
export const quoteInput = z.object({
  items: z.array(quoteItemInput).max(20),
  discountCode: z.string().max(40).optional(),
});
export type QuoteInput = z.infer<typeof quoteInput>;

export interface QuoteLine {
  productId: string;
  name: Product['name'];
  category: Product['category'];
  baseCents: number;
  extras: { key: string; label: Product['name']; quantity: number; unitPriceCents: number; totalCents: number }[];
  monthlyCents: number;
  priceIsFrom: boolean;
  minTermMonths: number;
  requiresCustomQuote: boolean;
}

export type QuoteIssue =
  | { type: 'unknown_product'; productId: string }
  | { type: 'inactive_product'; productId: string }
  | { type: 'duplicate'; productId: string }
  | { type: 'conflict'; productId: string; with: string }
  | { type: 'missing_requirement'; productId: string; requires: string }
  | { type: 'above_max'; productId: string; unit: string; max: number }
  | { type: 'invalid_discount'; code: string };

export interface QuoteSuggestion {
  type: 'bundle';
  productId: string;
  replaces: string[];
  savingCents: number;
}

export interface Quote {
  catalogVersion: string;
  currency: 'EUR';
  lines: QuoteLine[];
  subtotalCents: number;
  discount: { ruleId: string; percent: number; cents: number } | null;
  netCents: number;
  vatRate: number;
  vatCents: number;
  totalCents: number;
  /** The longest minimum term of the selected products. */
  minTermMonths: number;
  /** True when any line is a "from" price or needs a custom quote: the amount is indicative. */
  indicative: boolean;
  requiresCustomQuote: boolean;
  issues: QuoteIssue[];
  suggestions: QuoteSuggestion[];
}

const BUSINESS_360_EQUIVALENT = ['web-signature', 'crm', 'automation', 'ai-web-agent'];
/** What Business 360 includes per unit. Selections above these quantities are not covered by the bundle. */
const BUSINESS_360_INCLUDES: Record<string, Record<string, number>> = {
  crm: { users: 3 },
  automation: { workflows: 2 },
  'ai-web-agent': { conversation_packs: 1 },
};

function requirementMet(requirement: string, selected: Set<string>) {
  return requirement.split('|').some((id) => selected.has(id));
}

export function computeQuote(input: QuoteInput, catalog: Catalog, now: Date = new Date()): Quote {
  const parsed = quoteInput.parse(input);
  const byId = new Map(catalog.products.map((p) => [p.id, p]));
  const issues: QuoteIssue[] = [];
  const lines: QuoteLine[] = [];
  const seen = new Set<string>();

  for (const item of parsed.items) {
    const product = byId.get(item.productId);
    if (!product) {
      issues.push({ type: 'unknown_product', productId: item.productId });
      continue;
    }
    if (!product.active) {
      issues.push({ type: 'inactive_product', productId: product.id });
      continue;
    }
    if (seen.has(product.id)) {
      issues.push({ type: 'duplicate', productId: product.id });
      continue;
    }
    seen.add(product.id);

    const extras: QuoteLine['extras'] = [];
    let requiresCustomQuote = product.requiresCustomQuote;
    for (const unit of product.units) {
      const requested = item.units?.[unit.key] ?? unit.included;
      const quantity = Math.max(unit.included, requested);
      if (quantity > unit.max) {
        issues.push({ type: 'above_max', productId: product.id, unit: unit.key, max: unit.max });
        requiresCustomQuote = true;
      }
      const billable = Math.min(quantity, unit.max) - unit.included;
      if (billable > 0) {
        extras.push({
          key: unit.key,
          label: unit.label,
          quantity: billable,
          unitPriceCents: unit.unitPriceCents,
          totalCents: billable * unit.unitPriceCents,
        });
      }
    }
    const extrasTotal = extras.reduce((s, e) => s + e.totalCents, 0);
    lines.push({
      productId: product.id,
      name: product.name,
      category: product.category,
      baseCents: product.monthlyPriceCents,
      extras,
      monthlyCents: product.billing === 'monthly' ? product.monthlyPriceCents + extrasTotal : 0,
      priceIsFrom: product.priceIsFrom,
      minTermMonths: product.minTermMonths,
      requiresCustomQuote,
    });
  }

  // Combination rules
  for (const line of lines) {
    const product = byId.get(line.productId)!;
    for (const other of product.excludes) {
      if (seen.has(other) && line.productId < other) issues.push({ type: 'conflict', productId: line.productId, with: other });
    }
    for (const req of product.requires) {
      if (!requirementMet(req, seen)) issues.push({ type: 'missing_requirement', productId: line.productId, requires: req });
    }
  }

  const subtotalCents = lines.reduce((s, l) => s + l.monthlyCents, 0);

  // Discounts: only active admin-defined rules, matched by exact code.
  let discount: Quote['discount'] = null;
  if (parsed.discountCode) {
    const code = parsed.discountCode.trim().toUpperCase();
    const rule = catalog.discounts.find(
      (d) => d.active && d.code?.toUpperCase() === code && (!d.validUntil || new Date(d.validUntil) >= now),
    );
    if (!rule) {
      issues.push({ type: 'invalid_discount', code });
    } else {
      const base = lines.filter((l) => rule.appliesTo.includes(l.productId)).reduce((s, l) => s + l.monthlyCents, 0);
      const cents = Math.round((base * rule.percent) / 100);
      if (cents > 0) discount = { ruleId: rule.id, percent: rule.percent, cents };
    }
  }

  const netCents = subtotalCents - (discount?.cents ?? 0);
  const vatCents = Math.round(netCents * catalog.vatRate);

  // Suggest Business 360 when the selection covers its contents and costs more separately.
  const suggestions: QuoteSuggestion[] = [];
  const bundle = byId.get('business-360');
  if (bundle?.active && !seen.has('business-360')) {
    const hasWeb = ['web-premium', 'web-signature'].some((id) => seen.has(id));
    const covered = BUSINESS_360_EQUIVALENT.filter((id) => seen.has(id) || (id === 'web-signature' && hasWeb));
    // Only suggest it when the bundle really covers the selected quantities (honest saving).
    const fits = parsed.items.every((item) =>
      Object.entries(BUSINESS_360_INCLUDES[item.productId] ?? {}).every(([unit, max]) => (item.units?.[unit] ?? 0) <= max),
    );
    if (covered.length >= 3 && fits) {
      const replaced = lines.filter((l) => BUSINESS_360_EQUIVALENT.includes(l.productId) || l.productId === 'web-premium');
      const replacedCost = replaced.reduce((s, l) => s + l.monthlyCents, 0);
      if (replacedCost > bundle.monthlyPriceCents) {
        suggestions.push({
          type: 'bundle',
          productId: bundle.id,
          replaces: replaced.map((l) => l.productId),
          savingCents: replacedCost - bundle.monthlyPriceCents,
        });
      }
    }
  }

  return {
    catalogVersion: catalog.version,
    currency: 'EUR',
    lines,
    subtotalCents,
    discount,
    netCents,
    vatRate: catalog.vatRate,
    vatCents,
    totalCents: netCents + vatCents,
    minTermMonths: lines.reduce((m, l) => Math.max(m, l.minTermMonths), 0),
    indicative: lines.some((l) => l.priceIsFrom || l.requiresCustomQuote),
    requiresCustomQuote: lines.some((l) => l.requiresCustomQuote),
    issues,
    suggestions,
  };
}

export function formatEuros(cents: number, locale: 'ca' | 'es' = 'ca') {
  return new Intl.NumberFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
