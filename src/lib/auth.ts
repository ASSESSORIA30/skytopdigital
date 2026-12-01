import 'server-only';
import { cache } from 'react';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type Role = 'admin' | 'staff' | 'client';
export interface SessionUser {
  id: string;
  email: string | null;
  role: Role;
  clientId: string | null;
  fullName: string | null;
}

/** Current user with role, or null. Cached per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, client_id, full_name')
    .eq('id', data.user.id)
    .single();
  return {
    id: data.user.id,
    email: data.user.email ?? null,
    role: (profile?.role as Role) ?? 'client',
    clientId: profile?.client_id ?? null,
    fullName: profile?.full_name ?? null,
  };
});

export const isStaff = (u: SessionUser | null) => u?.role === 'admin' || u?.role === 'staff';
