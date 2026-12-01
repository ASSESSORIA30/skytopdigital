'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertStaffWrite } from '@/lib/admin-guard';
import { isDemoMode } from '@/lib/demo';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AUTOMATION_KEYS, automationDef, dryRunAutomation, requirementMet, type AutomationKey, type DryRunReport } from '@/lib/sales/automations';

const toggleInput = z.object({
  key: z.enum(AUTOMATION_KEYS as [AutomationKey, ...AutomationKey[]]),
  field: z.enum(['enabled', 'external_sending']),
  value: z.enum(['true', 'false']),
});

export type ActionState = { ok: boolean; message: string } | null;

/** Flips one switch. Uses the admin's own session (RLS: admin_all on automation_settings), never the service role. */
export async function toggleAutomation(_prev: ActionState, form: FormData): Promise<ActionState> {
  try {
    const user = await assertStaffWrite({ adminOnly: true });
    const parsed = toggleInput.parse(Object.fromEntries(form));
    const value = parsed.value === 'true';
    const def = automationDef(parsed.key);
    if (parsed.field === 'external_sending' && value) {
      if (def.channels.length === 0) return { ok: false, message: 'Aquesta automatització no envia res a l’exterior.' };
      const missing = def.channels.filter((c) => !requirementMet(c));
      if (missing.length === def.channels.length) {
        return { ok: false, message: `No es pot activar l’enviament: falten credencials (${missing.join(', ')}).` };
      }
      if (form.get('confirm') !== 'on') return { ok: false, message: 'Marca la confirmació que les proves s’han validat abans d’activar l’enviament extern.' };
    }
    const db = await createSupabaseServerClient();
    if (!db) throw new Error('Supabase no configurat');
    const { error } = await db
      .from('automation_settings')
      .update({ [parsed.field]: value, updated_by: user.id })
      .eq('key', parsed.key);
    if (error) throw new Error(error.message);
    revalidatePath('/admin/automatitzacions');
    return { ok: true, message: `${def.label}: ${parsed.field === 'enabled' ? 'automatització' : 'enviament extern'} ${value ? 'activat' : 'desactivat'}.` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Error' };
  }
}

export async function runDryRun(_prev: DryRunReport | { error: string } | null, form: FormData): Promise<DryRunReport | { error: string }> {
  try {
    // The dry run never writes business data, so it is also available in demo mode (nothing is logged there).
    if (!isDemoMode) await assertStaffWrite({ adminOnly: true });
    const key = z.enum(AUTOMATION_KEYS as [AutomationKey, ...AutomationKey[]]).parse(form.get('key'));
    const report = await dryRunAutomation(key);
    revalidatePath('/admin/automatitzacions');
    return report;
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Error' };
  }
}
