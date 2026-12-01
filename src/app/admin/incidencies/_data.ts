import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AdminTicket } from '@/lib/demo/finance';

export const STATUS_TONE = { open: 'warning', in_progress: 'accent', waiting_client: 'info', resolved: 'success', closed: 'neutral' } as const;
export const PRIORITY_TONE = { low: 'neutral', normal: 'neutral', high: 'warning', urgent: 'danger' } as const;

type Joined = { name?: string } | { name?: string }[] | null | undefined;
const one = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? undefined;

export async function fetchTickets(db: SupabaseClient, filters: { status?: string; type?: string }): Promise<AdminTicket[]> {
  let q = db
    .from('tickets')
    .select('id, client_id, type, title, body, status, priority, estimated_minutes, created_at, updated_at, clients(name)')
    .order('updated_at', { ascending: false })
    .limit(500);
  if (filters.status) q = q.eq('status', filters.status);
  if (filters.type) q = q.eq('type', filters.type);
  const { data } = await q;
  return (data ?? []).map((r) => ({ ...(r as unknown as AdminTicket), client_name: one(r.clients as Joined)?.name ?? '—', messages: [] }));
}

export async function fetchTicket(db: SupabaseClient, id: string): Promise<AdminTicket | null> {
  const { data } = await db
    .from('tickets')
    .select('id, client_id, type, title, body, status, priority, estimated_minutes, created_at, updated_at, clients(name), ticket_messages(id, body, internal, created_at, profiles(full_name, role))')
    .eq('id', id)
    .maybeSingle();
  if (!data) return null;
  const messages = ((data.ticket_messages ?? []) as { id: string; body: string; internal: boolean; created_at: string; profiles: unknown }[])
    .map((m) => {
      const p = one(m.profiles as { full_name?: string | null; role?: string } | { full_name?: string | null; role?: string }[] | null);
      return { id: m.id, body: m.body, internal: m.internal, created_at: m.created_at, author_name: p?.full_name ?? null, author_is_staff: p?.role === 'admin' || p?.role === 'staff' };
    })
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  return { ...(data as unknown as AdminTicket), client_name: one(data.clients as Joined)?.name ?? '—', messages };
}
