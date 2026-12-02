'use client';

import Link from 'next/link';
import { startTransition, useActionState, useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { Button, cx } from '@/components/admin/ui';
import type { ActionState } from '@/lib/crm/action-state';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

/**
 * Form wrapper for CRM server actions: shows pending state and the action's result in a live region.
 * In demo mode (`disabled`) every control is disabled and a note explains why.
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel = 'Desant…',
  variant = 'primary',
  disabled = false,
  resetOnSuccess = false,
  className,
  layout = 'stack',
  demoNote = true,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  children?: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  variant?: Variant;
  disabled?: boolean;
  resetOnSuccess?: boolean;
  className?: string;
  /** 'inline' puts the controls and the button on one row. */
  layout?: 'stack' | 'inline';
  /** Show the "disabled in demo mode" note (turn off for repeated compact forms). */
  demoNote?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the fields after a successful create (note, task…). Runs once per action result.
  useEffect(() => {
    if (resetOnSuccess && state?.ok) formRef.current?.reset();
  }, [state, resetOnSuccess]);

  // Submit manually so React does not reset the fields when the action fails (the user keeps what they typed).
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const fd = new FormData(form, submitter ?? undefined);
    startTransition(() => formAction(fd));
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className={className}>
      <fieldset disabled={disabled || pending} className="m-0 min-w-0 border-0 p-0">
        <div className={cx(layout === 'inline' ? 'flex flex-wrap items-end gap-2' : 'space-y-3')}>
          {children}
          <div>
            <Button type="submit" variant={variant} aria-disabled={disabled || pending}>
              {pending ? pendingLabel : submitLabel}
            </Button>
          </div>
        </div>
      </fieldset>
      <div aria-live="polite" role="status" className="text-sm">
        {disabled && demoNote ? <p className="mt-2 text-xs text-mist-600">Acció desactivada en mode demostració.</p> : null}
        {state ? (
          <p className={cx('mt-2', state.ok ? 'text-success' : 'text-danger')}>
            <span className="font-medium">{state.ok ? 'Fet: ' : 'Error: '}</span>
            {state.message}
            {state.href ? (
              <>
                {' '}
                <Link href={state.href} className="underline underline-offset-2 hover:text-electric-ink">
                  {state.hrefLabel ?? 'Obre'}
                </Link>
              </>
            ) : null}
          </p>
        ) : null}
      </div>
    </form>
  );
}
