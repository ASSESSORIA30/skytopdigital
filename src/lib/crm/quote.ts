import { z } from 'zod';
import type { Catalog } from '@/lib/catalog/types';
import type { QuoteInput } from '@/lib/pricing/engine';

/**
 * Helpers to read stored quote snapshots (leads.quote, configurator_sessions.quote, proposals.quote).
 * Amounts are never computed here: snapshots are displayed as stored, and fresh amounts always come
 * from `computeQuote`.
 */

const localizedName = z.object({ ca: z.string(), es: z.string().optional() });

const snapshotLine = z
  .object({
    productId: z.string(),
    name: localizedName.optional(),
    baseCents: z.number().optional(),
    monthlyCents: z.number().optional(),
    priceIsFrom: z.boolean().optional(),
    requiresCustomQuote: z.boolean().optional(),
    extras: z
      .array(
        z
          .object({
            key: z.string(),
            label: localizedName.optional(),
            quantity: z.number(),
            unitPriceCents: z.number().optional(),
            totalCents: z.number().optional(),
          }),
      )
      .optional()
      .default([]),
  });

const snapshotSchema = z
  .object({
    catalogVersion: z.string().optional(),
    lines: z.array(snapshotLine),
    subtotalCents: z.number().optional(),
    discount: z.object({ ruleId: z.string(), percent: z.number(), cents: z.number() }).nullable().optional(),
    netCents: z.number().optional(),
    vatRate: z.number().optional(),
    vatCents: z.number().optional(),
    totalCents: z.number().optional(),
    minTermMonths: z.number().optional(),
    indicative: z.boolean().optional(),
  });
export type QuoteSnapshot = z.infer<typeof snapshotSchema>;

const inputSchema = z.object({
  items: z.array(z.object({ productId: z.string(), units: z.record(z.string(), z.number()).optional() })),
  discountCode: z.string().optional(),
});

/** Parses a stored quote snapshot. Returns null when it does not look like a computed quote. */
export function parseQuoteSnapshot(value: unknown): QuoteSnapshot | null {
  const r = snapshotSchema.safeParse(value);
  return r.success ? r.data : null;
}

/**
 * Rebuilds the pricing input from whatever was stored: an explicit input (`{ items }` or `{ input: { items } }`)
 * or a computed quote (`{ lines }`, where extra quantities are the units above the included amount).
 */
export function quoteInputFromStored(value: unknown, catalog: Catalog): QuoteInput | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  for (const candidate of [v, v.input]) {
    const r = inputSchema.safeParse(candidate);
    if (r.success && r.data.items.length) return r.data;
  }
  const snap = parseQuoteSnapshot(value);
  if (!snap || !snap.lines.length) return null;
  const byId = new Map(catalog.products.map((p) => [p.id, p]));
  const discountCode = snap.discount ? catalog.discounts.find((d) => d.id === snap.discount?.ruleId)?.code ?? undefined : undefined;
  return {
    ...(discountCode ? { discountCode } : {}),
    items: snap.lines.map((line) => {
      const product = byId.get(line.productId);
      const units: Record<string, number> = {};
      for (const extra of line.extras) {
        const included = product?.units.find((u) => u.key === extra.key)?.included ?? 0;
        units[extra.key] = included + extra.quantity;
      }
      return Object.keys(units).length ? { productId: line.productId, units } : { productId: line.productId };
    }),
  };
}
