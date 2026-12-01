'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertStaffWrite } from '@/lib/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ActionState } from '../action-state';
import { assertDb, formObject, runAction, uuid } from '../action-utils';
import { PROJECT_STATUSES } from '../types';

async function db() {
  const s = await createSupabaseServerClient();
  if (!s) throw new Error('Supabase no està configurat.');
  return s;
}

function refresh(projectId: string) {
  revalidatePath('/admin/projectes');
  revalidatePath(`/admin/projectes/${projectId}`);
}

const updateSchema = z.object({
  projectId: uuid,
  status: z.enum(PROJECT_STATUSES),
  progress: z.coerce.number().int('El progrés ha de ser un nombre enter.').min(0).max(100),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data no vàlida').optional(),
  clientVisibleNotes: z.string().max(5000).optional(),
});

export async function updateProject(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    await assertStaffWrite();
    const v = updateSchema.parse(formObject(fd));
    const s = await db();
    assertDb(
      await s
        .from('projects')
        .update({ status: v.status, progress: v.progress, due_date: v.dueDate ?? null, client_visible_notes: v.clientVisibleNotes ?? null })
        .eq('id', v.projectId),
      'actualitzar el projecte',
    );
    refresh(v.projectId);
    return { ok: true, message: 'Projecte actualitzat. Les notes visibles ja les pot llegir el client.' };
  });
}

const noteSchema = z.object({ projectId: uuid, body: z.string({ message: 'Escriu la nota.' }).min(1).max(5000) });

export async function addProjectNote(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    const user = await assertStaffWrite();
    const { projectId, body } = noteSchema.parse(formObject(fd));
    const s = await db();
    assertDb(await s.from('project_notes').insert({ project_id: projectId, author_id: user.id, body }), 'desar la nota');
    refresh(projectId);
    return { ok: true, message: 'Nota interna desada.' };
  });
}

const milestoneSchema = z.object({
  projectId: uuid,
  title: z.string({ message: 'Escriu el títol de la fita.' }).min(2).max(200),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data no vàlida').optional(),
  sort: z.coerce.number().int().min(0).max(1000).default(0),
});

export async function addMilestone(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    await assertStaffWrite();
    const v = milestoneSchema.parse(formObject(fd));
    const s = await db();
    assertDb(
      await s.from('project_milestones').insert({ project_id: v.projectId, title: v.title, due_date: v.dueDate ?? null, sort: v.sort }),
      'crear la fita',
    );
    refresh(v.projectId);
    return { ok: true, message: 'Fita afegida.' };
  });
}

const toggleSchema = z.object({ projectId: uuid, milestoneId: uuid, done: z.enum(['1', '0']) });

export async function toggleMilestone(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    await assertStaffWrite();
    const v = toggleSchema.parse(formObject(fd));
    const s = await db();
    assertDb(
      await s
        .from('project_milestones')
        .update({ done_at: v.done === '1' ? new Date().toISOString() : null })
        .eq('id', v.milestoneId)
        .eq('project_id', v.projectId),
      'actualitzar la fita',
    );
    refresh(v.projectId);
    return { ok: true, message: v.done === '1' ? 'Fita completada.' : 'Fita reoberta.' };
  });
}
