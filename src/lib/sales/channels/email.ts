import 'server-only';
import { env } from '@/lib/env';
import { canSendExternally, adminDb, type AutomationKey } from '../automations';
import type { SendResult } from '../types';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

export interface SendContext {
  key: AutomationKey;
  /** null = internal notification to the sales team. */
  leadId: string | null;
  clientId?: string | null;
  actorId?: string | null;
  meta?: Record<string, unknown>;
}

/** Low-level Resend call (REST, no SDK). Do not call directly: use `sendEmail`, which applies the gate. */
async function resendSend(msg: EmailMessage): Promise<{ id: string }> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.resendApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.emailFrom,
      to: [msg.to],
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
      reply_to: msg.replyTo,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok || !body.id) throw new Error(`Resend ${res.status}: ${body.message ?? 'error'}`);
  return { id: body.id };
}

/**
 * Sends an email only if `canSendExternally` allows it. Every attempt is recorded in
 * `communications`: 'sent', 'failed', or 'blocked' (with the reason) when sending is not allowed.
 */
export async function sendEmail(msg: EmailMessage, ctx: SendContext): Promise<SendResult & { communicationId?: string }> {
  const gate = await canSendExternally(ctx.key, 'email', ctx.leadId, { hasRecipient: Boolean(msg.to) });
  const db = adminDb();
  const base = {
    lead_id: ctx.leadId,
    client_id: ctx.clientId ?? null,
    channel: 'email' as const,
    direction: ctx.leadId ? ('outbound' as const) : ('internal' as const),
    subject: msg.subject.slice(0, 300),
    body: msg.text.slice(0, 10_000),
    automation_key: ctx.key,
    created_by: ctx.actorId ?? null,
  };
  if (!gate.allowed) {
    const { data } = await db
      .from('communications')
      .insert({ ...base, status: 'blocked', meta: { ...ctx.meta, to: msg.to, reason: gate.reason } })
      .select('id')
      .single();
    return { status: 'blocked', reason: gate.reason, communicationId: data?.id };
  }
  try {
    const { id } = await resendSend(msg);
    const { data } = await db
      .from('communications')
      .insert({ ...base, status: 'sent', external_id: id, meta: { ...ctx.meta, to: msg.to, provider: 'resend' } })
      .select('id')
      .single();
    return { status: 'sent', communicationId: data?.id };
  } catch (e) {
    const reason = e instanceof Error ? e.message : 'send_failed';
    await db.from('communications').insert({ ...base, status: 'failed', meta: { ...ctx.meta, to: msg.to, error: reason } });
    throw e;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Minimal, accessible branded HTML wrapper (plain table layout for email clients). */
export function emailLayout(opts: { lang: 'ca' | 'es'; title: string; paragraphs: string[]; cta?: { label: string; href: string }; footer: string }) {
  const p = opts.paragraphs.map((t) => `<p style="margin:0 0 16px;line-height:1.55">${esc(t)}</p>`).join('');
  const cta = opts.cta
    ? `<p style="margin:24px 0"><a href="${esc(opts.cta.href)}" style="background:#0085f4;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600">${esc(opts.cta.label)}</a></p>`
    : '';
  const html = `<!doctype html><html lang="${opts.lang}"><head><meta charset="utf-8"><title>${esc(opts.title)}</title></head><body style="margin:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#0b1f4d"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;padding:32px"><tr><td><p style="margin:0 0 24px;font-weight:700;letter-spacing:.02em">SkyTopDigital</p><h1 style="font-size:20px;margin:0 0 16px">${esc(opts.title)}</h1>${p}${cta}<p style="margin:24px 0 0;font-size:12px;color:#7486ab">${esc(opts.footer)}</p></td></tr></table></td></tr></table></body></html>`;
  const text = [opts.title, '', ...opts.paragraphs, ...(opts.cta ? ['', `${opts.cta.label}: ${opts.cta.href}`] : []), '', opts.footer].join('\n');
  return { html, text };
}
