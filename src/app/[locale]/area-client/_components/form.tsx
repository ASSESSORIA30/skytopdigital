'use client';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { Button, cx, inputClass } from '@/components/admin/ui';

/** Accessible field: visible label, hint and error linked through aria-describedby. */
export function TextField({
  label,
  hint,
  error,
  multiline,
  className,
  ...props
}: { label: string; hint?: string; error?: string; multiline?: boolean } & ComponentProps<'input'> & ComponentProps<'textarea'>) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  const shared = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    className: cx(inputClass, 'min-h-10', error && 'border-danger', className),
  } as const;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {props.required ? <span aria-hidden="true" className="text-mist"> *</span> : null}
      </label>
      {multiline ? <textarea rows={5} {...(props as ComponentProps<'textarea'>)} {...shared} /> : <input {...(props as ComponentProps<'input'>)} {...shared} />}
      {hint ? <p id={hintId} className="mt-1 text-xs text-ink-faint">{hint}</p> : null}
      {error ? <p id={errorId} className="mt-1 text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export function SelectField({ label, error, children, ...props }: { label: string; error?: string; children: ReactNode } & ComponentProps<'select'>) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      <select id={id} aria-invalid={error ? true : undefined} aria-describedby={errorId} className={cx(inputClass, 'min-h-10')} {...props}>
        {children}
      </select>
      {error ? <p id={errorId} className="mt-1 text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export function SubmitButton({ children, pendingLabel, ...props }: { children: ReactNode; pendingLabel: string } & ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-disabled={pending || undefined} {...props}>
      {pending ? pendingLabel : children}
    </Button>
  );
}

export function FormMessage({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={cx('rounded-xl border px-3 py-2 text-sm', tone === 'error' ? 'border-danger/25 bg-[#fde8e8] text-danger' : 'border-success/25 bg-[#e3f5ec] text-success')}>
      {children}
    </p>
  );
}
