import 'server-only';
import { z } from 'zod';
import { loadCatalog } from '@/lib/catalog/load';
import { computeQuote, formatEuros, quoteInput, type Quote, type QuoteInput } from '@/lib/pricing/engine';
import { absoluteUrl } from '@/i18n/urls';
import { adminDb, isEnabled, logRun } from './automations';
import { emailLayout, sendEmail } from './channels/email';
import { sendWhatsAppTemplate } from './channels/whatsapp';
import { buildAcceptanceEvidence, looksLikeTaxId } from './evidence';
import { notifyHuman } from './notify';
import type { ProposalRef, SendResult } from './types';

export type Locale = 'ca' | 'es';
/** Stored snapshot: the computed quote plus the exact input that produced it. */
export type QuoteSnapshot = Quote & { input: QuoteInput };

export const PROPOSAL_VALID_DAYS = 30;
export const TOKEN_RE = /^[a-f0-9]{32,64}$/;

export function proposalUrl(token: string, locale: Locale) {
  return absoluteUrl({ pathname: '/proposta/[token]', params: { token } }, locale);
}

export function formatProposalNumber(year: number, n: number) {
  return `STD-${year}-${String(n).padStart(4, '0')}`;
}

/** Recomputes a quote on the server from the catalog. The ONLY way amounts enter a proposal. */
export async function recomputeQuote(items: QuoteInput['items'], discountCode?: string): Promise<QuoteSnapshot> {
  const catalog = await loadCatalog();
  const input = quoteInput.parse({ items, discountCode });
  return { ...computeQuote(input, catalog), input };
}

type Db = ReturnType<typeof adminDb>;

/**
 * Next proposal number. Uses the `next_proposal_number()` SQL function when it exists (wraps
 * `proposal_number_seq`); otherwise derives it from the highest number of the year. Inserts retry
 * on unique conflicts, so the fallback stays safe under concurrency.
 */
async function candidateNumber(db: Db, year: number, bump: number): Promise<string> {
  const rpc = await db.rpc('next_proposal_number');
  if (!rpc.error && typeof rpc.data === 'string') return rpc.data;
  const { data } = await db
    .from('proposals')
    .select('number')
    .like('number', `STD-${year}-%`)
    .order('number', { ascending: false })
    .limit(1);
  const last = Number(data?.[0]?.number?.split('-')[2] ?? 0);
  return formatProposalNumber(year, (Number.isFinite(last) ? last : 0) + 1 + bump);
}

function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + days);
  return x.toISOString().slice(0, 10);
}

export async function createProposalForLead(
  leadId: string,
  opts: { items?: QuoteInput['items']; validDays?: number; actorId?: string } = {},
): Promise<ProposalRef> {
  const db = adminDb();
  const { data: lead, error } = await db.from('leads').select('*').eq('id', leadId).single();
  if (error || !lead) throw new Error('Lead no trobat');
  const locale: Locale = lead.locale === 'es' ? 'es' : 'ca';
  const storedItems = (lead.quote as QuoteSnapshot | null)?.input?.items;
  const items = opts.items ?? storedItems ?? [];
  if (!items.length) throw new Error('El lead no té serveis seleccionats');

  const quote = await recomputeQuote(items);
  if (!quote.lines.length) throw new Error('Cap servei vàlid al pressupost');
  const now = new Date();
  const who = lead.company || lead.contact_name;
  const qualification = lead.qualification as { summary?: string } | null;
  const row = {
    lead_id: leadId,
    client_id: lead.client_id,
    status: 'draft' as const,
    locale,
    title: locale === 'es' ? `Propuesta para ${who}` : `Proposta per a ${who}`,
    summary: qualification?.summary ?? null,
    quote,
    catalog_version: quote.catalogVersion,
    monthly_net_cents: quote.netCents,
    min_term_months: quote.minTermMonths,
    valid_until: addDays(now, Math.min(Math.max(opts.validDays ?? PROPOSAL_VALID_DAYS, 1), 90)),
    created_by: opts.actorId ?? null,
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    const number = await candidateNumber(db, now.getUTCFullYear(), attempt);
    const { data, error: insErr } = await db.from('proposals').insert({ ...row, number }).select('id, number, public_token').single();
    if (!insErr && data) {
      await db.from('proposal_events').insert({ proposal_id: data.id, type: 'created', meta: { actorId: opts.actorId ?? null } });
      await db.from('leads').update({ quote, monthly_estimate_cents: quote.netCents }).eq('id', leadId);
      await logRun('proposal_generation', 'success', { leadId, proposalId: data.id, output: { number: data.number, netCents: quote.netCents } });
      return { id: data.id, number: data.number, token: data.public_token };
    }
    if (insErr?.code !== '23505') {
      await logRun('proposal_generation', 'error', { leadId, error: insErr?.message ?? 'insert_failed' });
      throw new Error(insErr?.message ?? 'No s’ha pogut crear la proposta');
    }
  }
  throw new Error('No s’ha pogut assignar un número de proposta');
}

