import 'server-only';
import { env } from '@/lib/env';
import { adminDb, canSendExternally } from '../automations';
import type { SendContext } from './email';
import type { SendResult } from '../types';
import { normalizePhone } from '../phone';

export { normalizePhone };

/**
 * Meta WhatsApp Cloud API. Outside the 24 h customer-service window only pre-approved TEMPLATE
 * messages can be sent, so this module only sends templates.
 */
export interface WhatsAppTemplate {
  /** Recipient phone, any format; normalised to E.164 digits. */
  to: string;
  template: string;
  language: 'ca' | 'es';
  /** Body variables {{1}}, {{2}}… in order. */
  bodyParams: string[];
  /** Human-readable copy of what the template says, stored in `communications.body`. */
  preview: string;
}

const API_VERSION = process.env.WHATSAPP_API_VERSION || 'v21.0';

async function cloudApiSend(msg: WhatsAppTemplate, to: string): Promise<{ id: string }> {
  const res = await fetch(`https://graph.facebook.com/${API_VERSION}/${env.whatsappPhoneNumberId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.whatsappToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: msg.template,
        language: { code: msg.language },
        components: msg.bodyParams.length
          ? [{ type: 'body', parameters: msg.bodyParams.map((text) => ({ type: 'text', text: text.slice(0, 1000) })) }]
          : [],
      },
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
  const id = body.messages?.[0]?.id;
  if (!res.ok || !id) throw new Error(`WhatsApp ${res.status}: ${body.error?.message ?? 'error'}`);
  return { id };
}

/** Gated send. Every attempt is recorded in `communications` (sent / failed / blocked). */
export async function sendWhatsAppTemplate(msg: WhatsAppTemplate, ctx: SendContext): Promise<SendResult & { communicationId?: string }> {
  const to = normalizePhone(msg.to);
  const gate = await canSendExternally(ctx.key, 'whatsapp', ctx.leadId, { hasRecipient: Boolean(to) });
  const db = adminDb();
  const base = {
    lead_id: ctx.leadId,
    client_id: ctx.clientId ?? null,
    channel: 'whatsapp' as const,
    direction: 'outbound' as const,
    subject: `Plantilla: ${msg.template}`,
    body: msg.preview.slice(0, 4000),
    automation_key: ctx.key,
    created_by: ctx.actorId ?? null,
  };
  const meta = { ...ctx.meta, to: to ?? msg.to, template: msg.template, language: msg.language };
  if (!gate.allowed || !to) {
    const reason = gate.allowed ? 'no_recipient' : gate.reason;
    const { data } = await db.from('communications').insert({ ...base, status: 'blocked', meta: { ...meta, reason } }).select('id').single();
    return { status: 'blocked', reason, communicationId: data?.id };
  }
  try {
    const { id } = await cloudApiSend(msg, to);
    const { data } = await db
      .from('communications')
      .insert({ ...base, status: 'sent', external_id: id, meta: { ...meta, provider: 'meta_cloud_api' } })
      .select('id')
      .single();
    return { status: 'sent', communicationId: data?.id };
  } catch (e) {
    const reason = e instanceof Error ? e.message : 'send_failed';
    await db.from('communications').insert({ ...base, status: 'failed', meta: { ...meta, error: reason } });
    throw e;
  }
}
