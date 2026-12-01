import 'server-only';
import type Stripe from 'stripe';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { SubscriptionItemSnapshot } from './items';

/**
 * Webhook → database synchronisation. Every write is an upsert keyed by the Stripe id, and objects
 * are re-read from Stripe before writing, so replays and out-of-order deliveries converge on the
 * latest state (idempotent). Runs with the service-role client (webhook only).
 */

type SubStatus = 'incomplete' | 'trialing' | 'active' | 'past_due' | 'unpaid' | 'paused' | 'canceled';
type InvStatus = 'draft' | 'open' | 'paid' | 'uncollectible' | 'void';

const SUB_STATUS: Record<string, SubStatus> = {
  incomplete: 'incomplete',
  incomplete_expired: 'canceled',
  trialing: 'trialing',
  active: 'active',
  past_due: 'past_due',
  unpaid: 'unpaid',
  paused: 'paused',
  canceled: 'canceled',
};
const INV_STATUS: Record<string, InvStatus> = { draft: 'draft', open: 'open', paid: 'paid', uncollectible: 'uncollectible', void: 'void' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const iso = (ts: number | null | undefined) => (ts ? new Date(ts * 1000).toISOString() : null);
const idOf = (v: string | { id: string } | null | undefined) => (typeof v === 'string' ? v : (v?.id ?? null));

async function clientIdFor(db: SupabaseClient, customerId: string | null, metadataClientId?: string | null) {
  if (metadataClientId && UUID.test(metadataClientId)) {
    const { data } = await db.from('clients').select('id').eq('id', metadataClientId).maybeSingle();
    if (data) return data.id as string;
  }
  if (!customerId) return null;
  const { data } = await db.from('clients').select('id').eq('stripe_customer_id', customerId).maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

function monthlyCents(price: Stripe.Price | null | undefined, quantity: number) {
  const unit = price?.unit_amount ?? 0;
  const interval = price?.recurring?.interval;
  const count = price?.recurring?.interval_count ?? 1;
  const perMonth = interval === 'year' ? unit / (12 * count) : interval === 'month' ? unit / count : interval === 'week' ? (unit * 52) / (12 * count) : unit;
  return Math.round(perMonth * quantity);
}

function snapshotItems(sub: Stripe.Subscription): SubscriptionItemSnapshot[] {
  return sub.items.data.map((it) => {
    const product = typeof it.price.product === 'object' && it.price.product && !('deleted' in it.price.product && it.price.product.deleted) ? (it.price.product as Stripe.Product) : null;
    const quantity = it.quantity ?? 1;
    return {
      productId: it.price.metadata?.product_id || product?.metadata?.product_id || null,
      name: product?.name ?? it.price.nickname ?? it.price.id,
      priceId: it.price.id,
      stripeItemId: it.id,
      quantity,
      unitAmountCents: quantity ? Math.round(monthlyCents(it.price, quantity) / quantity) : 0,
    };
  });
}

export async function syncSubscription(stripe: Stripe, db: SupabaseClient, subscriptionId: string, fallbackClientId?: string | null) {
  const sub = await stripe.subscriptions.retrieve(subscriptionId, { expand: ['items.data.price.product'] });
  const customerId = idOf(sub.customer);
  const clientId = await clientIdFor(db, customerId, sub.metadata?.client_id ?? fallbackClientId);
  if (!clientId) {
    console.error('[stripe] subscription without a known client', sub.id);
    return;
  }
  const items = snapshotItems(sub);
  const periodEnd = sub.items.data.reduce((m, it) => Math.max(m, it.current_period_end ?? 0), 0);
  const row = {
    client_id: clientId,
    stripe_subscription_id: sub.id,
    status: SUB_STATUS[sub.status] ?? 'incomplete',
    items,
    monthly_net_cents: items.reduce((s, i) => s + i.unitAmountCents * i.quantity, 0),
    current_period_end: iso(periodEnd || null),
    cancel_at: iso(sub.cancel_at ?? (sub.cancel_at_period_end ? periodEnd : null)),
    livemode: sub.livemode,
  };
  const { error } = await db.from('subscriptions').upsert(row, { onConflict: 'stripe_subscription_id' });
  if (error) throw new Error(`subscriptions upsert: ${error.message}`);
}

function invoiceSubscriptionId(inv: Stripe.Invoice) {
  return idOf(inv.parent?.subscription_details?.subscription ?? null);
}

export async function syncInvoice(stripe: Stripe, db: SupabaseClient, invoiceId: string, opts: { paymentFailed?: boolean } = {}) {
  const inv = await stripe.invoices.retrieve(invoiceId);
  if (!inv.id) return;
  const customerId = idOf(inv.customer);
  const stripeSubId = invoiceSubscriptionId(inv);
  const clientId = await clientIdFor(db, customerId, inv.parent?.subscription_details?.metadata?.client_id ?? inv.metadata?.client_id);
  if (!clientId) {
    console.error('[stripe] invoice without a known client', inv.id);
    return;
  }
  let subscriptionRowId: string | null = null;
  if (stripeSubId) {
    const { data } = await db.from('subscriptions').select('id').eq('stripe_subscription_id', stripeSubId).maybeSingle();
    subscriptionRowId = (data?.id as string | undefined) ?? null;
  }
  const net = inv.total_excluding_tax ?? inv.subtotal;
  const row = {
    client_id: clientId,
    subscription_id: subscriptionRowId,
    stripe_invoice_id: inv.id,
    number: inv.number,
    status: INV_STATUS[inv.status ?? 'draft'] ?? 'draft',
    net_cents: net,
    vat_cents: Math.max(0, inv.total - net),
    total_cents: inv.total,
    hosted_url: inv.hosted_invoice_url ?? null,
    pdf_url: inv.invoice_pdf ?? null,
    issued_at: iso(inv.status_transitions?.finalized_at ?? inv.created),
    paid_at: iso(inv.status_transitions?.paid_at),
    livemode: inv.livemode,
  };
  const { error } = await db.from('invoices').upsert(row, { onConflict: 'stripe_invoice_id' });
  if (error) throw new Error(`invoices upsert: ${error.message}`);

  // A failed payment leaves the subscription pending: mark it past_due right away (Stripe also
  // sends customer.subscription.updated, which re-syncs the authoritative status).
  if (opts.paymentFailed && stripeSubId) {
    await db.from('subscriptions').update({ status: 'past_due' }).eq('stripe_subscription_id', stripeSubId).in('status', ['active', 'trialing']);
  }
}

export async function handleCheckoutCompleted(stripe: Stripe, db: SupabaseClient, session: Stripe.Checkout.Session) {
  const clientId = session.client_reference_id && UUID.test(session.client_reference_id) ? session.client_reference_id : (session.metadata?.client_id ?? null);
  const customerId = idOf(session.customer);
  if (clientId && customerId) {
    await db.from('clients').update({ stripe_customer_id: customerId }).eq('id', clientId).is('stripe_customer_id', null);
  }
  const subId = idOf(session.subscription);
  if (session.mode === 'subscription' && subId) await syncSubscription(stripe, db, subId, clientId);
}