// ---------------------------------------------------------------------------
// Public view
// ---------------------------------------------------------------------------

export interface PublicProposal {
  id: string;
  number: string;
  token: string;
  status: 'draft' | 'sent' | 'viewed' | 'accepted' | 'rejected' | 'expired';
  locale: Locale;
  title: string;
  summary: string | null;
  quote: QuoteSnapshot;
  catalogVersion: string;
  validUntil: string;
  expired: boolean;
  acceptedAt: string | null;
  acceptedName: string | null;
  createdAt: string;
  contact: { name: string; company: string | null; email: string | null; website: string | null };
}

/** Loads a proposal by its unguessable public token. Returns null for malformed/unknown tokens. */
export async function getProposalByToken(token: string): Promise<PublicProposal | null> {
  if (!TOKEN_RE.test(token)) return null;
  const db = adminDb();
  const { data: p } = await db
    .from('proposals')
    .select('id, number, public_token, status, locale, title, summary, quote, catalog_version, valid_until, accepted_at, accepted_name, created_at, lead_id')
    .eq('public_token', token)
    .maybeSingle();
  if (!p) return null;
  const { data: lead } = p.lead_id
    ? await db.from('leads').select('contact_name, company, email, website').eq('id', p.lead_id).maybeSingle()
    : { data: null };
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: p.id,
    number: p.number,
    token: p.public_token,
    status: p.status,
    locale: p.locale === 'es' ? 'es' : 'ca',
    title: p.title,
    summary: p.summary,
    quote: p.quote as QuoteSnapshot,
    catalogVersion: p.catalog_version,
    validUntil: p.valid_until,
    expired: p.status === 'expired' || (p.valid_until < today && p.status !== 'accepted'),
    acceptedAt: p.accepted_at,
    acceptedName: p.accepted_name,
    createdAt: p.created_at,
    contact: { name: lead?.contact_name ?? '', company: lead?.company ?? null, email: lead?.email ?? null, website: lead?.website ?? null },
  };
}

export async function recordProposalEvent(proposalId: string, type: 'viewed' | 'downloaded' | 'question', meta: Record<string, unknown> = {}) {
  const db = adminDb();
  await db.from('proposal_events').insert({ proposal_id: proposalId, type, meta });
}

/** Records a view. First view sets `first_viewed_at` and moves draft/sent → viewed. */
export async function recordProposalView(p: Pick<PublicProposal, 'id' | 'status'>, meta: { userAgent?: string | null }) {
  const db = adminDb();
  await recordProposalEvent(p.id, 'viewed', { ua: meta.userAgent?.slice(0, 200) ?? null });
  await db.from('proposals').update({ first_viewed_at: new Date().toISOString() }).eq('id', p.id).is('first_viewed_at', null);
  if (p.status === 'draft' || p.status === 'sent') {
    await db.from('proposals').update({ status: 'viewed' }).eq('id', p.id).in('status', ['draft', 'sent']);
  }
}

// ---------------------------------------------------------------------------
// Digital acceptance
// ---------------------------------------------------------------------------

export const acceptanceInput = z.object({
  name: z.string().trim().min(3).max(120),
  taxId: z.string().trim().min(5).max(20).refine(looksLikeTaxId, 'invalid_tax_id'),
  acceptConditions: z.literal(true),
  locale: z.enum(['ca', 'es']),
});
export type AcceptanceInput = z.infer<typeof acceptanceInput>;

export type AcceptResult =
  | { ok: true; acceptedAt: string; number: string }
  | { ok: false; error: 'not_found' | 'disabled' | 'already_accepted' | 'not_acceptable' | 'expired' | 'conflict' };

