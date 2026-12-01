import type { SubscriptionItemSnapshot } from '@/lib/stripe/items';

/**
 * Client area row types (subset of the Supabase schema) and the read-only demo dataset.
 * Demo data is obviously fictitious and only rendered when `isDemoMode` is true.
 */

export type TicketType = 'change_request' | 'incident' | 'question' | 'addon_request';
export type TicketStatus = 'open' | 'in_progress' | 'waiting_client' | 'resolved' | 'closed';
export type Priority = 'low' | 'normal' | 'high' | 'urgent';
export type SubscriptionStatus = 'incomplete' | 'trialing' | 'active' | 'past_due' | 'unpaid' | 'paused' | 'canceled';
export type InvoiceStatus = 'draft' | 'open' | 'paid' | 'uncollectible' | 'void';
export type ContractStatus = 'draft' | 'pending_signature' | 'signed' | 'active' | 'ended' | 'cancelled';
export type ProjectStatus = 'planning' | 'design' | 'development' | 'review' | 'live' | 'paused';
export type DocumentKind = 'contract' | 'invoice' | 'proposal' | 'brief' | 'asset' | 'other';

export interface PortalClient { id: string; name: string; email: string | null; stripe_customer_id: string | null }
export interface PortalSubscription {
  id: string;
  status: SubscriptionStatus;
  items: SubscriptionItemSnapshot[];
  monthly_net_cents: number;
  current_period_end: string | null;
  cancel_at: string | null;
  created_at: string;
}
export interface PortalInvoice {
  id: string;
  number: string | null;
  status: InvoiceStatus;
  net_cents: number;
  vat_cents: number;
  total_cents: number;
  hosted_url: string | null;
  pdf_url: string | null;
  issued_at: string | null;
  paid_at: string | null;
}
export interface PortalContract {
  id: string;
  title: string;
  status: ContractStatus;
  start_date: string | null;
  min_term_months: number;
  monthly_net_cents: number;
  document_path: string | null;
  signed_at: string | null;
}
export interface PortalMilestone { id: string; title: string; due_date: string | null; done_at: string | null; sort: number }
export interface PortalProject {
  id: string;
  name: string;
  service: string;
  status: ProjectStatus;
  progress: number;
  start_date: string | null;
  due_date: string | null;
  client_visible_notes: string | null;
  milestones: PortalMilestone[];
}
export interface PortalTicketMessage { id: string; body: string; created_at: string; mine: boolean }
export interface PortalTicket {
  id: string;
  type: TicketType;
  title: string;
  body: string;
  status: TicketStatus;
  priority: Priority;
  created_at: string;
  updated_at: string;
  messages: PortalTicketMessage[];
}
export interface PortalDocument { id: string; kind: DocumentKind; name: string; storage_path: string; size_bytes: number | null; created_at: string }

export interface PortalData {
  client: PortalClient;
  subscriptions: PortalSubscription[];
  invoices: PortalInvoice[];
  contracts: PortalContract[];
  projects: PortalProject[];
  tickets: PortalTicket[];
  documents: PortalDocument[];
}

const CLIENT_ID = '00000000-0000-4000-8000-000000000001';

