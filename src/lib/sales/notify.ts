import 'server-only';
import { env } from '@/lib/env';
import { SITE_URL } from '@/i18n/urls';
import { adminDb, isEnabled, logRun } from './automations';
import { emailLayout, sendEmail } from './channels/email';

export interface HandoffInput {
  leadId?: string | null;
  proposalId?: string | null;
  clientId?: string | null;
  title: string;
  detail: string;
  priority?: 'high' | 'urgent';
  /** Short machine reason, stored in the run log. */
  reason: string;
}

/**
 * Hands a situation over to a person. Always creates a high-priority task and flags the lead
 * (`needs_human`); additionally emails SALES_NOTIFY_EMAIL when the email channel is allowed.
 * If `human_handoff` is switched off, only the task is created (a person must still see it).
 */
export async function notifyHuman(input: HandoffInput): Promise<{ taskId: string | null; email: string }> {
  const db = adminDb();
  const { data: task, error } = await db
    .from('tasks')
    .insert({
      title: input.title.slice(0, 200),
      description: input.detail.slice(0, 4000),
      priority: input.priority ?? 'high',
      status: 'todo',
      lead_id: input.leadId ?? null,
      client_id: input.clientId ?? null,
      due_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    })
    .select('id')
    .single();
  if (error) console.error('[notify] task insert failed', error.message);
  if (input.leadId) await db.from('leads').update({ needs_human: true }).eq('id', input.leadId);

  let email = 'skipped';
  const enabled = await isEnabled('human_handoff');
  if (enabled) {
    if (!env.salesNotifyEmail) {
      email = 'no_recipient';
    } else {
      const link = input.leadId ? `${SITE_URL}/admin/leads/${input.leadId}` : `${SITE_URL}/admin/tasques`;
      const { html, text } = emailLayout({
        lang: 'ca',
        title: input.title,
        paragraphs: [input.detail],
        cta: { label: 'Obrir a l’admin', href: link },
        footer: 'Avís intern automàtic de SkyTopDigital.',
      });
      try {
        const r = await sendEmail(
          { to: env.salesNotifyEmail, subject: `[Cal intervenció] ${input.title}`, html, text },
          { key: 'human_handoff', leadId: null, meta: { leadId: input.leadId ?? null, proposalId: input.proposalId ?? null } },
        );
        email = r.status === 'blocked' ? `blocked:${r.reason}` : r.status;
      } catch (e) {
        email = `failed:${e instanceof Error ? e.message : 'error'}`;
      }
    }
  }
  await logRun('human_handoff', enabled ? 'success' : 'skipped', {
    leadId: input.leadId,
    proposalId: input.proposalId,
    input: { reason: input.reason },
    output: { taskId: task?.id ?? null, email },
  });
  return { taskId: task?.id ?? null, email };
}
