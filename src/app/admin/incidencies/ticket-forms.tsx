'use client';
import { useActionState } from 'react';
import { FormMessage, SelectField, SubmitButton, TextField } from '@/app/[locale]/area-client/_components/form';
import { replyAsStaff, updateTicket, type TicketActionState } from './actions';

const initial: TicketActionState = { status: 'idle' };

export function StaffReplyForm({ ticketId, disabled }: { ticketId: string; disabled?: boolean }) {
  const [state, action] = useActionState(replyAsStaff, initial);
  return (
    <form action={action} className="space-y-3" noValidate key={state.nonce}>
      <input type="hidden" name="ticketId" value={ticketId} />
      {state.message ? <FormMessage tone={state.status === 'error' ? 'error' : 'success'}>{state.message}</FormMessage> : null}
      <TextField label="Missatge" name="body" multiline required maxLength={5000} error={state.fieldErrors?.body} disabled={disabled} />
      <label className="flex min-h-6 items-center gap-2 text-sm">
        <input type="checkbox" name="internal" className="size-5" disabled={disabled} />
        Nota interna (el client no la veu)
      </label>
      <label className="flex min-h-6 items-center gap-2 text-sm">
        <input type="checkbox" name="waitClient" className="size-5" disabled={disabled} />
        Marcar com a «esperant el client» (només respostes públiques)
      </label>
      <SubmitButton pendingLabel="Enviant…" disabled={disabled}>Enviar</SubmitButton>
    </form>
  );
}

export function TicketUpdateForm({
  ticketId,
  status,
  priority,
  estimatedMinutes,
  statusOptions,
  priorityOptions,
  disabled,
}: {
  ticketId: string;
  status: string;
  priority: string;
  estimatedMinutes: number | null;
  statusOptions: [string, string][];
  priorityOptions: [string, string][];
  disabled?: boolean;
}) {
  const [state, action] = useActionState(updateTicket, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="ticketId" value={ticketId} />
      {state.message ? <FormMessage tone={state.status === 'error' ? 'error' : 'success'}>{state.message}</FormMessage> : null}
      <SelectField label="Estat" name="status" defaultValue={status} disabled={disabled}>
        {statusOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </SelectField>
      <SelectField label="Prioritat" name="priority" defaultValue={priority} disabled={disabled}>
        {priorityOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </SelectField>
      <TextField
        label="Estimació (minuts)"
        hint="Temps previst per resoldre-la. Deixa-ho en blanc si encara no se sap."
        name="estimatedMinutes"
        inputMode="numeric"
        defaultValue={estimatedMinutes ?? ''}
        error={state.fieldErrors?.estimatedMinutes}
        disabled={disabled}
      />
      <SubmitButton pendingLabel="Desant…" disabled={disabled}>Desar</SubmitButton>
    </form>
  );
}
