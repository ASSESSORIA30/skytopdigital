import 'server-only';
import { cache } from 'react';
import { redirect as nextRedirect } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';
import { redirect } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { getSessionUser, isStaff, type SessionUser } from '@/lib/auth';
import { isDemoMode } from '@/lib/demo';
import { features } from '@/lib/env';
import { parseSubscriptionItems } from '@/lib/stripe/items';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  demoPortal,
  type PortalClient,
  type PortalContract,
  type PortalDocument,
  type PortalInvoice,
  type PortalProject,
  type PortalSubscription,
  type PortalTicket,
} from '@/lib/demo/portal';

export const DOCUMENTS_BUCKET = 'client-documents';

export type PortalContext =
  | { mode: 'demo' }
  | { mode: 'unconfigured' }
  | { mode: 'unlinked'; user: SessionUser }
  | { mode: 'live'; user: SessionUser; clientId: string; db: SupabaseClient };

/**
 * Resolves who is looking at the client area. Data is always read with the visitor's session
 * client, so Row Level Security guarantees a client only ever sees its own rows.
 */
export const getPortalContext = cache(async (locale: Locale): Promise<PortalContext> => {
  if (isDemoMode) return { mode: 'demo' };
  if (!features.supabase) return { mode: 'unconfigured' };
  const user = await getSessionUser();
  if (!user) {
    return redirect({ href: { pathname: '/acces', query: { next: locale === 'es' ? '/es/area-cliente' : '/area-client' } }, locale });
  }
  if (isStaff(user)) nextRedirect('/admin');
  const db = await createSupabaseServerClient();
  if (!user.clientId || !db) return { mode: 'unlinked', user };
  return { mode: 'live', user, clientId: user.clientId, db };
});

type Live = Extract<PortalContext, { mode: 'live' }>;

export async function loadClient(ctx: Live): Promise<PortalClient | null> {
  const { data } = await ctx.db.from('clients').select('id, name, email, stripe_customer_id').eq('id', ctx.clientId).maybeSingle();
  return data;
}

export async function loadSubscriptions(ctx: PortalContext): Promise<PortalSubscription[]> {
  if (ctx.mode === 'demo') return demoPortal.subscriptions;
  if (ctx.mode !== 'live') return [];
  const { data } = await ctx.db
    .from('subscriptions')
    .select('id, status, items, monthly_net_cents, current_period_end, cancel_at, created_at')
    .eq('client_id', ctx.clientId)
    .order('created_at', { ascending: false });
  return (data ?? []).map((s) => ({ ...s, items: parseSubscriptionItems(s.items) }));
}

export async function loadInvoices(ctx: PortalContext): Promise<PortalInvoice[]> {
  if (ctx.mode === 'demo') return demoPortal.invoices;
  if (ctx.mode !== 'live') return [];
  const { data } = await ctx.db
    .from('invoices')
    .select('id, number, status, net_cents, vat_cents, total_cents, hosted_url, pdf_url, issued_at, paid_at')
    .eq('client_id', ctx.clientId)
    .neq('status', 'draft')
    .order('issued_at', { ascending: false, nullsFirst: false })
    .limit(120);
  return data ?? [];
}

export async function loadContracts(ctx: PortalContext): Promise<PortalContract[]> {
  if (ctx.mode === 'demo') return demoPortal.contracts;
  if (ctx.mode !== 'live') return [];
  const { data } = await ctx.db
    .from('contracts')
    .select('id, title, status, start_date, min_term_months, monthly_net_cents, document_path, signed_at')
    .eq('client_id', ctx.clientId)
    .neq('status', 'draft')
    .order('created_at', { ascending: false });
  return data ?? [];
}

export async function loadProjects(ctx: PortalContext): Promise<PortalProject[]> {
  if (ctx.mode === 'demo') return demoPortal.projects;
  if (ctx.mode !== 'live') return [];
  // Only client-visible columns: internal notes live in a staff-only table.
  const { data } = await ctx.db
    .from('projects')
    .select('id, name, service, status, progress, start_date, due_date, client_visible_notes, project_milestones(id, title, due_date, done_at, sort)')
    .eq('client_id', ctx.clientId)
    .order('created_at', { ascending: false });
  return (data ?? []).map(({ project_milestones, ...p }) => ({
    ...p,
    milestones: [...(project_milestones ?? [])].sort((a, b) => a.sort - b.sort),
  }));
}

export async function loadTickets(ctx: PortalContext): Promise<PortalTicket[]> {
  if (ctx.mode === 'demo') return demoPortal.tickets;
  if (ctx.mode !== 'live') return [];
  const { data } = await ctx.db
    .from('tickets')
    .select('id, type, title, body, status, priority, created_at, updated_at, ticket_messages(id, body, created_at, author_id, internal)')
    .eq('client_id', ctx.clientId)
    .order('updated_at', { ascending: false })
    .limit(200);
  return (data ?? []).map(({ ticket_messages, ...t }) => ({
    ...t,
    messages: (ticket_messages ?? [])
      .filter((m) => !m.internal)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((m) => ({ id: m.id, body: m.body, created_at: m.created_at, mine: m.author_id === ctx.user.id })),
  }));
}

export async function loadDocuments(ctx: PortalContext): Promise<PortalDocument[]> {
  if (ctx.mode === 'demo') return demoPortal.documents;
  if (ctx.mode !== 'live') return [];
  const { data } = await ctx.db
    .from('documents')
    .select('id, kind, name, storage_path, size_bytes, created_at')
    .eq('client_id', ctx.clientId)
    .order('created_at', { ascending: false });
  return data ?? [];
}

/** Short-lived download links (1 h). Storage RLS limits them to the client's own folder. */
export async function signedUrls(ctx: PortalContext, paths: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (ctx.mode !== 'live' || !paths.length) return out;
  const { data } = await ctx.db.storage.from(DOCUMENTS_BUCKET).createSignedUrls(paths, 3600, { download: true });
  for (const item of data ?? []) if (item.signedUrl && item.path) out.set(item.path, item.signedUrl);
  return out;
}
