import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { EmailOtpType } from '@supabase/supabase-js';
import type { Role } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { destinationFor, safeNext } from '@/app/[locale]/acces/_lib/next-path';

const OTP_TYPES = ['magiclink', 'recovery', 'invite', 'signup', 'email', 'email_change'] as const;
const query = z.object({
  code: z.string().min(1).max(512).optional(),
  token_hash: z.string().min(1).max(512).optional(),
  type: z.enum(OTP_TYPES).optional(),
  next: z.string().max(512).optional(),
  locale: z.enum(['ca', 'es']).catch('ca'),
});

/** Supabase Auth callback: exchanges the PKCE code (or verifies an OTP hash) and redirects. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = query.safeParse(Object.fromEntries(url.searchParams));
  const loc = parsed.success ? parsed.data.locale : 'ca';
  const loginUrl = new URL(loc === 'es' ? '/es/acceso' : '/acces', url.origin);
  loginUrl.searchParams.set('error', 'link_invalid');
  if (!parsed.success) return NextResponse.redirect(loginUrl, 303);

  const db = await createSupabaseServerClient();
  if (!db) return NextResponse.redirect(loginUrl, 303);
  const { code, token_hash, type } = parsed.data;
  let ok = false;
  if (code) ok = !(await db.auth.exchangeCodeForSession(code)).error;
  else if (token_hash && type) ok = !(await db.auth.verifyOtp({ token_hash, type: type as EmailOtpType })).error;
  if (!ok) return NextResponse.redirect(loginUrl, 303);

  const { data } = await db.auth.getUser();
  if (!data.user) return NextResponse.redirect(loginUrl, 303);
  const { data: profile } = await db.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  const role = (profile?.role as Role | undefined) ?? 'client';
  const next = safeNext(parsed.data.next);
  const target = type === 'recovery' && next ? next : destinationFor(role, next, loc);
  return NextResponse.redirect(new URL(target, url.origin), 303);
}
