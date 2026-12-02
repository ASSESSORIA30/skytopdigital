'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { solutionGroups, solutions, type Solution, type SolutionGroup } from '@/content/solutions';
import { BrowserWindow, ChatScreen, DashCard, MiniSite, Phone, Toast, cx } from '@/components/aero/mockups';

const GROUPS: SolutionGroup[] = ['web', 'software', 'ai', 'growth'];

/** A small living composition per solution kind, shown in the glass preview window. */
function Preview({ s, locale }: { s: Solution; locale: Locale }) {
  const demo = locale === 'ca' ? 'Demo' : 'Demo';
  switch (s.demo) {
    case 'web-studio':
      return (
        <BrowserWindow url="studio.demo" className="w-full">
          <MiniSite headline={s.name[locale]} />
        </BrowserWindow>
      );
    case 'shop':
      return (
        <BrowserWindow url="botiga.demo" className="w-full">
          <div className="grid aspect-[16/10] grid-cols-3 gap-3 bg-white p-4">
            {['#dcefff', '#bfe3ff', '#e6f4fb', '#93d1ff', '#eef7ff', '#bfe3ff'].map((c, i) => (
              <div key={i} className="aero-pop rounded-xl p-2" style={{ background: c, animationDelay: `${i * 0.08}s` }}>
                <div className="aspect-square rounded-lg bg-white/70" />
                <div className="mt-1.5 h-1.5 w-2/3 rounded bg-ink/20" />
                <div className="mt-1 h-1.5 w-1/3 rounded bg-action/60" />
              </div>
            ))}
          </div>
        </BrowserWindow>
      );
    case 'ai-agent':
    case 'whatsapp':
    case 'receptionist':
      return (
        <div className="flex items-end justify-center gap-4">
          <Phone className="w-52">
            <ChatScreen
              name={s.name[locale]}
              demo={demo}
              messages={
                locale === 'ca'
                  ? [{ me: true, text: 'Teniu hora dijous?' }, { me: false, text: 'Sí: a les 10 h o a les 17 h. Quina et va millor?' }]
                  : [{ me: true, text: '¿Tenéis hora el jueves?' }, { me: false, text: 'Sí: a las 10 h o a las 17 h. ¿Cuál te va mejor?' }]
              }
              typing="…"
            />
          </Phone>
        </div>
      );
    case 'automation':
    case 'document-ai':
    case 'bookings':
      return (
        <div className="relative mx-auto h-72 w-full max-w-md">
          <div className="glass glass-rim absolute left-0 top-4 w-56 rounded-2xl p-4">
            <p className="text-xs font-semibold text-ink">{s.name[locale]}</p>
            {['1', '2', '3'].map((n, i) => (
              <div key={n} className="aero-pop mt-3 flex items-center gap-2" style={{ animationDelay: `${0.2 + i * 0.35}s` }}>
                <span className="grid h-6 w-6 place-items-center rounded-full bg-sky-100 text-[10px] font-semibold text-electric-ink">{n}</span>
                <span className="h-2 flex-1 rounded-full bg-linear-to-r from-electric/60 to-sky-200" />
              </div>
            ))}
          </div>
          <Toast className="absolute bottom-6 right-0" title={locale === 'ca' ? 'Fet automàticament' : 'Hecho automáticamente'} sub={locale === 'ca' ? 'Sense intervenció manual' : 'Sin intervención manual'} />
        </div>
      );
    default:
      return (
        <div className="relative mx-auto h-72 w-full max-w-md">
          <DashCard className="absolute left-0 top-0 w-64" title={s.name[locale]} label={locale === 'ca' ? 'Activitat' : 'Actividad'} value="42" demo={demo} />
          <div className="glass glass-rim absolute bottom-0 right-0 w-56 rounded-2xl p-4">
            {[70, 45, 85, 30].map((w, i) => (
              <div key={i} className="mt-2 first:mt-0">
                <div className="h-2 rounded-full bg-sky-100">
                  <div className="aero-pop h-2 rounded-full bg-action/80" style={{ width: `${w}%`, animationDelay: `${i * 0.15}s` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      );
  }
}

/**
 * Editorial index of the 14 solutions. Hover or focus a row and the glass window on the right
 * changes to a live preview of that solution (on phones the preview appears under the open row).
 */
export function SolutionsExplorer() {
  const locale = useLocale() as Locale;
  const t = useTranslations('home.solutions');
  const [active, setActive] = useState(solutions[0]!.id);
  const current = solutions.find((s) => s.id === active) ?? solutions[0]!;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
      <div>
        {GROUPS.map((g) => (
          <section key={g} aria-labelledby={`sg-${g}`} className="mb-10 last:mb-0">
            <h3 id={`sg-${g}`} className="mb-2 text-sm font-medium text-electric-ink">{solutionGroups[g][locale]}</h3>
            <ul className="border-t border-line">
              {solutions.filter((s) => s.group === g).map((s) => {
                const on = s.id === active;
                return (
                  <li key={s.id} className="border-b border-line">
                    <button
                      type="button"
                      onPointerEnter={() => setActive(s.id)}
                      onFocus={() => setActive(s.id)}
                      onClick={() => setActive(s.id)}
                      aria-expanded={on}
                      aria-controls={`sol-${s.id}`}
                      className="group flex w-full items-baseline justify-between gap-4 py-4 text-left"
                    >
                      <span className={cx('text-2xl tracking-tight transition-[font-weight,color] duration-300 md:text-[1.75rem]', on ? 'font-semibold text-navy' : 'font-light text-ink group-hover:text-navy')}>
                        {s.name[locale]}
                      </span>
                      <span aria-hidden className={cx('h-2.5 w-2.5 shrink-0 rounded-full transition-colors', on ? 'bg-action' : 'bg-sky-200')} />
                    </button>
                    <div id={`sol-${s.id}`} hidden={!on} className="pb-5">
                      <p className="max-w-[52ch] text-ink-soft">{s.pitch[locale]}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Link href={{ pathname: '/configurador', query: { s: s.id } }} className="rounded-full bg-action px-4 py-2 text-sm font-medium text-white hover:bg-action-hover">
                          {t('configure')}<span className="sr-only">: {s.name[locale]}</span>
                        </Link>
                        {s.demo ? (
                          <Link href={{ pathname: '/lab/[demo]', params: { demo: s.demo } }} className="glass-soft rounded-full px-4 py-2 text-sm font-medium text-ink hover:bg-white">
                            {t('demo')}<span className="sr-only">: {s.name[locale]}</span>
                          </Link>
                        ) : null}
                      </div>
                      <div className="mt-6 lg:hidden" aria-hidden>
                        <Preview s={s} locale={locale} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <div aria-hidden className="hidden lg:block">
        <div className="sticky top-28">
          <div className="sky-backdrop relative overflow-hidden rounded-[2.2rem] p-10 shadow-[var(--shadow-float)]">
            <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-white/10 to-white/50" />
            <div key={current.id} className="aero-pop relative flex min-h-[26rem] items-center justify-center">
              <Preview s={current} locale={locale} />
            </div>
            <p className="relative mt-6 text-center text-sm font-medium text-ink-soft">{current.name[locale]}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
