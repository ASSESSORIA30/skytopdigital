import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getStripe } from '@/lib/stripe/client';
import { createPortalSession, ensureCustomer } from '@/lib/stripe/billing';
import { portalPath } from '@/app/[locale]/area-client/_lib/sections';
import { redirectToSection, sameOrigin } from '../_shared';

const input = z.object({ locale: z.enum(['ca', 'es']).catch('ca') });

/** Opens the Stripe Customer Portal (TEST mode) for the signed-in client's own customer. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const form = await request.formData();
  const { locale } = input.parse({ locale: form.get('locale') });
  const fail = (error: string) => redirectToSection(request, 'factures', locale, { error });

  const stripe = getStripe();
  if (!stripe) return fail('billing_unavailable');
  const user = await getSessionUser();
  if (!user) return NextResponse.redirect(new URL(locale === 'es' ? '/es/acceso' : '/acces', request.url), 303);
  if (!user.clientId) return fail('no_client');
  const db = await createSupabaseServerClient();
  if (!db) return fail('billing_unavailable');
  const { data: client } = await db.from('clients').select('id, name, email, stripe_customer_id').eq('id', user.clientId).single();
  if (!client) return fail('no_client');

  try {
    const customerId = await ensureCustomer(stripe, client, db);
    const returnUrl = new URL(portalPath('factures', locale), request.url).toString();
    const session = await createPortalSession(stripe, customerId, returnUrl, locale);
    return NextResponse.redirect(session.url, 303);
  } catch (e) {
    console.error('[stripe] portal', e instanceof Error ? e.message : e);
    return fail('stripe_error');
  }
}
