'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertStaffWrite } from '@/lib/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface TicketActionState { status: 'idle' | 'success' | 'error'; message?: string; fieldErrors?: Record<string, string>; nonce?: number }

async function staffDb() {
  const user = await assertStaffWrite();
  const db = await createSupabaseServerClient();
  if (!db) throw new Error('Supabase no està configurat.');
  return { user, db };
}

const replyInput = z.object({
  ticketId: z.string().uuid(),
  body: z
    .string()
    .trim()
    .min(2, 'Escriu una resposta.')
    .max(5000, 'Màxim 5.000 caràcters.')
    .refine((v) => !v.startsWith('::'), 'El missatge no pot començar amb «::».'),
  internal: z.literal('on').optional(),
  waitClient: z.literal('on').optional(),
});

/** Public reply (visible to the client) or internal note (staff only, hidden by RLS). */
export async function replyAsStaff(_prev: TicketActionState, form: FormData): Promise<TicketActionState> {
  try {
    const { user, db } = await staffDb();
    const parsed = replyInput.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { status: 'error', message: 'Revisa el missatge.', fieldErrors: { body: parsed.error.issues[0]?.message ?? 'No vàlid.' } };
    const internal = parsed.data.internal === 'on';
    const { error } = await db.from('ticket_messages').insert({ ticket_id: parsed.data.ticketId, author_id: user.id, body: parsed.data.body, internal });
    if (error) return { status: 'error', message: 'No s’ha pogut desar el missatge.' };
    if (!internal && parsed.data.waitClient === 'on') await changeStatus(db, user.id, parsed.data.ticketId, 'waiting_client');
    else await db.from('tickets').update({ updated_at: new Date().toISOString() }).eq('id', parsed.data.ticketId);
    revalidatePath(`/admin/incidencies/${parsed.data.ticketId}`);
    return { status: 'success', message: internal ? 'Nota interna desada.' : 'Resposta enviada al client.', nonce: Date.now() };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'Error' };
  }
}

const STATUSES = ['open', 'in_progress', 'waiting_client', 'resolved', 'closed'] as const;
const updateInput = z.object({
  ticketId: z.string().uuid(),
  status: z.enum(STATUSES),
  priority: z.enum(['low', 'normal', 'high', 'urgent']),
  estimatedMinutes: z
    .string()
    .trim()
    .regex(/^\d{0,5}$/, 'Indica els minuts amb un nombre enter.')
    .transform((v) => (v === '' ? null : Number(v)))
    .refine((v) => v === null || v <= 20000, 'Màxim 20.000 minuts.'),
});

async function changeStatus(db: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>, userId: string, ticketId: string, status: (typeof STATUSES)[number]) {
  const { data: current } = await db.from('tickets').select('status').eq('id', ticketId).single();
  if (!current || current.status === status) return;
  await db.from('tickets').update({ status }).eq('id', ticketId);
  // Status history visible to the client: a public marker message, rendered as "Canvi d'estat".
  await db.from('ticket_messages').insert({ ticket_id: ticketId, author_id: userId, body: `::status::${status}`, internal: false });
}

export async function updateTicket(_prev: TicketActionState, form: FormData): Promise<TicketActionState> {
  try {
    const { user, db } = await staffDb();
    const parsed = updateInput.safeParse(Object.fromEntries(form));
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
      return { status: 'error', message: 'Revisa els camps marcats.', fieldErrors };
    }
    const { ticketId, status, priority, estimatedMinutes } = parsed.data;
    const { error } = await db.from('tickets').update({ priority, estimated_minutes: estimatedMinutes }).eq('id', ticketId);
    if (error) return { status: 'error', message: 'No s’ha pogut desar.' };
    await changeStatus(db, user.id, ticketId, status);
    revalidatePath(`/admin/incidencies/${ticketId}`);
    revalidatePath('/admin/incidencies');
    return { status: 'success', message: 'Sol·licitud actualitzada.', nonce: Date.now() };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'Error' };
  }
}
