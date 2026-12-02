import type { ComponentProps, ReactNode } from 'react';

/**
 * Small, dense UI kit for the private areas (admin + client portal) in the SKYTOP AERO light system.
 * Glass is used sparingly (stat tiles, shell chrome); data-dense surfaces are solid white for legibility.
 * All text colours are AA on white, canvas and the tinted badge fills.
 */

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

/** Solid white card surface used by panels, tables and boards. */
export const surfaceClass =
  'rounded-2xl border border-[rgb(10_26_58/0.08)] bg-white shadow-[0_1px_2px_rgb(0_40_100/0.05),0_14px_36px_-24px_rgb(0_60_140/0.28)]';

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="wdth-semi text-[1.75rem] leading-tight font-semibold tracking-tight text-ink sm:text-[2rem]">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-[0.95rem] text-ink-soft">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

export function Panel({ title, children, className, actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={cx(surfaceClass, className)}>
      {title ? (
        <div className="flex min-h-13 items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 className="text-[0.95rem] font-semibold tracking-tight text-ink">{title}</h2>
          {actions ? <div className="text-sm">{actions}</div> : null}
        </div>
      ) : null}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="glass glass-rim relative overflow-hidden rounded-2xl p-5">
      <span aria-hidden className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-[radial-gradient(closest-side,rgb(147_209_255/0.55),transparent)]" />
      <p className="relative text-[0.8rem] font-medium text-ink-soft">{label}</p>
      <p className="wdth-semi tabular relative mt-2 text-[2rem] leading-none font-semibold tracking-tight text-ink">{value}</p>
      {hint ? <p className="relative mt-2 text-xs leading-snug text-ink-faint">{hint}</p> : null}
    </div>
  );
}

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';
const tones: Record<Tone, string> = {
  neutral: 'bg-[#eef2f7] text-ink-soft ring-[rgb(10_26_58/0.1)]',
  info: 'bg-sky-100 text-electric-ink ring-[rgb(0_133_244/0.2)]',
  accent: 'bg-glacier text-cyan ring-[rgb(0_106_166/0.18)]',
  success: 'bg-[#e3f5ec] text-success ring-[rgb(15_122_85/0.2)]',
  warning: 'bg-[#fdf0dc] text-warning ring-[rgb(154_88_0/0.2)]',
  danger: 'bg-[#fde8e8] text-danger ring-[rgb(192_38_45/0.2)]',
};
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset', tones[tone])}>
      <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-80" />
      {children}
    </span>
  );
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
const btn: Record<BtnVariant, string> = {
  primary: 'bg-action text-white shadow-[0_1px_0_rgb(255_255_255/0.25)_inset,0_6px_16px_-8px_rgb(0_112_224/0.7)] hover:bg-action-hover',
  secondary: 'border border-[rgb(10_26_58/0.16)] bg-white text-ink shadow-[0_1px_2px_rgb(0_40_100/0.06)] hover:border-electric/50 hover:bg-sky-50',
  ghost: 'text-ink-soft hover:bg-sky-50 hover:text-ink',
  danger: 'border border-danger/40 bg-white text-danger hover:bg-[#fde8e8]',
};
const btnBase =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-[background-color,border-color,color,box-shadow] duration-200';
export function Button({ variant = 'primary', className, ...props }: ComponentProps<'button'> & { variant?: BtnVariant }) {
  return <button {...props} className={cx(btnBase, 'disabled:cursor-not-allowed disabled:opacity-50', btn[variant], className)} />;
}
export const buttonClass = (variant: BtnVariant = 'primary') => cx(btnBase, btn[variant]);

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-ink-faint">{hint}</span> : null}
    </label>
  );
}
/** Inputs: white fill, 3:1 border (WCAG 1.4.11), soft sky focus ring. */
export const inputClass =
  'w-full rounded-xl border border-[#8494ab] bg-white px-3 py-2 text-sm text-ink shadow-[inset_0_1px_2px_rgb(10_26_58/0.05)] transition-[border-color,box-shadow] placeholder:text-ink-faint hover:border-ink-faint focus:border-action focus:ring-4 focus:ring-sky-200/70 focus:outline-none disabled:bg-canvas disabled:text-ink-faint';

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className={cx(surfaceClass, 'max-h-[calc(100dvh-6rem)] overflow-auto')} tabIndex={0} role="region" aria-label="Taula">
      <table className="w-full min-w-[640px] text-left text-sm text-ink">
        <thead className="text-[0.72rem] tracking-[0.04em] text-ink-soft uppercase">
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className="sticky top-0 z-10 border-b border-line bg-[#f4f8fc]/95 px-4 py-3 font-semibold whitespace-nowrap backdrop-blur-sm">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line [&>tr]:transition-colors [&>tr:hover]:bg-sky-50/80">{children}</tbody>
      </table>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-sky-300 bg-[linear-gradient(180deg,rgb(238_247_255/0.9),rgb(255_255_255/0.7))] px-6 py-10 text-center">
      <span aria-hidden className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-white text-electric shadow-[0_6px_18px_-8px_rgb(0_60_140/0.45)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 18a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 9.5a3.75 3.75 0 0 1 .5 7.47V18H7Z" />
        </svg>
      </span>
      <p className="font-semibold text-ink">{title}</p>
      {children ? <div className="mx-auto mt-2 max-w-md text-sm text-ink-soft">{children}</div> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** Tinted inline notice (status messages, demo banner, alerts). */
export const noticeClass: Record<'info' | 'success' | 'warning' | 'danger', string> = {
  info: 'rounded-xl border border-electric/25 bg-sky-50 text-electric-ink',
  success: 'rounded-xl border border-success/25 bg-[#e3f5ec] text-success',
  warning: 'rounded-xl border border-warning/25 bg-[#fff6e6] text-warning',
  danger: 'rounded-xl border border-danger/25 bg-[#fde8e8] text-danger',
};

export function DemoBanner({ children }: { children?: ReactNode }) {
  return (
    <div role="status" className={cx(noticeClass.warning, 'mb-6 flex items-center gap-2.5 px-4 py-2.5 text-sm')}>
      <span aria-hidden className="relative flex h-2 w-2 shrink-0">
        <span className="absolute inset-0 rounded-full bg-warning/70" />
      </span>
      <span>{children ?? 'Mode demostració: dades fictícies. Supabase encara no està connectat.'}</span>
    </div>
  );
}
