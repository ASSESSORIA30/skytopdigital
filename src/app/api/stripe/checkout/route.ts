import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { loadCatalog } from '@/lib/catalog/load';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getStripe } from '@/lib/stripe/client';
import { buildCheckoutLineItems, createSubscriptionCheckout, ensureCustomer } from '@/lib/stripe/billing';
import { parseSubscriptionItems } from '@/lib/stripe/items';
import { portalPath } from '@/app/[locale]/area-client/_lib/sections';
import { redirectToSection, sameOrigin } from '../_shared';

const input = z.object({
  productId: z.string().regex(/^[a-z0-9-]+$/).max(64),
  locale: z.enum(['ca', 'es']).catch('ca'),
  units: z.record(z.string().regex(/^[a-z0-9_-]+$/).max(40), z.coerce.number().int().min(0).max(1000)).optional(),
});

/**
 * Starts a subscription Checkout (TEST mode only) for one catalog product. The browser sends only
 * the product id and unit quantities: line items and amounts are computed here from the catalog.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const form = await request.formData();
  const units: Record<string, FormDataEntryValue> = {};
  for (const [k, v] of form.entries()) if (k.startsWith('units.')) units[k.slice(6)] = v;
  const parsed = input.safeParse({
    productId: form.get('productId'),
    locale: form.get('locale'),
    units: Object.keys(units).length ? units : undefined,
  });
  const locale = parsed.success ? parsed.data.locale : 'ca';
  const fail = (error: string) => redirectToSection(request, 'ampliar', locale, { error });
  if (!parsed.success) return fail('invalid');

  const stripe = getStripe();
  if (!stripe) return fail('billing_unavailable');
  const user = await getSessionUser();
  if (!user) return NextResponse.redirect(new URL(`${locale === 'es' ? '/es/acceso' : '/acces'}?next=${encodeURIComponent(portalPath('ampliar', locale))}`, request.url), 303);
  if (!user.clientId) return fail('no_client');
  const db = await createSupabaseServerClient();
  if (!db) return fail('billing_unavailable');

  const [{ data: client }, { data: subs }, catalog] = await Promise.all([
    db.from('clients').select('id, name, email, stripe_customer_id').eq('id', user.clientId).single(),
    db.from('subscriptions').select('items, status').eq('client_id', user.clientId).in('status', ['active', 'trialing', 'past_due', 'incomplete']),
    loadCatalog(),
  ]);
  if (!client) return fail('no_client');
  const existing = (subs ?? []).flatMap((s) => parseSubscriptionItems(s.items).map((i) => i.productId)).filter((id): id is string => Boolean(id));

  const built = buildCheckoutLineItems(catalog, { productId: parsed.data.productId, units: parsed.data.units }, existing, locale);
  if (!built.ok) return fail(built.error);

  try {
    const customerId = await ensureCustomer(stripe, client, db);
    const session = await createSubscriptionCheckout(stripe, {
      clientId: client.id,
      customerId,
      catalogVersion: catalog.version,
      productId: built.product.id,
      lineItems: built.lineItems,
      locale,
      successUrl: new URL(portalPath('ampliar', locale, { checkout: 'success' }), request.url).toString(),
      cancelUrl: new URL(portalPath('ampliar', locale, { checkout: 'cancel' }), request.url).toString(),
    });
    if (!session.url) return fail('stripe_error');
    return NextResponse.redirect(session.url, 303);
  } catch (e) {
    console.error('[stripe] checkout', e instanceof Error ? e.message : e);
    return fail('stripe_error');
  }
}
