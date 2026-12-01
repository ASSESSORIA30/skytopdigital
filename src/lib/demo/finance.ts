import type { InvoiceStatus, Priority, SubscriptionStatus, TicketStatus, TicketType } from './portal';
import type { SubscriptionItemSnapshot } from '@/lib/stripe/items';

/** Admin finance / support row types and their read-only demo dataset (obviously fictitious). */

export interface AdminSubscription {
  id: string;
  client_id: string;
  client_name: string;
  stripe_subscription_id: string | null;
  status: SubscriptionStatus;
  items: SubscriptionItemSnapshot[];
  monthly_net_cents: number;
  current_period_end: string | null;
  cancel_at: string | null;
  livemode: boolean;
  created_at: string;
}
export interface AdminInvoice {
  id: string;
  client_id: string;
  client_name: string;
  number: string | null;
  status: InvoiceStatus;
  net_cents: number;
  vat_cents: number;
  total_cents: number;
  hosted_url: string | null;
  issued_at: string | null;
  paid_at: string | null;
  livemode: boolean;
}
export interface AdminExpense {
  id: string;
  date: string;
  category: string;
  vendor: string | null;
  description: string | null;
  net_cents: number;
  vat_cents: number;
  recurring: boolean;
}
export interface AdminTicketMessage { id: string; body: string; internal: boolean; created_at: string; author_name: string | null; author_is_staff: boolean }
export interface AdminTicket {
  id: string;
  client_id: string;
  client_name: string;
  type: TicketType;
  title: string;
  body: string;
  status: TicketStatus;
  priority: Priority;
  estimated_minutes: number | null;
  created_at: string;
  updated_at: string;
  messages: AdminTicketMessage[];
}

const A = { id: '00000000-0000-4000-8000-0000000000a1', name: 'Client Demo A (fictici)' };
const B = { id: '00000000-0000-4000-8000-0000000000b2', name: 'Client Demo B (fictici)' };
const C = { id: '00000000-0000-4000-8000-0000000000c3', name: 'Client Demo C (fictici)' };

export const demoSubscriptions: AdminSubscription[] = [
  { id: 'ds1', client_id: A.id, client_name: A.name, stripe_subscription_id: 'sub_demo_1', status: 'active', items: [{ productId: 'web-premium', name: 'Web Premium', quantity: 1, unitAmountCents: 7900 }], monthly_net_cents: 7900, current_period_end: '2027-01-01T00:00:00Z', cancel_at: null, livemode: false, created_at: '2026-08-01T00:00:00Z' },
  { id: 'ds2', client_id: B.id, client_name: B.name, stripe_subscription_id: 'sub_demo_2', status: 'past_due', items: [{ productId: 'web-essential', name: 'Web Essential', quantity: 1, unitAmountCents: 3900 }, { productId: 'addon-local-seo', name: 'SEO local', quantity: 1, unitAmountCents: 4900 }], monthly_net_cents: 8800, current_period_end: '2026-12-05T00:00:00Z', cancel_at: null, livemode: false, created_at: '2026-06-05T00:00:00Z' },
  { id: 'ds3', client_id: C.id, client_name: C.name, stripe_subscription_id: 'sub_demo_3', status: 'active', items: [{ productId: 'web-signature', name: 'Web Signature', quantity: 1, unitAmountCents: 14900 }], monthly_net_cents: 14900, current_period_end: '2026-12-20T00:00:00Z', cancel_at: '2026-12-20T00:00:00Z', livemode: false, created_at: '2025-12-20T00:00:00Z' },
];

const inv = (id: string, c: typeof A, number: string, status: InvoiceStatus, net: number, issued: string, paid: string | null): AdminInvoice => ({
  id, client_id: c.id, client_name: c.name, number, status, net_cents: net, vat_cents: Math.round(net * 0.21), total_cents: net + Math.round(net * 0.21), hosted_url: null, issued_at: issued, paid_at: paid, livemode: false,
});

export const demoInvoices: AdminInvoice[] = [
  inv('di1', A, 'DEMO-1001', 'paid', 7900, '2026-10-01T08:00:00Z', '2026-10-01T08:03:00Z'),
  inv('di2', B, 'DEMO-1002', 'paid', 8800, '2026-10-05T08:00:00Z', '2026-10-05T08:02:00Z'),
  inv('di3', C, 'DEMO-1003', 'paid', 14900, '2026-10-20T08:00:00Z', '2026-10-20T08:01:00Z'),
  inv('di4', A, 'DEMO-1004', 'paid', 7900, '2026-11-01T08:00:00Z', '2026-11-01T08:04:00Z'),
  inv('di5', B, 'DEMO-1005', 'open', 8800, '2026-11-05T08:00:00Z', null),
  inv('di6', C, 'DEMO-1006', 'paid', 14900, '2026-11-20T08:00:00Z', '2026-11-20T08:02:00Z'),
  inv('di7', A, 'DEMO-1007', 'open', 7900, '2026-12-01T08:00:00Z', null),
];

export const demoExpenses: AdminExpense[] = [
  { id: 'de1', date: '2026-10-03', category: 'Programari', vendor: 'Proveïdor demo', description: 'Llicències (demo)', net_cents: 12000, vat_cents: 2520, recurring: true },
  { id: 'de2', date: '2026-11-03', category: 'Programari', vendor: 'Proveïdor demo', description: 'Llicències (demo)', net_cents: 12000, vat_cents: 2520, recurring: true },
  { id: 'de3', date: '2026-11-15', category: 'Allotjament', vendor: 'Allotjament demo', description: 'Servidors (demo)', net_cents: 4500, vat_cents: 945, recurring: true },
];

export const demoTickets: AdminTicket[] = [
  {
    id: 'dt1', client_id: A.id, client_name: A.name, type: 'change_request', title: 'Canviar el text de la portada (demo)', body: 'Sol·licitud fictícia.',
    status: 'in_progress', priority: 'normal', estimated_minutes: 45, created_at: '2026-11-20T09:00:00Z', updated_at: '2026-11-21T10:00:00Z',
    messages: [
      { id: 'dtm1', body: '::status::in_progress', internal: false, created_at: '2026-11-21T10:00:00Z', author_name: 'Equip demo', author_is_staff: true },
      { id: 'dtm2', body: 'Nota interna de prova (demo).', internal: true, created_at: '2026-11-21T10:02:00Z', author_name: 'Equip demo', author_is_staff: true },
    ],
  },
  {
    id: 'dt2', client_id: B.id, client_name: B.name, type: 'incident', title: 'El formulari no envia (demo)', body: 'Incidència fictícia.',
    status: 'open', priority: 'high', estimated_minutes: null, created_at: '2026-11-30T09:00:00Z', updated_at: '2026-11-30T09:00:00Z', messages: [],
  },
  {
    id: 'dt3', client_id: C.id, client_name: C.name, type: 'addon_request', title: 'Sol·licitud de servei: SEO local (demo)', body: '[addon-local-seo] —',
    status: 'open', priority: 'normal', estimated_minutes: null, created_at: '2026-11-28T09:00:00Z', updated_at: '2026-11-28T09:00:00Z', messages: [],
  },
];
