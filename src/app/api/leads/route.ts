import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { features } from '@/lib/env';
import { quoteItemInput } from '@/lib/pricing/engine';
import { adminDb, isEnabled, logRun } from '@/lib/sales/automations';
import { clientIp, hashIp } from '@/lib/sales/evidence';
import { notifyHuman } from '@/lib/sales/notify';
import { createProposalForLead, recomputeQuote, sendProposalById } from '@/lib/sales/proposals';
import { qualifyLeadById } from '@/lib/sales/qualification';
import { SlidingWindowLimiter } from '@/lib/sales/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 60;

/** Version of the consent texts shown in the configurator. Bump when the wording changes. */
const CONSENT_TEXT_VERSION = 'configurator-2026-12-01';
const limiter = new SlidingWindowLimiter(5, 10 * 60_000);
const DB_LIMIT_PER_HOUR = 10;

const body = z.object({
  locale: z.enum(['ca', 'es']),
  contact: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.email().max(200),
    phone: z.string().trim().max(30).regex(/^[+\d\s().-]*$/).optional().or(z.literal('')),
    company: z.string().trim().max(160).optional().or(z.literal('')),
    website: z.string().trim().max(300).optional().or(z.literal('')),
  }),
  answers: z.record(z.string().max(60), z.unknown()).refine((a) => JSON.stringify(a).length <= 20_000, 'answers_too_large'),
  items: z.array(quoteItemInput).max(20),
  consents: z.object({
    privacy: z.literal(true),
    commercialEmail: z.boolean(),
    whatsapp: z.boolean(),
  }),
  booking: z
    .object({
      preferredSlots: z.array(z.string().max(80)).max(5),
      channel: z.enum(['video', 'phone', 'in_person']),
    })
    .optional(),
  website_analysis: z.record(z.string(), z.unknown()).refine((a) => JSON.stringify(a).length <= 50_000, 'analysis_too_large').optional(),
  honeypot: z.string().max(0),
});
export type LeadRequest = z.infer<typeof body>;

const salt = () => process.env.EVIDENCE_HASH_SALT || 'skytopdigital-evidence-v1';

