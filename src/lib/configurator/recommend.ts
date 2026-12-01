import type { QuoteInput } from '@/lib/pricing/engine';
import type { Answers } from './model';

/**
 * Deterministic recommendation rules. Transparent on purpose: every recommendation carries a reason
 * key the UI translates. The AI advisor can suggest changes, but its suggestions go through the same
 * catalog + pricing engine.
 */
export type ReasonKey =
  | 'web_base'
  | 'web_premium_goals'
  | 'web_signature_brand'
  | 'crm_contacts'
  | 'crm_team'
  | 'automation_processes'
  | 'ai_web_support'
  | 'ai_whatsapp_support'
  | 'software_custom'
  | 'language_addon';

export interface Recommendation {
  items: QuoteInput['items'];
  reasons: { productId: string; reason: ReasonKey }[];
  opportunities: OpportunityKey[];
}

export type OpportunityKey =
  | 'auto_lead_capture'
  | 'auto_quotes_pdf'
  | 'auto_invoice_reminders'
  | 'auto_booking'
  | 'auto_support_triage'
  | 'auto_weekly_report'
  | 'auto_document_requests'
  | 'auto_internal_notifications';

const OPP_BY_PROCESS: Record<string, OpportunityKey> = {
  contacts: 'auto_lead_capture',
  quotes: 'auto_quotes_pdf',
  invoicing: 'auto_invoice_reminders',
  bookings: 'auto_booking',
  support: 'auto_support_triage',
  reports: 'auto_weekly_report',
  documents: 'auto_document_requests',
  internal_comms: 'auto_internal_notifications',
};

export function recommend(a: Answers): Recommendation {
  const items: QuoteInput['items'] = [];
  const reasons: Recommendation['reasons'] = [];
  const add = (productId: string, reason: ReasonKey, units?: Record<string, number>) => {
    if (items.some((i) => i.productId === productId)) return;
    items.push(units ? { productId, units } : { productId });
    reasons.push({ productId, reason });
  };
  const goals = new Set(a.goals);
  const procs = new Set(a.processes);
  const bigTeam = a.teamSize === '6-20' || a.teamSize === '21-50' || a.teamSize === '50+';

  // Web: every business starts with the web layer.
  if (goals.has('brand')) add('web-signature', 'web_signature_brand');
  else if (goals.has('leads') || goals.has('sell_online') || bigTeam) add('web-premium', 'web_premium_goals');
  else add('web-essential', 'web_base');

  // CRM
  if (procs.has('contacts') || procs.has('quotes') || goals.has('organise')) {
    const users = a.teamSize === '1' ? 1 : a.teamSize === '2-5' ? 3 : a.teamSize === '6-20' ? 8 : a.teamSize === '21-50' ? 20 : 3;
    add('crm', bigTeam ? 'crm_team' : 'crm_contacts', { users: Math.max(3, users) });
  }

  // Automations: one workflow per repetitive process (capped), excluding what the AI agent covers.
  const autoProcs = [...procs].filter((p) => p !== 'support');
  if (autoProcs.length || goals.has('save_time')) {
    add('automation', 'automation_processes', { workflows: Math.min(Math.max(autoProcs.length, 1), 5) });
  }

  // AI agents
  if (goals.has('support_24h') || procs.has('support')) {
    add('ai-web-agent', 'ai_web_support');
    if (a.sector === 'hospitality' || a.sector === 'retail' || a.sector === 'health') add('ai-whatsapp-agent', 'ai_whatsapp_support');
  }

  // Custom software for complex internal processes in bigger teams.
  if (bigTeam && (procs.has('documents') || procs.has('internal_comms')) && procs.size >= 4) add('software', 'software_custom');

  const opportunities = [...procs].map((p) => OPP_BY_PROCESS[p]).filter((x): x is OpportunityKey => Boolean(x));
  return { items, reasons, opportunities };
}
