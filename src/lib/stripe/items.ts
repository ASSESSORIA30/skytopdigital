import { z } from 'zod';

/** Shape of `subscriptions.items` (jsonb), written by the Stripe webhook or by staff. */
export const subscriptionItemSnapshot = z.object({
  productId: z.string().nullable().catch(null),
  name: z.string().catch(''),
  priceId: z.string().nullable().optional(),
  stripeItemId: z.string().nullable().optional(),
  quantity: z.number().int().min(0).catch(1),
  /** Monthly amount per unit, cents, excl. VAT. */
  unitAmountCents: z.number().int().min(0).catch(0),
});
export type SubscriptionItemSnapshot = z.infer<typeof subscriptionItemSnapshot>;

/** Lenient parser: unknown or malformed entries are dropped instead of breaking the page. */
export function parseSubscriptionItems(value: unknown): SubscriptionItemSnapshot[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => {
    const r = subscriptionItemSnapshot.safeParse(v);
    return r.success ? [r.data] : [];
  });
}
