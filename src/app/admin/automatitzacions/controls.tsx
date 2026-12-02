'use client';

import { useActionState, useId } from 'react';
import { Button } from '@/components/admin/ui';
import type { DryRunReport } from '@/lib/sales/automations';
import { runDryRun, toggleAutomation, type ActionState } from './actions';

export function SwitchForm({
  automationKey,
  field,
  value,
  label,
  disabled,
  needsConfirm,
}: {
  automationKey: string;
  field: 'enabled' | 'external_sending';
  value: boolean;
  label: string;
  disabled?: boolean;
  needsConfirm?: boolean;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(toggleAutomation, null);
  const id = useId();
  const turningOn = !value;
  return (
    <form action={action} className="space-y-1">
      <input type="hidden" name="key" value={automationKey} />
      <input type="hidden" name="field" value={field} />
      <input type="hidden" name="value" value={String(turningOn)} />
      <div className="flex items-center gap-2">
        <button
          type="submit"
          role="switch"
          aria-checked={value}
          aria-label={label}
          disabled={disabled || pending}
          className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            value ? 'border-transparent bg-success' : 'border-transparent bg-[#8494ab]'
          }`}
        >
          <span aria-hidden="true" className={`absolute top-0.5 size-4.5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_20_60/0.35)] transition-all ${value ? 'left-5.5' : 'left-0.5'}`} />
        </button>
        <span className="text-xs text-mist">{value ? 'Activat' : 'Desactivat'}</span>
      </div>
      {needsConfirm && turningOn && !disabled ? (
        <label htmlFor={`${id}-c`} className="flex items-start gap-1.5 text-[11px] leading-tight text-mist">
          <input id={`${id}-c`} type="checkbox" name="confirm" className="mt-0.5 accent-electric" />
          Proves validades
        </label>
      ) : null}
      {state ? (
        <p role="status" className={`text-[11px] ${state.ok ? 'text-success' : 'text-warning'}`}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

const REASON: Record<string, string> = {
  automation_disabled: 'automatització desactivada',
  external_sending_off: 'enviament extern desactivat',
  channel_not_configured: 'falten credencials',
  channel_not_supported: 'canal no permès',
  no_consent: 'sense consentiment',
  no_recipient: 'sense destinatari',
};

export function DryRunButton({ automationKey }: { automationKey: string }) {
  const [state, action, pending] = useActionState<DryRunReport | { error: string } | null, FormData>(runDryRun, null);
  return (
    <form action={action} className="space-y-1">
      <input type="hidden" name="key" value={automationKey} />
      <Button type="submit" variant="secondary" disabled={pending} className="min-h-8 whitespace-nowrap px-3 text-xs">
        {pending ? 'Provant…' : 'Prova en sec'}
      </Button>
      {state ? (
        <div role="status" className="max-w-56 text-[11px] leading-snug">
          {'error' in state ? (
            <p className="text-danger">{state.error}</p>
          ) : (
            <>
              <p className={state.wouldRun ? 'text-success' : 'text-warning'}>{state.wouldRun ? 'S’executaria.' : 'No s’executaria.'}</p>
              {state.missing.length ? <p className="text-mist">Falta: {state.missing.join(', ')}</p> : null}
              {state.missingOptional.length ? <p className="text-mist">Opcional no configurat: {state.missingOptional.join(', ')}</p> : null}
              {state.channels.map((c) => (
                <p key={c.channel} className="text-mist">
                  {c.channel}: {c.gate.allowed ? 'enviaria (amb consentiment)' : `bloquejat (${REASON[c.gate.reason] ?? c.gate.reason})`}
                </p>
              ))}
            </>
          )}
        </div>
      ) : null}
    </form>
  );
}
