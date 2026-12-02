import { z } from 'zod';

export const localized = z.object({ ca: z.string(), es: z.string() });
export type Localized = z.infer<typeof localized>;
export const localizedList = z.object({ ca: z.array(z.string()), es: z.array(z.string()) });

export const productCategory = z.enum(['web', 'bundle', 'crm', 'software', 'automation', 'ai', 'addon']);
export type ProductCategory = z.infer<typeof productCategory>;

/** A scalable quantity attached to a product (users, workflows, conversation packs…). */
export const unitSchema = z.object({
  key: z.string(),
  label: localized,
  included: z.number().int().min(0),
  /** Price per extra unit, cents/month, excl. VAT. */
  unitPriceCents: z.number().int().min(0),
  /** Beyond this quantity the request needs a custom quote. */
  max: z.number().int().positive(),
  step: z.number().int().positive().default(1),
});
export type ProductUnit = z.infer<typeof unitSchema>;

export const limitSchema = z.object({ key: z.string(), label: localized });

export const productSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  category: productCategory,
  name: localized,
  summary: localized,
  /** Monthly fee in cents, excl. VAT. */
  monthlyPriceCents: z.number().int().min(0),
  /** True when the price is a "from" price (final amount depends on scope). */
  priceIsFrom: z.boolean(),
  billing: z.enum(['monthly', 'one_off']).default('monthly'),
  minTermMonths: z.number().int().min(0),
  setupFeeCents: z.number().int().min(0),
  includes: localizedList,
  limits: z.array(limitSchema),
  units: z.array(unitSchema).default([]),
  /** Products that must already be in the quote for this one to be valid (e.g. add-ons). */
  requires: z.array(z.string()).default([]),
  /** Products that cannot be combined with this one (e.g. two web plans). */
  excludes: z.array(z.string()).default([]),
  requiresCustomQuote: z.boolean().default(false),
  highlight: z.boolean().default(false),
  /** Price proposed by the team but not yet validated by the owner (shown as such in the admin). */
  provisional: z.boolean().default(false),
  active: z.boolean().default(true),
  sort: z.number().int().default(0),
  stripePriceId: z.string().nullable().default(null),
});
export type Product = z.infer<typeof productSchema>;

/** Discounts can only come from rules an admin has created and activated. The AI never creates them. */
export const discountRuleSchema = z.object({
  id: z.string(),
  label: localized,
  percent: z.number().min(0).max(50),
  appliesTo: z.array(z.string()),
  code: z.string().nullable().default(null),
  active: z.boolean(),
  validUntil: z.string().nullable().default(null),
});
export type DiscountRule = z.infer<typeof discountRuleSchema>;

export const catalogSchema = z.object({
  version: z.string(),
  currency: z.literal('EUR'),
  vatRate: z.number().min(0).max(1),
  products: z.array(productSchema),
  discounts: z.array(discountRuleSchema),
  terms: z.object({
    standardWebMinTermMonths: z.number().int(),
    extraHourCents: z.number().int(),
    notes: localizedList,
  }),
});
export type Catalog = z.infer<typeof catalogSchema>;