export async function acceptProposal(
  token: string,
  input: AcceptanceInput,
  req: { ip: string | null; userAgent: string | null; conditionsText: string },
): Promise<AcceptResult> {
  if (!(await isEnabled('proposal_acceptance'))) return { ok: false, error: 'disabled' };
  const p = await getProposalByToken(token);
  if (!p) return { ok: false, error: 'not_found' };
  if (p.status === 'accepted') return { ok: false, error: 'already_accepted' };
  if (p.status === 'rejected') return { ok: false, error: 'not_acceptable' };
  if (p.expired) return { ok: false, error: 'expired' };

  const db = adminDb();
  const salt = process.env.EVIDENCE_HASH_SALT;
  if (!salt) console.warn('[proposals] EVIDENCE_HASH_SALT not set: using a non-secret fallback salt');
  const evidence = buildAcceptanceEvidence({
    now: new Date(),
    name: input.name,
    taxId: input.taxId,
    conditionsText: req.conditionsText,
    proposalNumber: p.number,
    catalogVersion: p.catalogVersion,
    quote: p.quote,
    ip: req.ip,
    userAgent: req.userAgent,
    salt: salt || 'skytopdigital-evidence-v1',
    locale: input.locale,
  });

  // Conditional update: only one acceptance can win, and only from an open state.
  const { data: updated } = await db
    .from('proposals')
    .update({
      status: 'accepted',
      accepted_at: evidence.acceptedAt,
      accepted_name: evidence.name,
      accepted_tax_id: evidence.taxId,
      acceptance_evidence: evidence,
    })
    .eq('id', p.id)
    .in('status', ['draft', 'sent', 'viewed'])
    .select('id, lead_id, client_id, monthly_net_cents, min_term_months, title')
    .maybeSingle();
  if (!updated) return { ok: false, error: 'conflict' };

  await db.from('proposal_events').insert({ proposal_id: p.id, type: 'accepted', meta: { quoteHash: evidence.quoteHash } });
  if (updated.lead_id) await db.from('leads').update({ stage: 'accepted', interest: 'hot' }).eq('id', updated.lead_id);
  await db.from('outbox').insert({
    event_type: 'proposal.accepted',
    payload: { proposalId: p.id, number: p.number, leadId: updated.lead_id, monthlyNetCents: updated.monthly_net_cents, acceptedAt: evidence.acceptedAt },
  });
  await logRun('proposal_acceptance', 'success', { leadId: updated.lead_id, proposalId: p.id, output: { number: p.number, quoteHash: evidence.quoteHash } });

  await notifyHuman({
    leadId: updated.lead_id,
    proposalId: p.id,
    title: `Proposta ${p.number} acceptada per ${evidence.name}`,
    detail: `${p.contact.company ?? p.contact.name} ha acceptat la proposta digitalment (${formatEuros(p.quote.netCents, 'ca')}/mes + IVA, permanència ${p.quote.minTermMonths} mesos). Cal confirmar condicions finals i iniciar la contractació.`,
    priority: 'urgent',
    reason: 'proposal_accepted',
  });

  if (await isEnabled('contracting_kickoff')) {
    try {
      const out = await startContracting(p, updated, evidence.taxId);
      await logRun('contracting_kickoff', 'success', { leadId: updated.lead_id, proposalId: p.id, output: out });
    } catch (e) {
      await logRun('contracting_kickoff', 'error', { leadId: updated.lead_id, proposalId: p.id, error: e instanceof Error ? e.message : 'error' });
    }
  } else {
    await logRun('contracting_kickoff', 'skipped', { leadId: updated.lead_id, proposalId: p.id });
  }
  return { ok: true, acceptedAt: evidence.acceptedAt, number: p.number };
}

/** Client + draft contract + project in planning + kickoff task. */
async function startContracting(
  p: PublicProposal,
  row: { lead_id: string | null; client_id: string | null; monthly_net_cents: number; min_term_months: number; title: string },
  taxId: string,
) {
  const db = adminDb();
  let clientId = row.client_id;
  if (!clientId) {
    const { data: lead } = row.lead_id ? await db.from('leads').select('*').eq('id', row.lead_id).single() : { data: null };
    const { data: client, error } = await db
      .from('clients')
      .insert({
        name: lead?.company || lead?.contact_name || p.contact.name,
        tax_id: taxId,
        email: lead?.email ?? null,
        phone: lead?.phone ?? null,
        website: lead?.website ?? null,
      })
      .select('id')
      .single();
    if (error || !client) throw new Error(error?.message ?? 'client_insert_failed');
    clientId = client.id;
    await db.from('proposals').update({ client_id: clientId }).eq('id', p.id);
    if (row.lead_id) await db.from('leads').update({ client_id: clientId }).eq('id', row.lead_id);
  }
  const { data: contract, error: cErr } = await db
    .from('contracts')
    .insert({
      client_id: clientId,
      proposal_id: p.id,
      status: 'draft',
      title: `Contracte ${p.number}`,
      min_term_months: row.min_term_months,
      monthly_net_cents: row.monthly_net_cents,
    })
    .select('id')
    .single();
  if (cErr || !contract) throw new Error(cErr?.message ?? 'contract_insert_failed');
  const main = p.quote.lines[0];
  const { data: project, error: pErr } = await db
    .from('projects')
    .insert({
      client_id: clientId,
      contract_id: contract.id,
      name: `${p.contact.company ?? p.contact.name} · ${main?.name.ca ?? 'Projecte'}`,
      service: main?.productId ?? 'custom',
      status: 'planning',
    })
    .select('id')
    .single();
  if (pErr || !project) throw new Error(pErr?.message ?? 'project_insert_failed');
  await db.from('tasks').insert({
    title: `Reunió d’inici (kickoff) · ${p.number}`,
    description: `Revisar condicions finals, enviar contracte per signar, recollir accessos i continguts. Serveis: ${p.quote.lines.map((l) => l.name.ca).join(', ')}.`,
    priority: 'high',
    client_id: clientId,
    project_id: project.id,
    lead_id: row.lead_id,
    due_at: new Date(Date.now() + 2 * 86_400_000).toISOString(),
  });
  // TODO(stripe): create a Stripe Checkout session (test mode only, `features.stripe`) from the
  // accepted quote lines' `stripePriceId`s and email the link once `proposal_email` may send.
  return { clientId, contractId: contract.id, projectId: project.id };
}

