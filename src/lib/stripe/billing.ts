import 'server-only';
import type Stripe from 'stripe';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Catalog, Product } from '@/lib/catalog/types';
import { computeQuote, type QuoteInput } from '@/lib/pricing/engine';

/** Optional Stripe TaxRate (e.g. IVA 21 %, exclusive) applied to Checkout line items. */
const TAX_RATE_ID = process.env.STRIPE_TAX_RATE_ID ?? '';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A product can be contracted online (self-serve) only when its price is fixed and monthly. */
export function isSelfServe(p: Product) {
  return p.active && p.billing === 'monthly' && !p.priceIsFrom && !p.requiresCustomQuote;
}

export interface BillingClient {
  id: string;
  name: string;
  email: string | null;
  stripe_customer_id: string | null;
}

/**
 * Returns the Stripe customer of a client, creating it when needed. The customer carries
 * `metadata.client_id`, so it can be found again even if the id could not be stored yet.
 * The id is stored with the caller's session client (only staff can write `clients` under RLS);
 * for client users the webhook stores it on `checkout.session.completed`.
 */
export async function ensureCustomer(stripe: Stripe, client: BillingClient, db?: SupabaseClient | null): Promise<string> {
  if (client.stripe_customer_id) return client.stripe_customer_id;
  if (!UUID.test(client.id)) throw new Error('invalid client id');
  const found = await stripe.customers.search({ query: `metadata['client_id']:'${client.id}'`, limit: 1 });
  const customer =
    found.data[0] ??
    (await stripe.customers.create(
      { name: client.name, email: client.email ?? undefined, metadata: { client_id: client.id } },
      { idempotencyKey: `client-customer-${client.id}` },
    ));
  if (db) {
    await db.from('clients').update({ stripe_customer_id: customer.id }).eq('id', client.id).is('stripe_customer_id', null);
  }
  return customer.id;
}

export type CheckoutError = 'not_purchasable' | 'already_contracted' | 'missing_requirement' | 'conflict' | 'invalid';

/**
 * Builds Checkout line items from the catalog on the server. The browser only sends a product id
 * and unit quantities; every amount comes from `computeQuote`.
 */
export function buildCheckoutLineItems(
  catalog: Catalog,
  item: QuoteInput['items'][number],
  existingProductIds: string[],
  locale: 'ca' | 'es',
): { ok: true; lineItems: Stripe.Checkout.SessionCreateParams.LineItem[]; product: Product } | { ok: false; error: CheckoutError } {
  const product = catalog.products.find((p) => p.id === item.productId);
  if (!product || !isSelfServe(product)) return { ok: false, error: 'not_purchasable' };
  if (existingProductIds.includes(product.id)) return { ok: false, error: 'already_contracted' };
  const others = existingProductIds.filter((id) => id !== product.id).map((productId) => ({ productId }));
  const quote = computeQuote({ items: [...others, item] }, catalog);
  const issues = quote.issues.filter(
    (i) => ('productId' in i && i.productId === product.id) || (i.type === 'conflict' && i.with === product.id),
  );
  if (issues.some((i) => i.type === 'missing_requirement')) return { ok: false, error: 'missing_requirement' };
  if (issues.some((i) => i.type === 'conflict')) return { ok: false, error: 'conflict' };
  if (issues.length) return { ok: false, error: 'invalid' };
  const line = quote.lines.find((l) => l.productId === product.id);
  if (!line || line.requiresCustomQuote || line.monthlyCents <= 0) return { ok: false, error: 'invalid' };

  const taxRates = TAX_RATE_ID ? [TAX_RATE_ID] : undefined;
  const priceData = (name: string, cents: number) => ({
    currency: 'eur',
    unit_amount: cents,
    recurring: { interval: 'month' as const },
    tax_behavior: 'exclusive' as const,
    product_data: { name, metadata: { product_id: product.id } },
  });
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  if (product.stripePriceId) {
    lineItems.push({ price: product.stripePriceId, quantity: 1, tax_rates: taxRates });
    for (const extra of line.extras) {
      lineItems.push({
        price_data: priceData(`${product.name[locale]} · ${extra.label[locale]}`, extra.unitPriceCents),
        quantity: extra.quantity,
        tax_rates: taxRates,
      });
    }
  } else {
    lineItems.push({ price_data: priceData(product.name[locale], line.monthlyCents), quantity: 1, tax_rates: taxRates });
  }
  return { ok: true, lineItems, product };
}

export async function createSubscriptionCheckout(
  stripe: Stripe,
  args: {
    clientId: string;
    customerId: string;
    catalogVersion: string;
    productId: string;
    lineItems: Stripe.Checkout.SessionCreateParams.LineItem[];
    locale: 'ca' | 'es';
    successUrl: string;
    cancelUrl: string;
  },
) {
  const metadata = { client_id: args.clientId, product_id: args.productId, catalog_version: args.catalogVersion };
  return stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: args.customerId,
    client_reference_id: args.clientId,
    line_items: args.lineItems,
    locale: args.locale === 'es' ? 'es' : 'auto',
    metadata,
    subscription_data: { metadata },
    billing_address_collection: 'required',
    customer_update: { name: 'auto', address: 'auto' },
    tax_id_collection: { enabled: true },
    success_url: args.successUrl,
    cancel_url: args.cancelUrl,
  });
}

export function createPortalSession(stripe: Stripe, customerId: string, returnUrl: string, locale: 'ca' | 'es') {
  return stripe.billingPortal.sessions.create({ customer: customerId, return_url: returnUrl, locale: locale === 'es' ? 'es' : 'auto' });
}

/** Plan change: swaps the price of one subscription item and prorates the difference. */
export function changeSubscriptionPlan(stripe: Stripe, args: { subscriptionId: string; itemId: string; priceId: string; quantity?: number }) {
  return stripe.subscriptions.update(args.subscriptionId, {
    items: [{ id: args.itemId, price: args.priceId, quantity: args.quantity ?? 1 }],
    proration_behavior: 'create_prorations',
  });
}

/** Cancels at the end of the paid period (or undoes it with `cancel: false`). Never cancels immediately. */
export function setCancelAtPeriodEnd(stripe: Stripe, subscriptionId: string, cancel = true) {
  return stripe.subscriptions.update(subscriptionId, { cancel_at_period_end: cancel });
}
