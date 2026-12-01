import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { parseSubscriptionItems } from '@/lib/stripe/items';
import type { AdminInvoice, AdminSubscription } from '@/lib/demo/finance';

/** Shared helpers for the admin revenue pages (subscriptions, billing, finances, tickets). */

export const SUB_LABEL: Record<string, string> = {
  incomplete: 'Incompleta', trialing: 'En prova', active: 'Activa', past_due: 'Pagament pendent', unpaid: 'Impagada', paused: 'Pausada', canceled: 'Cancel·lada',
};
export const INV_LABEL: Record<string, string> = { draft: 'Esborrany', open: 'Pendent', paid: 'Pagada', uncollectible: 'Impagada', void: 'Anul·lada' };
export const TICKET_STATUS_LABEL: Record<string, string> = {
  open: 'Oberta', in_progress: 'En curs', waiting_client: 'Esperant el client', resolved: 'Resolta', closed: 'Tancada',
};
export const TICKET_TYPE_LABEL: Record<string, string> = {
  change_request: 'Petició de canvi', incident: 'Incidència', question: 'Consulta', addon_request: 'Ampliació de servei',
};
export const PRIORITY_LABEL: Record<string, string> = { low: 'Baixa', normal: 'Normal', high: 'Alta', urgent: 'Urgent' };

/** Statuses that count towards monthly recurring revenue. */
export const MRR_STATUSES = new Set(['active', 'trialing', 'past_due']);

export function fmtDate(value: string | null | undefined, withTime = false) {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  return Number.isNaN(d.getTime())
    ? '—'
    : new Intl.DateTimeFormat('ca-ES', { dateStyle: 'medium', ...(withTime ? { timeStyle: 'short' } : {}), timeZone: 'Europe/Madrid' }).format(d);
}

/** "2026-11" in Europe/Madrid. */
export function monthKey(value: string) {
  const d = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: 'Europe/Madrid' }).formatToParts(d);
  return `${parts.find((p) => p.type === 'year')?.value}-${parts.find((p) => p.type === 'month')?.value}`;
}

export function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('ca-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y!, m! - 1, 15)));
}

/** The last `n` month keys, newest first. */
export function lastMonths(n: number, now = new Date()) {
  const out: string[] = [];
  const base = monthKey(now.toISOString());
  let [y, m] = base.split('-').map(Number) as [number, number];
  for (let i = 0; i < n; i++) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m -= 1;
    if (m === 0) {
      m = 12;
      y -= 1;
    }
  }
  return out;
}

type Row = Record<string, unknown> & { clients?: { name?: string } | { name?: string }[] | null };
const clientName = (r: Row) => (Array.isArray(r.clients) ? r.clients[0]?.name : r.clients?.name) ?? '—';

export async function fetchSubscriptions(db: SupabaseClient): Promise<AdminSubscription[]> {
  const { data } = await db
    .from('subscriptions')
    .select('id, client_id, stripe_subscription_id, status, items, monthly_net_cents, current_period_end, cancel_at, livemode, created_at, clients(name)')
    .order('created_at', { ascending: false })
    .limit(1000);
  return (data ?? []).map((r) => ({ ...(r as unknown as AdminSubscription), items: parseSubscriptionItems(r.items), client_name: clientName(r as Row) }));
}

export async function fetchInvoices(db: SupabaseClient, sinceIso?: string): Promise<AdminInvoice[]> {
  let q = db
    .from('invoices')
    .select('id, client_id, number, status, net_cents, vat_cents, total_cents, hosted_url, issued_at, paid_at, livemode, clients(name)')
    .neq('status', 'draft')
    .order('issued_at', { ascending: false, nullsFirst: false })
    .limit(2000);
  if (sinceIso) q = q.gte('issued_at', sinceIso);
  const { data } = await q;
  return (data ?? []).map((r) => ({ ...(r as unknown as AdminInvoice), client_name: clientName(r as Row) }));
}