// ---------------------------------------------------------------------------
// Sending
// ---------------------------------------------------------------------------

export async function sendProposalById(proposalId: string, channel: 'email' | 'whatsapp', actorId?: string): Promise<SendResult> {
  const db = adminDb();
  const { data: p } = await db.from('proposals').select('*').eq('id', proposalId).single();
  if (!p) throw new Error('Proposta no trobada');
  const { data: lead } = p.lead_id ? await db.from('leads').select('*').eq('id', p.lead_id).single() : { data: null };
  if (!lead) throw new Error('La proposta no té lead associat');
  const locale: Locale = p.locale === 'es' ? 'es' : 'ca';
  const link = proposalUrl(p.public_token, locale);
  const key = channel === 'email' ? 'proposal_email' : 'proposal_whatsapp';
  const firstName = String(lead.contact_name).split(' ')[0] ?? '';
  const quote = p.quote as QuoteSnapshot;

  let result: SendResult;
  if (channel === 'email') {
    const copy =
      locale === 'es'
        ? {
            subject: `Tu propuesta ${p.number} de SkyTopDigital`,
            title: `Hola ${firstName}, aquí tienes tu propuesta`,
            paragraphs: [
              `Hemos preparado la propuesta ${p.number} con los servicios que seleccionaste: ${formatEuros(quote.netCents, 'es')}/mes + IVA.`,
              `Es válida hasta el ${p.valid_until}. Puedes revisarla, descargarla en PDF y aceptarla en línea. Si algo no encaja, responde a este correo y lo ajustamos.`,
            ],
            cta: 'Ver la propuesta',
            footer: 'Recibes este correo porque pediste una propuesta en skytopdigital.com y aceptaste comunicaciones comerciales.',
          }
        : {
            subject: `La teva proposta ${p.number} de SkyTopDigital`,
            title: `Hola ${firstName}, aquí tens la teva proposta`,
            paragraphs: [
              `Hem preparat la proposta ${p.number} amb els serveis que vas seleccionar: ${formatEuros(quote.netCents, 'ca')}/mes + IVA.`,
              `És vàlida fins al ${p.valid_until}. La pots revisar, descarregar en PDF i acceptar en línia. Si alguna cosa no encaixa, respon aquest correu i l’ajustem.`,
            ],
            cta: 'Veure la proposta',
            footer: 'Reps aquest correu perquè vas demanar una proposta a skytopdigital.com i vas acceptar comunicacions comercials.',
          };
    const { html, text } = emailLayout({ lang: locale, title: copy.title, paragraphs: copy.paragraphs, cta: { label: copy.cta, href: link }, footer: copy.footer });
    result = await sendEmail({ to: lead.email, subject: copy.subject, html, text }, { key, leadId: lead.id, actorId, meta: { proposalId } });
  } else {
    result = await sendWhatsAppTemplate(
      {
        to: lead.phone ?? '',
        template: process.env.WHATSAPP_TEMPLATE_PROPOSAL || 'proposal_ready',
        language: locale,
        bodyParams: [firstName, p.number, link],
        preview: `${firstName} · ${p.number} · ${link}`,
      },
      { key, leadId: lead.id, actorId, meta: { proposalId } },
    );
  }

  if (result.status === 'sent') {
    const now = new Date().toISOString();
    await db.from('proposals').update({ status: 'sent', sent_at: p.sent_at ?? now }).eq('id', proposalId).eq('status', 'draft');
    await db.from('proposals').update({ sent_at: now }).eq('id', proposalId).is('sent_at', null);
    await db.from('proposal_events').insert({ proposal_id: proposalId, type: 'sent', meta: { channel } });
    if (['new_contact', 'qualified'].includes(lead.stage)) await db.from('leads').update({ stage: 'proposal_sent' }).eq('id', lead.id);
  }
  await logRun(key, result.status === 'sent' ? 'success' : 'skipped', { leadId: lead.id, proposalId, output: result });
  return result;
}
