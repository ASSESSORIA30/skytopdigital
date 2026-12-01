import { NextResponse } from 'next/server';
import { z } from 'zod';
import type Stripe from 'stripe';
import { env, features } from '@/lib/env';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { getStripe, LIVE_BILLING_AUTHORISED } from '@/lib/stripe/client';
import { handleCheckoutCompleted, syncInvoice, syncSubscription } from '@/lib/stripe/sync';

const HANDLED = new Set([
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_failed',
  'invoice.finalized',
]);

const objectWithId = z.object({ id: z.string().min(1).max(255) });

/**
 * Stripe webhook. Verifies the signature against the raw body, refuses livemode events while live
 * billing is not authorised, and upserts subscriptions/invoices with the service-role client.
 * Non-2xx responses make Stripe retry, so configuration problems return 503.
 */
export async function POST(request: Request) {
  if (features.stripeLiveKeyRejected) {
    console.error('[stripe-webhook] live key configured: refused until live billing is authorised');
    return NextResponse.json({ error: 'live_billing_not_authorised' }, { status: 503 });
  }
  const stripe = getStripe();
  const db = createSupabaseAdminClient();
  if (!stripe || !env.stripeWebhookSecret || !db) return NextResponse.json({ error: 'not_configured' }, { status: 503 });

  const signature = request.headers.get('stripe-signature');
  if (!signature) return NextResponse.json({ error: 'missing_signature' }, { status: 400 });
  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, env.stripeWebhookSecret);
  } catch {
    return NextResponse.json({ error: 'invalid_signature' }, { status: 400 });
  }

  if (event.livemode && !LIVE_BILLING_AUTHORISED) {
    console.error('[stripe-webhook] livemode event refused', event.id, event.type);
    // 200 so Stripe does not keep retrying an event we will never process.
    return NextResponse.json({ received: true, ignored: 'livemode_not_authorised' });
  }
  if (!HANDLED.has(event.type)) return NextResponse.json({ received: true, ignored: 'unhandled_type' });

  const parsed = objectWithId.safeParse(event.data.object);
  if (!parsed.success) return NextResponse.json({ error: 'invalid_object' }, { status: 400 });
  const id = parsed.data.id;

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(stripe, db, event.data.object as Stripe.Checkout.Session);
        break;
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await syncSubscription(stripe, db, id);
        break;
      case 'invoice.paid':
      case 'invoice.finalized':
        await syncInvoice(stripe, db, id);
        break;
      case 'invoice.payment_failed':
        await syncInvoice(stripe, db, id, { paymentFailed: true });
        break;
    }
  } catch (e) {
    console.error('[stripe-webhook] processing failed', event.id, event.type, e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'processing_failed' }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
