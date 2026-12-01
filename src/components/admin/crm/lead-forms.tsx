import { Field, inputClass } from '@/components/admin/ui';
import { addLeadNote, assignLead, changeLeadStage, generateProposal, markLeadLost, qualifyLeadWithAi, resolveHumanAttention } from '@/lib/crm/actions/leads';
import { stageLabel } from '@/lib/crm/labels';
import { FUNNEL_STAGES, type Lead, type StaffMember } from '@/lib/crm/types';
import { ActionForm } from './action-form';

/** Lead action forms (server components rendering the client `ActionForm`). */

export function StageForm({ lead, demo, compact = false }: { lead: Pick<Lead, 'id' | 'stage' | 'contact_name'>; demo: boolean; compact?: boolean }) {
  return (
    <ActionForm action={changeLeadStage} submitLabel={compact ? 'Mou' : 'Canvia l’etapa'} pendingLabel="…" variant="secondary" layout="inline" disabled={demo} demoNote={!compact}>
      <input type="hidden" name="leadId" value={lead.id} />
      <label className="block">
        <span className={compact ? 'sr-only' : 'mb-1 block text-sm font-medium text-ice'}>Etapa de {lead.contact_name}</span>
        <select name="stage" defaultValue={lead.stage === 'lost' ? 'new_contact' : lead.stage} className={`${inputClass} ${compact ? 'py-1 text-xs' : ''}`}>
          {FUNNEL_STAGES.map((s) => (
            <option key={s} value={s}>
              {stageLabel[s]}
              {s === lead.stage ? ' (actual)' : ''}
            </option>
          ))}
        </select>
      </label>
    </ActionForm>
  );
}

export function LostForm({ lead, demo }: { lead: Lead; demo: boolean }) {
  return (
    <ActionForm action={markLeadLost} submitLabel="Marca com a perdut" pendingLabel="Desant…" variant="danger" disabled={demo}>
      <input type="hidden" name="leadId" value={lead.id} />
      <Field label="Motiu de la pèrdua" hint="Obligatori. Ajuda a entendre per què no es tanquen vendes.">
        <textarea name="reason" required minLength={3} maxLength={500} rows={2} defaultValue={lead.lost_reason ?? ''} className={inputClass} />
      </Field>
    </ActionForm>
  );
}

export function AssignForm({ lead, staff, demo }: { lead: Lead; staff: StaffMember[]; demo: boolean }) {
  return (
    <ActionForm action={assignLead} submitLabel="Assigna" variant="secondary" layout="inline" disabled={demo}>
      <input type="hidden" name="leadId" value={lead.id} />
      <label className="block min-w-48">
        <span className="mb-1 block text-sm font-medium text-ice">Responsable</span>
        <select name="assignedTo" defaultValue={lead.assigned_to ?? ''} className={inputClass}>
          <option value="">Sense assignar</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name ?? 'Sense nom'}
            </option>
          ))}
        </select>
      </label>
    </ActionForm>
  );
}

export function NoteForm({ leadId, demo }: { leadId: string; demo: boolean }) {
  return (
    <ActionForm action={addLeadNote} submitLabel="Desa la nota" variant="secondary" disabled={demo} resetOnSuccess>
      <input type="hidden" name="leadId" value={leadId} />
      <Field label="Nota interna" hint="Només la veu l’equip. Es guarda a l’historial de comunicacions.">
        <textarea name="body" required maxLength={5000} rows={3} className={inputClass} />
      </Field>
    </ActionForm>
  );
}

export function LeadAiActions({ lead, demo }: { lead: Lead; demo: boolean }) {
  return (
    <div className="space-y-4">
      <ActionForm action={generateProposal} submitLabel="Genera proposta" pendingLabel="Generant…" disabled={demo}>
        <input type="hidden" name="leadId" value={lead.id} />
        <p className="text-sm text-mist">Crea una proposta en esborrany amb el pressupost recalculat amb les tarifes vigents.</p>
      </ActionForm>
      <ActionForm action={qualifyLeadWithAi} submitLabel="Qualifica amb IA" pendingLabel="Qualificant…" variant="secondary" disabled={demo}>
        <input type="hidden" name="leadId" value={lead.id} />
        <p className="text-sm text-mist">Actualitza la puntuació i el resum. La IA no envia res al client.</p>
      </ActionForm>
      {lead.needs_human ? (
        <ActionForm action={resolveHumanAttention} submitLabel="Marca com a atès" variant="ghost" disabled={demo}>
          <input type="hidden" name="leadId" value={lead.id} />
          <p className="text-sm text-warning">Aquest contacte ha demanat parlar amb una persona.</p>
        </ActionForm>
      ) : null}
    </div>
  );
}
