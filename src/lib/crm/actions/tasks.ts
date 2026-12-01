'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertStaffWrite } from '@/lib/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ActionState } from '../action-state';
import { assertDb, formObject, runAction, uuid } from '../action-utils';
import { localDateTimeToIso } from '../format';
import { PRIORITIES, TASK_STATUSES } from '../types';

async function db() {
  const s = await createSupabaseServerClient();
  if (!s) throw new Error('Supabase no està configurat.');
  return s;
}

const createSchema = z.object({
  title: z.string({ message: 'Escriu el títol de la tasca.' }).min(2, 'El títol és massa curt.').max(200),
  description: z.string().max(5000).optional(),
  dueAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, 'Data no vàlida').optional(),
  priority: z.enum(PRIORITIES).default('normal'),
  assignedTo: uuid.optional(),
  leadId: uuid.optional(),
  clientId: uuid.optional(),
  projectId: uuid.optional(),
});

export async function createTask(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    const user = await assertStaffWrite();
    const v = createSchema.parse(formObject(fd));
    const dueAt = v.dueAt ? localDateTimeToIso(v.dueAt) : null;
    const s = await db();
    assertDb(
      await s.from('tasks').insert({
        title: v.title,
        description: v.description ?? null,
        due_at: dueAt,
        priority: v.priority,
        assigned_to: v.assignedTo ?? null,
        lead_id: v.leadId ?? null,
        client_id: v.clientId ?? null,
        project_id: v.projectId ?? null,
        created_by: user.id,
      }),
      'crear la tasca',
    );
    revalidatePath('/admin', 'layout');
    return { ok: true, message: 'Tasca creada.' };
  });
}

const statusSchema = z.object({ taskId: uuid, status: z.enum(TASK_STATUSES) });

export async function setTaskStatus(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    await assertStaffWrite();
    const { taskId, status } = statusSchema.parse(formObject(fd));
    const s = await db();
    assertDb(await s.from('tasks').update({ status }).eq('id', taskId), 'actualitzar la tasca');
    revalidatePath('/admin', 'layout');
    return { ok: true, message: 'Tasca actualitzada.' };
  });
}
