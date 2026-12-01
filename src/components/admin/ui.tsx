import type { ComponentProps, ReactNode } from 'react';

/** Small, dense UI kit for the private areas (admin + client portal). Blueprint style, no decoration. */

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div>
        <h1 className="wdth-semi text-3xl font-semibold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-mist">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

export function Panel({ title, children, className, actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={cx('rounded-lg border border-line bg-night-800/60', className)}>
      {title ? (
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-sm font-semibold text-ice">{title}</h2>
          {actions}
        </div>
      ) : null}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg border border-line bg-night-800/60 p-5">
      <p className="text-sm text-mist">{label}</p>
      <p className="wdth-semi tabular mt-2 text-3xl font-semibold">{value}</p>
      {hint ? <p className="mt-1 text-xs text-mist-600">{hint}</p> : null}
    </div>
  );
}

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';
const tones: Record<Tone, string> = {
  neutral: 'border-line-strong text-mist',
  info: 'border-electric/50 text-electric-400',
  accent: 'border-cyan/50 text-cyan',
  success: 'border-success/50 text-success',
  warning: 'border-warning/50 text-warning',
  danger: 'border-danger/50 text-danger',
};
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx('inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>;
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
const btn: Record<BtnVariant, string> = {
  primary: 'bg-action text-white hover:bg-action-hover',
  secondary: 'border border-line-strong text-ice hover:border-cyan hover:text-cyan',
  ghost: 'text-mist hover:text-ice',
  danger: 'border border-danger/50 text-danger hover:bg-danger/10',
};
export function Button({ variant = 'primary', className, ...props }: ComponentProps<'button'> & { variant?: BtnVariant }) {
  return (
    <button
      {...props}
      className={cx('inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50', btn[variant], className)}
    />
  );
}
export const buttonClass = (variant: BtnVariant = 'primary') =>
  cx('inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors', btn[variant]);

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ice">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-mist-600">{hint}</span> : null}
    </label>
  );
}
export const inputClass =
  'w-full rounded-md border border-line-strong bg-night-900 px-3 py-2 text-sm text-ice placeholder:text-mist-600 focus:border-cyan focus:outline-none';

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line" tabIndex={0} role="region" aria-label="Taula">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-night-800 text-xs text-mist">
          <tr>{head.map((h, i) => <th key={i} scope="col" className="px-4 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="blueprint-fine rounded-lg border border-dashed border-line-strong p-10 text-center">
      <p className="font-semibold">{title}</p>
      {children ? <div className="mx-auto mt-2 max-w-md text-sm text-mist">{children}</div> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function DemoBanner({ children }: { children?: ReactNode }) {
  return (
    <div role="status" className="mb-6 rounded-md border border-warning/40 bg-warning/5 px-4 py-2 text-sm text-warning">
      {children ?? 'Mode demostració: dades fictícies. Supabase encara no està connectat.'}
    </div>
  );
}
