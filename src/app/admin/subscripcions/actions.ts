'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { assertStaffWrite } from '@/lib/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getStripe } from '@/lib/stripe/client';
import { setCancelAtPeriodEnd } from '@/lib/stripe/billing';

const input = z.object({ id: z.string().uuid(), cancel: z.enum(['true', 'false']) });

/** Admin-only: schedule (or undo) cancellation at period end in Stripe. The webhook updates the row. */
export async function toggleCancelAtPeriodEnd(form: FormData) {
  let result = 'ok';
  try {
    await assertStaffWrite({ adminOnly: true });
    const parsed = input.parse(Object.fromEntries(form));
    const stripe = getStripe();
    const db = await createSupabaseServerClient();
    if (!stripe || !db) throw new Error('stripe_unavailable');
    const { data } = await db.from('subscriptions').select('stripe_subscription_id, livemode').eq('id', parsed.id).single();
    if (!data?.stripe_subscription_id || data.livemode) throw new Error('not_stripe');
    await setCancelAtPeriodEnd(stripe, data.stripe_subscription_id, parsed.cancel === 'true');
  } catch (e) {
    result = e instanceof Error && /^[a-z_]+$/.test(e.message) ? e.message : 'error';
  }
  revalidatePath('/admin/subscripcions');
  redirect(`/admin/subscripcions?result=${result}`);
}
