'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { assertStaffWrite } from '@/lib/admin-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface ExpenseState { status: 'idle' | 'success' | 'error'; error?: string; fieldErrors?: Record<string, string>; nonce?: number }

/** "1.234,56", "1234.56" or "1234" → cents. */
const euros = (msg: string) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      const normalised = v.replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
      const n = Number(normalised || '0');
      if (!Number.isFinite(n) || n < 0 || n > 10_000_000) {
        ctx.addIssue({ code: 'custom', message: msg });
        return z.NEVER;
      }
      return Math.round(n * 100);
    });

const expenseInput = z.object({
  id: z.union([z.string().uuid(), z.literal('')]).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Indica una data vàlida.'),
  category: z.string().trim().min(2, 'Indica una categoria.').max(60, 'Categoria massa llarga.'),
  vendor: z.string().trim().max(120, 'Massa llarg.').optional(),
  description: z.string().trim().max(500, 'Massa llarg.').optional(),
  net: euros('Import no vàlid.'),
  vat: euros('IVA no vàlid.'),
  recurring: z.literal('on').optional(),
});

export async function saveExpense(_prev: ExpenseState, form: FormData): Promise<ExpenseState> {
  let user;
  try {
    user = await assertStaffWrite({ adminOnly: true });
  } catch (e) {
    return { status: 'error', error: e instanceof Error ? e.message : 'No autoritzat' };
  }
  const parsed = expenseInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { status: 'error', error: 'Revisa els camps marcats.', fieldErrors };
  }
  const { id, date, category, vendor, description, net, vat, recurring } = parsed.data;
  if (net <= 0) return { status: 'error', error: 'Revisa els camps marcats.', fieldErrors: { net: 'L’import ha de ser més gran que zero.' } };
  const db = await createSupabaseServerClient();
  if (!db) return { status: 'error', error: 'Supabase no està configurat.' };
  const row = { date, category, vendor: vendor || null, description: description || null, net_cents: net, vat_cents: vat, recurring: recurring === 'on' };
  const { error } = id ? await db.from('expenses').update(row).eq('id', id) : await db.from('expenses').insert({ ...row, created_by: user.id });
  if (error) return { status: 'error', error: 'No s’ha pogut desar la despesa.' };
  revalidatePath('/admin/finances');
  if (id) redirect('/admin/finances?saved=1');
  return { status: 'success', nonce: Date.now() };
}

export async function deleteExpense(form: FormData) {
  await assertStaffWrite({ adminOnly: true });
  const id = z.string().uuid().parse(form.get('id'));
  const db = await createSupabaseServerClient();
  if (db) await db.from('expenses').delete().eq('id', id);
  revalidatePath('/admin/finances');
  redirect('/admin/finances');
}
