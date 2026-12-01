'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertStaffWrite } from '@/lib/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createProposalFromLead, qualifyLead } from '@/lib/sales';
import type { ActionState } from '../action-state';
import { assertDb, formObject, readableError, runAction, uuid } from '../action-utils';
import { LEAD_STAGES } from '../types';

async function db() {
  const s = await createSupabaseServerClient();
  if (!s) throw new Error('Supabase no està configurat.');
  return s;
}

function refresh(leadId: string) {
  revalidatePath('/admin/leads');
  revalidatePath(`/admin/leads/${leadId}`);
  revalidatePath('/admin');
}

const stageSchema = z.object({
  leadId: uuid,
  stage: z.enum(LEAD_STAGES).refine((s) => s !== 'lost', { message: 'Per marcar-lo com a perdut cal indicar el motiu.' }),
});

export async function changeLeadStage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    await assertStaffWrite();
    const { leadId, stage } = stageSchema.parse(formObject(fd));
    const s = await db();
    assertDb(await s.from('leads').update({ stage, lost_reason: null }).eq('id', leadId), "canviar l'etapa");
    refresh(leadId);
    return { ok: true, message: 'Etapa actualitzada.' };
  });
}

const lostSchema = z.object({
  leadId: uuid,
  reason: z.string({ message: 'Indica el motiu.' }).min(3, 'El motiu ha de tenir almenys 3 caràcters.').max(500),
});

export async function markLeadLost(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    await assertStaffWrite();
    const { leadId, reason } = lostSchema.parse(formObject(fd));
    const s = await db();
    assertDb(await s.from('leads').update({ stage: 'lost', lost_reason: reason, needs_human: false }).eq('id', leadId), 'marcar-lo com a perdut');
    refresh(leadId);
    return { ok: true, message: 'Marcat com a perdut.' };
  });
}

const assignSchema = z.object({ leadId: uuid, assignedTo: uuid.optional() });

export async function assignLead(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    await assertStaffWrite();
    const { leadId, assignedTo } = assignSchema.parse(formObject(fd));
    const s = await db();
    assertDb(await s.from('leads').update({ assigned_to: assignedTo ?? null }).eq('id', leadId), 'assignar el contacte');
    refresh(leadId);
    return { ok: true, message: assignedTo ? 'Responsable assignat.' : 'Responsable retirat.' };
  });
}

const noteSchema = z.object({
  leadId: uuid,
  body: z.string({ message: 'Escriu la nota.' }).min(1).max(5000),
});

export async function addLeadNote(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    const user = await assertStaffWrite();
    const { leadId, body } = noteSchema.parse(formObject(fd));
    const s = await db();
    assertDb(
      await s.from('communications').insert({ lead_id: leadId, channel: 'note', direction: 'internal', body, status: 'logged', created_by: user.id }),
      'desar la nota',
    );
    refresh(leadId);
    return { ok: true, message: 'Nota desada.' };
  });
}

const idSchema = z.object({ leadId: uuid });

export async function resolveHumanAttention(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    await assertStaffWrite();
    const { leadId } = idSchema.parse(formObject(fd));
    const s = await db();
    assertDb(await s.from('leads').update({ needs_human: false }).eq('id', leadId), 'actualitzar el contacte');
    refresh(leadId);
    return { ok: true, message: 'Marcat com a atès.' };
  });
}

export async function generateProposal(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    const user = await assertStaffWrite();
    const { leadId } = idSchema.parse(formObject(fd));
    try {
      const ref = await createProposalFromLead(leadId, { actorId: user.id });
      refresh(leadId);
      revalidatePath('/admin/propostes');
      return { ok: true, message: `Proposta ${ref.number} creada com a esborrany.`, href: `/admin/propostes/${ref.id}`, hrefLabel: 'Obre la proposta' };
    } catch (e) {
      return { ok: false, message: `No s'ha pogut generar la proposta: ${readableError(e)}` };
    }
  });
}

export async function qualifyLeadWithAi(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    await assertStaffWrite();
    const { leadId } = idSchema.parse(formObject(fd));
    try {
      const r = await qualifyLead(leadId);
      refresh(leadId);
      return { ok: true, message: `Puntuació ${r.score}/100. ${r.summary}` };
    } catch (e) {
      return { ok: false, message: `No s'ha pogut qualificar amb IA: ${readableError(e)}` };
    }
  });
}