export async function POST(req: Request) {
  const raw = await req.json().catch(() => null);
  // Honeypot filled → pretend success so bots learn nothing.
  if (raw && typeof raw === 'object' && typeof (raw as { honeypot?: unknown }).honeypot === 'string' && (raw as { honeypot: string }).honeypot.length > 0) {
    return NextResponse.json({ ok: true });
  }
  const parsed = body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'invalid', issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), code: i.code })) }, { status: 400 });
  }
  const data = parsed.data;
  const ipHash = hashIp(clientIp(req.headers), salt()) ?? 'unknown';
  const rl = limiter.hit(ipHash);
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } });

  // Always recompute on the server; the browser total is only a preview.
  const quote = await recomputeQuote(data.items);

  const formspreeUrl = process.env.LEADS_FORMSPREE_URL;
  if (!features.supabaseAdmin && formspreeUrl) {
    try {
      const delivery = await fetch(formspreeUrl, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(10_000),
        redirect: 'error',
        body: JSON.stringify({
          ...data.contact,
          locale: data.locale,
          entry: data.answers.entry,
          referenceProject: data.answers.referenceProject,
          creativeStyles: Array.isArray(data.answers.creativeStyles) ? data.answers.creativeStyles.join(', ') : undefined,
          plans: quote.lines.map((line) => line.name[data.locale]).join(', '),
          monthlyNetEuros: (quote.netCents / 100).toFixed(2),
          answers: JSON.stringify(data.answers),
          privacyConsent: data.consents.privacy,
          commercialEmailConsent: data.consents.commercialEmail,
          whatsappConsent: data.consents.whatsapp,
        }),
      });
      if (delivery.ok) return NextResponse.json({ ok: true });
      console.error('[leads] Formspree rejected the request', delivery.status);
    } catch {
      console.error('[leads] Formspree delivery failed');
    }
    return NextResponse.json({ ok: false, error: 'delivery_failed' }, { status: 502 });
  }

  // Test environment (no database): nothing is stored or sent. The response says what the server
  // received and recomputed, so the request can be checked end to end from the preview.
  if (!features.supabaseAdmin) {
    return NextResponse.json({
      ok: true,
      demo: true,
      received: {
        locale: data.locale,
        contact: { name: data.contact.name, email: data.contact.email, company: data.contact.company || null },
        answers: data.answers,
        items: data.items,
        consents: data.consents,
        quote: { lines: quote.lines.map((l) => ({ productId: l.productId, monthlyCents: l.monthlyCents, minTermMonths: l.minTermMonths })), netCents: quote.netCents },
      },
    });
  }

  const db = adminDb();
  // DB-backed sliding window (works across serverless instances): privacy consents per IP hash.
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await db.from('consents').select('id', { count: 'exact', head: true }).eq('ip_hash', ipHash).eq('purpose', 'privacy').gte('created_at', since);
  if ((count ?? 0) >= DB_LIMIT_PER_HOUR) return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 });

  if (!(await isEnabled('lead_capture'))) {
    return NextResponse.json({ ok: false, error: 'disabled' }, { status: 503 });
  }

  const c = data.contact;
  const { data: lead, error } = await db
    .from('leads')
    .insert({
      contact_name: c.name,
      email: c.email.toLowerCase(),
      phone: c.phone || null,
      company: c.company || null,
      website: c.website || null,
      locale: data.locale,
      source: 'configurator',
      needs: data.answers,
      quote,
      monthly_estimate_cents: quote.netCents,
      budget_monthly_cents: typeof data.answers.budgetMonthlyCents === 'number' ? Math.round(data.answers.budgetMonthlyCents) : null,
    })
    .select('id')
    .single();
  if (error || !lead) {
    console.error('[leads] insert failed', error?.message);
    return NextResponse.json({ ok: false, error: 'server' }, { status: 500 });
  }
  const leadId: string = lead.id;

  const consentRows = [
    { purpose: 'privacy', granted: true },
    { purpose: 'commercial_email', granted: data.consents.commercialEmail },
    { purpose: 'whatsapp', granted: data.consents.whatsapp },
    ...(data.website_analysis ? [{ purpose: 'website_analysis', granted: true }] : []),
  ].map((r) => ({ ...r, lead_id: leadId, text_version: CONSENT_TEXT_VERSION, ip_hash: ipHash }));
  await Promise.all([
    db.from('consents').insert(consentRows),
    db.from('configurator_sessions').insert({
      lead_id: leadId,
      locale: data.locale,
      answers: data.answers,
      website_analysis: data.website_analysis ?? null,
      quote,
    }),
    data.booking
      ? db.from('bookings').insert({ lead_id: leadId, preferred_slots: data.booking.preferredSlots, channel: data.booking.channel })
      : Promise.resolve(),
  ]);
  await logRun('lead_capture', 'success', { leadId, output: { items: quote.lines.length, netCents: quote.netCents } });

  // Proposal first (the visitor gets the link right away); qualification and notifications after the response.
  let proposalToken: string | undefined;
  let proposalId: string | undefined;
  if (quote.lines.length && (await isEnabled('proposal_generation'))) {
    try {
      const ref = await createProposalForLead(leadId, { items: quote.input.items });
      proposalToken = ref.token;
      proposalId = ref.id;
    } catch (e) {
      console.error('[leads] proposal generation failed', e);
    }
  }

  after(async () => {
    try {
      if (await isEnabled('lead_qualification')) await qualifyLeadById(leadId);
      if (proposalId && (await isEnabled('proposal_email'))) await sendProposalById(proposalId, 'email');
      if (data.booking) {
        await notifyHuman({
          leadId,
          title: `Reunió sol·licitada: ${c.company || c.name}`,
          detail: `Franges preferides: ${data.booking.preferredSlots.join(', ') || '—'} (${data.booking.channel}). Confirma-la i registra-la a l’admin.`,
          reason: 'booking_requested',
        });
      } else {
        await db.from('tasks').insert({
          title: `Contactar lead nou: ${c.company || c.name}`,
          description: `Sol·licitud des del configurador (${quote.lines.map((l) => l.name.ca).join(', ') || 'sense serveis'}).`,
          priority: 'normal',
          lead_id: leadId,
          due_at: new Date(Date.now() + 2 * 86_400_000).toISOString(),
        });
      }
    } catch (e) {
      console.error('[leads] post-capture automations failed', e);
    }
  });

  return NextResponse.json({ ok: true, leadId, proposalToken });
}
