'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { Role } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { destinationFor, safeNext } from './next-path';

export interface AuthState {
  status: 'idle' | 'success' | 'error';
  error?: string;
  fieldErrors?: Partial<Record<'email' | 'password' | 'confirm', string>>;
  /** Echoed back so the field keeps its value after an error. */
  email?: string;
}

const locale = z.enum(['ca', 'es']).catch('ca');
const email = z.string().trim().toLowerCase().email().max(254);

async function siteOrigin() {
  const h = await headers();
  const origin = h.get('origin');
  if (origin) return new URL(origin).origin;
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

function callbackUrl(origin: string, next: string | null, loc: 'ca' | 'es') {
  const url = new URL('/auth/callback', origin);
  url.searchParams.set('locale', loc);
  if (next) url.searchParams.set('next', next);
  return url.toString();
}

async function roleOf(db: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>, userId: string): Promise<Role> {
  const { data } = await db.from('profiles').select('role').eq('id', userId).maybeSingle();
  return (data?.role as Role | undefined) ?? 'client';
}

export async function signInWithPassword(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({ email, password: z.string().min(1).max(200), next: z.unknown(), locale })
    .safeParse(Object.fromEntries(form));
  const typedEmail = String(form.get('email') ?? '').slice(0, 254);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path[0]);
    return {
      status: 'error',
      email: typedEmail,
      error: 'check_fields',
      fieldErrors: {
        ...(fields.includes('email') ? { email: 'email_invalid' } : {}),
        ...(fields.includes('password') ? { password: 'password_required' } : {}),
      },
    };
  }
  const db = await createSupabaseServerClient();
  if (!db) return { status: 'error', error: 'not_configured' };
  const { data, error } = await db.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error || !data.user) return { status: 'error', email: typedEmail, error: error?.status === 429 ? 'rate_limited' : 'invalid_credentials' };
  const role = await roleOf(db, data.user.id);
  redirect(destinationFor(role, safeNext(parsed.data.next), parsed.data.locale));
}

export async function sendMagicLink(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z.object({ email, next: z.unknown(), locale }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: 'error', error: 'check_fields', fieldErrors: { email: 'email_invalid' } };
  const db = await createSupabaseServerClient();
  if (!db) return { status: 'error', error: 'not_configured' };
  const { error } = await db.auth.signInWithOtp({
    email: parsed.data.email,
    options: { shouldCreateUser: false, emailRedirectTo: callbackUrl(await siteOrigin(), safeNext(parsed.data.next), parsed.data.locale) },
  });
  if (error?.status === 429) return { status: 'error', error: 'rate_limited' };
  // Same answer whether or not the account exists (no account enumeration).
  return { status: 'success' };
}

export async function requestPasswordReset(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z.object({ email, locale }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: 'error', error: 'check_fields', fieldErrors: { email: 'email_invalid' } };
  const db = await createSupabaseServerClient();
  if (!db) return { status: 'error', error: 'not_configured' };
  const next = `${parsed.data.locale === 'es' ? '/es/acceso' : '/acces'}?mode=new-password`;
  const { error } = await db.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: callbackUrl(await siteOrigin(), next, parsed.data.locale) });
  if (error?.status === 429) return { status: 'error', error: 'rate_limited' };
  return { status: 'success' };
}

export async function updatePassword(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({ password: z.string().min(10).max(200), confirm: z.string(), locale })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: 'error', error: 'check_fields', fieldErrors: { password: 'password_too_short' } };
  if (parsed.data.password !== parsed.data.confirm) return { status: 'error', error: 'check_fields', fieldErrors: { confirm: 'password_mismatch' } };
  const db = await createSupabaseServerClient();
  if (!db) return { status: 'error', error: 'not_configured' };
  const { data: userData } = await db.auth.getUser();
  if (!userData.user) return { status: 'error', error: 'session_expired' };
  const { error } = await db.auth.updateUser({ password: parsed.data.password });
  if (error) return { status: 'error', error: error.code === 'same_password' ? 'same_password' : 'update_failed' };
  redirect(destinationFor(await roleOf(db, userData.user.id), null, parsed.data.locale));
}

export async function signOut(form: FormData) {
  const loc = locale.parse(form.get('locale'));
  const db = await createSupabaseServerClient();
  if (db) await db.auth.signOut();
  redirect(loc === 'es' ? '/es/acceso' : '/acces');
}
