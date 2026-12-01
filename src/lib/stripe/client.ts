import 'server-only';
import Stripe from 'stripe';
import { env, features } from '@/lib/env';

/**
 * Live billing switch. Stays `false` until the owner explicitly authorises live billing (see
 * docs/stripe.md). While false, livemode webhook events are refused and only `sk_test_` keys are
 * accepted (`features.stripe` already rejects live keys).
 */
export const LIVE_BILLING_AUTHORISED = false;

let client: Stripe | null = null;

/**
 * Server-only Stripe client. Returns null unless a Stripe TEST key is configured. The API version
 * is the one pinned by the installed SDK (never an older hardcoded version).
 */
export function getStripe(): Stripe | null {
  if (!features.stripe) {
    if (features.stripeLiveKeyRejected) console.error('[stripe] live key detected and rejected: billing stays disabled until live billing is authorised');
    return null;
  }
  client ??= new Stripe(env.stripeSecretKey, {
    appInfo: { name: 'skytopdigital-web' },
    maxNetworkRetries: 2,
  });
  return client;
}

export type { Stripe };
