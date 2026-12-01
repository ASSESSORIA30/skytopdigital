import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { env, features } from '@/lib/env';

/** Supabase client bound to the visitor's session (RLS applies). Returns null when not configured. */
export async function createSupabaseServerClient() {
  if (!features.supabase) return null;
  const cookieStore = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  });
}

/**
 * Service-role client. Bypasses RLS: only for validated server routes (public lead capture, webhooks,
 * automations). Never import from client components.
 */
export function createSupabaseAdminClient() {
  if (!features.supabaseAdmin) return null;
  return createClient(env.supabaseUrl, env.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
