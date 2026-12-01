import 'server-only';
import { formatEuros } from '@/lib/pricing/engine';
import { adminDb, getAutomationSettings, logRun } from './automations';
import { emailLayout, sendEmail } from './channels/email';
import { planFollowup, type FollowupPlan } from './followup-schedule';
import { notifyHuman } from './notify';
import { proposalUrl, type QuoteSnapshot } from './proposals';

export * from './followup-schedule';

export interface FollowupRunSummary {
  checked: number;
  expired: number;
  followups: { sent: number; blocked: number; failed: number };
  escalated: number;
  interestUpdated: number;
  skippedBecauseDisabled: boolean;
}

/**
 * Daily job. Applies `planFollowup` to every open proposal. Each part is gated by its own switch:
 * - proposal_followup: reminder emails (still subject to external sending + consent);
 * - interest_detection: updates `leads.interest` and escalates hot / silent leads to a person.
 * Expiry of past-due proposals always runs (it is bookkeeping, not an automation).
 */
export async function runFollowups(now = new Date()): Promise<FollowupRunSummary> {
  const settings = await getAutomationSettings();
  const followupOn = settings.proposal_followup.enabled;
  const interestOn = settings.interest_detection.enabled;
  const summary: FollowupRunSummary = {
    checked: 0,
    expired: 0,
    followups: { sent: 0, blocked: 0, failed: 0 },
    escalated: 0,
    interestUpdated: 0,
    skippedBecauseDisabled: !followupOn && !interestOn,
  };
  const db = adminDb();
  const { data: proposals } = await db
    .from('proposals')
    .select('id, number, public_token, status, locale, sent_at, first_viewed_at, valid_until, quote, lead_id')
    .in('status', ['draft', 'sent', 'viewed'])
    .limit(500);

  for (const p of proposals ?? []) {
    summary.checked++;
    const [{ data: events }, { data: comms }, { data: lead }] = await Promise.all([
      db.from('proposal_events').select('type, created_at').eq('proposal_id', p.id),
      p.lead_id
        ? db.from('communications').select('direction, automation_key, meta, created_at').eq('lead_id', p.lead_id)
        : Promise.resolve({ data: [] as { direction: string; automation_key: string | null; meta: Record<string, unknown>; created_at: string }[] }),
      p.lead_id ? db.from('leads').select('id, contact_name, email, needs_human, interest, stage').eq('id', p.lead_id).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    const attemptedSteps = (comms ?? [])
      .filter((c) => c.automation_key === 'proposal_followup' && c.meta?.proposalId === p.id)
      .map((c) => Number(c.meta?.step))
      .filter(Number.isFinite);
    const inbound = (comms ?? []).filter((c) => c.direction === 'inbound' && p.sent_at && c.created_at > p.sent_at).length;

    const plan: FollowupPlan = planFollowup({
      now,
      status: p.status,
      sentAt: p.sent_at,
      firstViewedAt: p.first_viewed_at,
      validUntil: p.valid_until,
      events: events ?? [],
      attemptedSteps,
      inboundRepliesSinceSent: inbound,
      alreadyEscalated: Boolean(lead?.needs_human),
    });

    if (plan.action === 'expire') {
      await db.from('proposals').update({ status: 'expired' }).eq('id', p.id).in('status', ['draft', 'sent', 'viewed']);
      summary.expired++;
      continue;
    }

    if (interestOn && lead && plan.interest !== 'unknown' && lead.interest !== plan.interest && p.sent_at) {
      await db.from('leads').update({ interest: plan.interest }).eq('id', lead.id);
      summary.interestUpdated++;
    }

    if (plan.action === 'escalate' && interestOn && lead) {
      await notifyHuman({
        leadId: lead.id,
        proposalId: p.id,
        title:
          plan.reason === 'hot_interest'
            ? `Interès alt a la proposta ${p.number}: truca ara`
            : `Proposta ${p.number} sense resposta: decidir seguiment`,
        detail:
          plan.reason === 'hot_interest'
            ? `${lead.contact_name} ha obert la proposta diverses vegades, l’ha descarregat o ha respost. És bon moment per contactar personalment.`
            : `${lead.contact_name} no ha obert la proposta després dels recordatoris. Decideix si cal trucar o tancar-la com a perduda.`,
        reason: `followup_${plan.reason}`,
      });
      await logRun('interest_detection', 'success', { leadId: lead.id, proposalId: p.id, output: plan });
      summary.escalated++;
    }

    if (plan.action === 'send_followup' && followupOn && lead) {
      const locale = p.locale === 'es' ? 'es' : 'ca';
      const link = proposalUrl(p.public_token, locale);
      const quote = p.quote as QuoteSnapshot;
      const first = String(lead.contact_name).split(' ')[0];
      const copy =
        locale === 'es'
          ? {
              subject: `¿Has podido ver la propuesta ${p.number}?`,
              title: `Hola ${first}`,
              paragraphs: [
                `Te escribimos por la propuesta ${p.number} (${formatEuros(quote.netCents, 'es')}/mes + IVA). Sigue disponible hasta el ${p.valid_until}.`,
                'Si tienes dudas o quieres ajustar algún servicio, responde a este correo y una persona del equipo te contestará.',
              ],
              cta: 'Ver la propuesta',
              footer: 'Si no quieres recibir más recordatorios, responde «baja» y no volveremos a escribirte.',
            }
          : {
              subject: `Has pogut veure la proposta ${p.number}?`,
              title: `Hola ${first}`,
              paragraphs: [
                `T’escrivim per la proposta ${p.number} (${formatEuros(quote.netCents, 'ca')}/mes + IVA). Continua disponible fins al ${p.valid_until}.`,
                'Si tens dubtes o vols ajustar algun servei, respon aquest correu i una persona de l’equip et contestarà.',
              ],
              cta: 'Veure la proposta',
              footer: 'Si no vols rebre més recordatoris, respon «baixa» i no et tornarem a escriure.',
            };
      const { html, text } = emailLayout({ lang: locale, title: copy.title, paragraphs: copy.paragraphs, cta: { label: copy.cta, href: link }, footer: copy.footer });
      try {
        const r = await sendEmail(
          { to: lead.email, subject: copy.subject, html, text },
          { key: 'proposal_followup', leadId: lead.id, meta: { proposalId: p.id, step: plan.step } },
        );
        if (r.status === 'sent') {
          summary.followups.sent++;
          await db.from('proposal_events').insert({ proposal_id: p.id, type: 'followup_sent', meta: { step: plan.step } });
        } else summary.followups.blocked++;
        await logRun('proposal_followup', r.status === 'sent' ? 'success' : 'skipped', { leadId: lead.id, proposalId: p.id, output: { step: plan.step, ...r } });
      } catch (e) {
        summary.followups.failed++;
        await logRun('proposal_followup', 'error', { leadId: lead.id, proposalId: p.id, error: e instanceof Error ? e.message : 'error' });
      }
    }
  }
  return summary;
}
