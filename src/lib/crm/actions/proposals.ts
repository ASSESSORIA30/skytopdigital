'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertStaffWrite } from '@/lib/admin-guard';
import { sendProposal } from '@/lib/sales';
import type { ActionState } from '../action-state';
import { formObject, readableError, runAction, uuid } from '../action-utils';

const sendSchema = z.object({ proposalId: uuid, channel: z.enum(['email', 'whatsapp']) });
const channelName = { email: 'correu', whatsapp: 'WhatsApp' } as const;

export async function sendProposalAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return runAction(async () => {
    const user = await assertStaffWrite();
    const { proposalId, channel } = sendSchema.parse(formObject(fd));
    try {
      const r = await sendProposal(proposalId, channel, user.id);
      revalidatePath(`/admin/propostes/${proposalId}`);
      revalidatePath('/admin/propostes');
      const reason = r.reason ? ` Motiu: ${r.reason}` : '';
      if (r.status === 'sent') return { ok: true, message: `Enviada per ${channelName[channel]} (estat: sent).${reason}` };
      if (r.status === 'dry_run') return { ok: true, message: `Simulació: no s'ha enviat res per ${channelName[channel]} (estat: dry_run).${reason}` };
      return { ok: false, message: `Enviament bloquejat per ${channelName[channel]} (estat: blocked).${reason}` };
    } catch (e) {
      return { ok: false, message: `No s'ha pogut enviar la proposta: ${readableError(e)}` };
    }
  });
}
