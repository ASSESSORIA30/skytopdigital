import type { ReactNode } from 'react';

/** Interior page header: daylight sky that fades into the canvas, with light editorial type. */
export function PageIntro({ eyebrow, title, lead, children }: { eyebrow?: ReactNode; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="relative isolate overflow-hidden pt-[calc(var(--header-h)+5rem)] pb-16 md:pb-24 md:pt-[calc(var(--header-h)+8rem)]">
      <div aria-hidden className="absolute inset-0 -z-20 bg-[radial-gradient(120%_90%_at_80%_0%,#bfe3ff_0%,#dcefff_35%,transparent_70%),linear-gradient(180deg,#e6f4ff,#f5f9fd)]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-transparent via-white/20 to-canvas" />
      <div className="container-site relative">
        {eyebrow ? <div className="mb-6 text-sm font-medium text-electric-ink">{eyebrow}</div> : null}
        <h1 className="max-w-5xl font-light tracking-[-0.04em] text-ink [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{title}</h1>
        {lead ? <div className="mt-7 max-w-[60ch] text-lg text-ink-soft md:text-xl">{lead}</div> : null}
        {children}
      </div>
    </header>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="max-w-[68ch] space-y-5 text-lg leading-relaxed text-ink-soft [&_h2]:pt-6 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-ink [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">{children}</div>;
}