export const demoPortal: PortalData = {
  client: { id: CLIENT_ID, name: 'Empresa Demo Fictícia SL', email: 'demo@example.com', stripe_customer_id: null },
  subscriptions: [
    {
      id: 'demo-sub-1',
      status: 'active',
      items: [
        { productId: 'web-premium', name: 'Web Premium', quantity: 1, unitAmountCents: 7900 },
        { productId: 'addon-local-seo', name: 'SEO local', quantity: 1, unitAmountCents: 4900 },
      ],
      monthly_net_cents: 12800,
      current_period_end: '2027-01-01T00:00:00.000Z',
      cancel_at: null,
      created_at: '2026-09-01T09:00:00.000Z',
    },
  ],
  invoices: [
    { id: 'demo-inv-3', number: 'DEMO-0003', status: 'open', net_cents: 12800, vat_cents: 2688, total_cents: 15488, hosted_url: null, pdf_url: null, issued_at: '2026-12-01T08:00:00.000Z', paid_at: null },
    { id: 'demo-inv-2', number: 'DEMO-0002', status: 'paid', net_cents: 12800, vat_cents: 2688, total_cents: 15488, hosted_url: null, pdf_url: null, issued_at: '2026-11-01T08:00:00.000Z', paid_at: '2026-11-01T08:05:00.000Z' },
    { id: 'demo-inv-1', number: 'DEMO-0001', status: 'paid', net_cents: 12800, vat_cents: 2688, total_cents: 15488, hosted_url: null, pdf_url: null, issued_at: '2026-10-01T08:00:00.000Z', paid_at: '2026-10-01T08:04:00.000Z' },
  ],
  contracts: [
    { id: 'demo-ctr-1', title: 'Contracte de subscripció (demo)', status: 'active', start_date: '2026-09-01', min_term_months: 24, monthly_net_cents: 12800, document_path: null, signed_at: '2026-08-28T10:00:00.000Z' },
  ],
  projects: [
    {
      id: 'demo-prj-1',
      name: 'Web corporativa (demo)',
      service: 'web-premium',
      status: 'development',
      progress: 60,
      start_date: '2026-09-01',
      due_date: '2027-01-15',
      client_visible_notes: 'Dades fictícies de demostració. / Datos ficticios de demostración.',
      milestones: [
        { id: 'm1', title: 'Briefing i arquitectura', due_date: '2026-09-15', done_at: '2026-09-14T12:00:00.000Z', sort: 1 },
        { id: 'm2', title: 'Disseny aprovat', due_date: '2026-10-20', done_at: '2026-10-18T12:00:00.000Z', sort: 2 },
        { id: 'm3', title: 'Desenvolupament', due_date: '2026-12-20', done_at: null, sort: 3 },
        { id: 'm4', title: 'Publicació', due_date: '2027-01-15', done_at: null, sort: 4 },
      ],
    },
  ],
  tickets: [
    {
      id: 'demo-t-1',
      type: 'change_request',
      title: 'Canviar el text de la portada (demo)',
      body: 'Exemple de sol·licitud fictícia.',
      status: 'in_progress',
      priority: 'normal',
      created_at: '2026-11-20T09:00:00.000Z',
      updated_at: '2026-11-21T10:00:00.000Z',
      messages: [
        { id: 'dm1', body: '::status::in_progress', created_at: '2026-11-21T10:00:00.000Z', mine: false },
        { id: 'dm2', body: 'Ho revisem aquesta setmana. (Missatge de demostració)', created_at: '2026-11-21T10:01:00.000Z', mine: false },
      ],
    },
    {
      id: 'demo-t-2',
      type: 'incident',
      title: 'El formulari no envia (demo)',
      body: 'Exemple d’incidència fictícia.',
      status: 'resolved',
      priority: 'high',
      created_at: '2026-11-10T09:00:00.000Z',
      updated_at: '2026-11-10T15:00:00.000Z',
      messages: [{ id: 'dm3', body: '::status::resolved', created_at: '2026-11-10T15:00:00.000Z', mine: false }],
    },
    {
      id: 'demo-t-3',
      type: 'question',
      title: 'Dubte sobre les hores de canvis (demo)',
      body: 'Les hores no utilitzades s’acumulen?',
      status: 'resolved',
      priority: 'normal',
      created_at: '2026-11-05T09:00:00.000Z',
      updated_at: '2026-11-05T11:00:00.000Z',
      messages: [{ id: 'dm4', body: 'No, es renoven cada mes. (Missatge de demostració)', created_at: '2026-11-05T11:00:00.000Z', mine: false }],
    },
  ],
  documents: [
    { id: 'demo-doc-1', kind: 'brief', name: 'briefing-demo.pdf', storage_path: `${CLIENT_ID}/briefing-demo.pdf`, size_bytes: 482_000, created_at: '2026-09-02T09:00:00.000Z' },
  ],
};
