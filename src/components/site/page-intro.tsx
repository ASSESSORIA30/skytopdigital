import type { ReactNode } from 'react';

/** BLUEPRINT header for interior pages: grid paper, measurement line, wide display type. */
export function PageIntro({ eyebrow, title, lead, children }: { eyebrow?: ReactNode; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="blueprint relative overflow-hidden border-b border-line pt-[calc(var(--header-h)+4rem)] pb-16 md:pb-24 md:pt-[calc(var(--header-h)+7rem)]">
      <div aria-hidden className="absolute inset-0 bg-linear-to-b from-night-900/0 via-night-900/40 to-night-900" />
      <div className="container-site relative">
        {eyebrow ? <div className="mb-6 text-sm text-cyan">{eyebrow}</div> : null}
        <h1 className="wdth-expanded max-w-6xl font-bold tracking-[-0.02em] [font-size:var(--text-headline)] [line-height:var(--text-headline--line-height)]">{title}</h1>
        {lead ? <div className="mt-8 max-w-[62ch] text-lg text-mist md:text-xl">{lead}</div> : null}
        {children}
      </div>
    </header>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="max-w-[68ch] space-y-5 text-lg leading-relaxed text-mist [&_h2]:wdth-semi [&_h2]:pt-6 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-ice [&_strong]:text-ice [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">{children}</div>;
}
