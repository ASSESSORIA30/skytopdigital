'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { Catalog, Product } from '@/lib/catalog/types';
import { computeQuote, formatEuros, type Quote, type QuoteInput } from '@/lib/pricing/engine';
import { recommend } from '@/lib/configurator/recommend';
import { budgetCeilingCents, budgets, goals, processes, sectors, teamSizes, timelines, type Answers } from '@/lib/configurator/model';
import { addSolution, removeSolution, WEB_PLAN_IDS } from '@/lib/configurator/solutions';
import { solutionById, solutionGroups, solutions, type SolutionGroup } from '@/content/solutions';
import { cx } from '@/components/aero/mockups';
import { CheckIcon } from '@/components/commerce/sky-stage';
import { SignalMeter, segmentColor, useRollingNumber } from '@/components/commerce/signal';
import { AdvisorChat } from './advisor-chat';

type Items = QuoteInput['items'];
type Analysis = { title?: string | null; findings: { key: string; severity: string; message: Record<Locale, string> }[]; aiSummary?: string | null } & Record<string, unknown>;

const STORAGE_KEY = 'std-configurator-v1';
const STEPS = ['business', 'processes', 'services', 'budget', 'send'] as const;
const WEB_IDS: string[] = [...WEB_PLAN_IDS];
const GROUPS = Object.keys(solutionGroups) as SolutionGroup[];

interface State {
  step: number;
  answers: Answers;
  items: Items;
  touchedItems: boolean;
  /** Solutions chosen in step 3 or from /configurador?s=<id>. Only steer `items`; never priced themselves. */
  solutions?: string[];
}
const initial: State = { step: 0, answers: { goals: [], processes: [] }, items: [], touchedItems: false, solutions: [] };

/* ------------------------------------------------------------------ small UI atoms */

function Chip({ checked, onChange, children, type = 'checkbox', name }: { checked: boolean; onChange: () => void; children: ReactNode; type?: 'checkbox' | 'radio'; name?: string }) {
  return (
    <label className="cursor-pointer">
      <input type={type} name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/60 px-4 text-[0.95rem] text-ink-soft ring-1 ring-ink/10 transition-[background-color,color,box-shadow,transform] duration-300 ease-[var(--ease-altitude)] hover:bg-white hover:text-ink peer-checked:-translate-y-px peer-checked:bg-action peer-checked:text-white peer-checked:shadow-[0_10px_24px_-12px_rgb(0_112_224/0.9)] peer-checked:ring-action peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action">
        {children}
      </span>
    </label>
  );
}

function Group({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="mt-10 first:mt-0">
      <legend className="text-lg font-semibold text-ink">{legend}</legend>
      {hint ? <p className="mt-1 text-sm text-ink-faint">{hint}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

const inputCls = 'w-full rounded-xl border-0 bg-white/85 px-4 py-3 text-ink ring-1 ring-ink/15 placeholder:text-ink-faint focus:ring-2 focus:ring-action focus:outline-none aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-danger';
const secondaryBtn = 'inline-flex min-h-11 items-center justify-center rounded-full bg-white/70 px-5 text-sm font-medium text-ink ring-1 ring-ink/10 transition-colors hover:bg-white hover:ring-action disabled:opacity-50';

/** Custom check indicator for sr-only checkboxes (the input stays the accessible control). */
function Tick({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full ring-1 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action', on ? 'bg-action text-white ring-action' : 'bg-white/90 text-transparent ring-ink/20')}>
      <CheckIcon className="h-3.5 w-3.5" />
    </span>
  );
}

/* ------------------------------------------------------------------ main */

export function Configurator({ catalog, bookingUrl, preselect, solution }: { catalog: Catalog; bookingUrl?: string; preselect?: string | string[]; solution?: string }) {
  const t = useTranslations('configurator');
  const tp = useTranslations('common.price');
  const locale = useLocale() as Locale;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [state, setState] = useState<State>(initial);
  const [hydrated, setHydrated] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const byId = useMemo(() => new Map(catalog.products.map((p) => [p.id, p])), [catalog]);
  const preselectKey = Array.isArray(preselect) ? preselect.join(',') : (preselect ?? '');

  // Restore autosaved answers, then merge optional preselections: ?p=<productId> (plans page, repeatable)
  // and ?s=<solutionId> (solutions index). Merging is idempotent, so reloading does not duplicate items.
  useEffect(() => {
    let next = initial;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) next = { ...initial, ...(JSON.parse(raw) as State) };
    } catch {}
    for (const id of preselectKey ? preselectKey.split(',') : []) {
      const p = byId.get(id);
      if (!p?.active || next.items.some((i) => i.productId === id)) continue;
      const items = WEB_IDS.includes(id) ? [...next.items.filter((i) => !WEB_IDS.includes(i.productId)), { productId: id }] : [...next.items, { productId: id }];
      next = { ...next, items, touchedItems: true };
    }
    const sol = solution ? solutionById(solution) : undefined;
    if (sol && sol.preselect.every((x) => byId.get(x.productId)?.active)) {
      next = { ...next, items: addSolution(next.items, sol), touchedItems: true, solutions: [...new Set([...(next.solutions ?? []), sol.id])] };
    }
    // Syncing from an external store (localStorage) after hydration is the intended use of an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(next);
    setNote(sol ? sol.id : null);
    setHydrated(true);
  }, [preselectKey, solution, byId]);
  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  const { answers, items, step } = state;
  const chosen = state.solutions ?? [];
  const rec = useMemo(() => recommend(answers), [answers]);
  const setAnswers = (patch: Partial<Answers>) => setState((s) => ({ ...s, answers: { ...s.answers, ...patch } }));
  const setItems = (fn: (items: Items) => Items) => setState((s) => ({ ...s, items: fn(s.items), touchedItems: true }));
  const toggleIn = <K extends 'goals' | 'processes'>(key: K, v: Answers[K][number]) =>
    setAnswers({ [key]: (answers[key] as string[]).includes(v) ? (answers[key] as string[]).filter((x) => x !== v) : [...(answers[key] as string[]), v] } as Partial<Answers>);

  // Entering the services step: start from the recommendation unless the visitor already edited items.
  const go = (to: number) => {
    setState((s) => ({ ...s, step: to, items: to === 2 && !s.touchedItems ? rec.items : s.items }));
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const preview = useMemo(() => computeQuote({ items }, catalog), [items, catalog]);
  const server = useServerQuote(items);
  const quote = server.quote ?? preview;

  const webSelected = items.find((i) => WEB_IDS.includes(i.productId))?.productId ?? '';
  const setWeb = (id: string) => setItems((xs) => [...xs.filter((i) => !WEB_IDS.includes(i.productId)), ...(id ? [{ productId: id }] : [])]);
  const has = (id: string) => items.some((i) => i.productId === id);
  const toggleItem = (id: string) => setItems((xs) => (has(id) ? xs.filter((i) => i.productId !== id) : [...xs, { productId: id }]));
  const setUnit = (id: string, key: string, value: number) => setItems((xs) => xs.map((i) => (i.productId === id ? { ...i, units: { ...i.units, [key]: value } } : i)));
  const reasonFor = (id: string) => rec.reasons.find((r) => r.productId === id)?.reason;
  const toggleSolution = (id: string) => {
    const sol = solutionById(id);
    if (!sol) return;
    setState((s) => {
      const current = s.solutions ?? [];
      if (current.includes(id)) {
        const rest = current.filter((x) => x !== id);
        return { ...s, solutions: rest, touchedItems: true, items: removeSolution(s.items, sol, rest.map((x) => solutionById(x)).filter((x) => x !== undefined)) };
      }
      return { ...s, solutions: [...current, id], touchedItems: true, items: addSolution(s.items, sol) };
    });
  };
  const list = new Intl.ListFormat(locale === 'ca' ? 'ca' : 'es', { type: 'disjunction' });
  const missingFor = (id: string) => {
    const issue = quote.issues.find((i) => i.type === 'missing_requirement' && i.productId === id);
    return issue && issue.type === 'missing_requirement' ? t('requires', { plans: list.format(issue.requires.split('|').map((x) => byId.get(x)?.name[locale] ?? x)) }) : undefined;
  };

  const stepTitle = t(`steps.${STEPS[step]}`);
  const noteSolution = note ? solutionById(note) : undefined;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-10">
      <div className="glass glass-rim min-w-0 rounded-[2rem] p-5 sm:p-8 md:p-10">
        {noteSolution ? (
          <div role="status" className="glass-tint mb-8 flex flex-wrap items-start gap-x-4 gap-y-2 rounded-2xl p-4 pr-3 ring-1 ring-white/70">
            <span aria-hidden className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-action text-white"><CheckIcon className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{t('solutionNote.label', { name: noteSolution.name[locale] })}</p>
              <p className="mt-0.5 text-sm text-ink-soft">{t('solutionNote.text')}</p>
              {step !== 2 ? (
                <button type="button" onClick={() => go(2)} className="mt-2 text-sm font-medium text-electric-ink underline underline-offset-4 hover:text-navy">{t('solutionNote.review')}</button>
              ) : null}
            </div>
            <button type="button" onClick={() => setNote(null)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-white/70 hover:text-ink" aria-label={t('solutionNote.dismiss')}>
              <svg viewBox="0 0 20 20" aria-hidden className="h-4 w-4"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
          </div>
        ) : null}

        {/* Step rail */}
        <nav aria-label={t('stepOf', { current: step + 1, total: STEPS.length })} className="mb-10">
          <ol className="relative grid grid-cols-5 gap-1 rounded-full bg-white/45 p-1.5 ring-1 ring-white/80">
            <span aria-hidden className="absolute inset-y-1.5 left-1.5 rounded-full bg-linear-to-r from-sky-100 to-sky-200/80 transition-[width] duration-700 ease-[var(--ease-altitude)]" style={{ width: `calc(${((step + 1) / STEPS.length) * 100}% - 0.75rem)` }} />
            {STEPS.map((s, i) => (
              <li key={s} className="relative">
                <button
                  type="button"
                  onClick={() => i < step && go(i)}
                  disabled={i > step}
                  aria-current={i === step ? 'step' : undefined}
                  className={cx(
                    'flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-1 text-sm transition-[background-color,box-shadow,transform] duration-500 ease-[var(--ease-altitude)] disabled:cursor-default',
                    i === step ? 'bg-white text-ink shadow-[var(--shadow-float)]' : i < step ? 'text-electric-ink hover:bg-white/70' : 'text-ink-faint',
                  )}
                >
                  <span aria-hidden className={cx('tabular grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold', i === step ? 'bg-action text-white' : i < step ? 'bg-white text-electric-ink' : 'bg-white/60')}>
                    {i < step ? <CheckIcon className="h-3 w-3" /> : i + 1}
                  </span>
                  <span className="truncate max-md:sr-only">{t(`steps.${s}`)}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <p className="text-sm font-medium text-electric-ink" aria-hidden>
          {String(step + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')} · {stepTitle}
        </p>
        <h2 ref={headingRef} tabIndex={-1} className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink focus:outline-none md:text-4xl">
          <span className="sr-only">{t('stepOf', { current: step + 1, total: STEPS.length })}: </span>
          {step === 0 ? t('business.title') : step === 1 ? t('processes.title') : step === 2 ? t('services.title') : step === 3 ? t('budget.title') : t('send.title')}
        </h2>

        <div className="mt-8">
          {step === 0 ? <StepBusiness answers={answers} setAnswers={setAnswers} toggleGoal={(g) => toggleIn('goals', g)} locale={locale} /> : null}

          {step === 1 ? (
            <div>
              <p className="max-w-[60ch] text-ink-soft">{t('processes.lead')}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {processes.map((p) => (
                  <Chip key={p} checked={answers.processes.includes(p)} onChange={() => toggleIn('processes', p)}>{t(`process.${p}`)}</Chip>
                ))}
              </div>
              <label className="mt-8 block">
                <span className="text-sm text-ink-soft">{t('processes.other')}</span>
                <textarea rows={3} maxLength={1000} value={answers.otherProcesses ?? ''} onChange={(e) => setAnswers({ otherProcesses: e.target.value })} className={`${inputCls} mt-2`} />
              </label>
              <section aria-live="polite" className="glass-tint mt-10 rounded-[1.4rem] p-6">
                <h3 className="text-sm font-semibold text-electric-ink">{t('processes.opportunities')}</h3>
                {rec.opportunities.length ? (
                  <ul className="mt-3 space-y-2">
                    {rec.opportunities.map((o) => (
                      <li key={o} className="flex gap-3 text-ink">
                        <span aria-hidden className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-electric" />
                        {t(`opportunity.${o}`)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-ink-soft">{t('processes.none')}</p>
                )}
              </section>
            </div>
          ) : null}

          {step === 2 ? (
            <div>
              <p className="max-w-[60ch] text-ink-soft">{t('services.lead')}</p>
              <fieldset className="mt-8">
                <legend className="text-lg font-semibold text-ink">{t('services.webPlan')}</legend>
                <div className="mt-4 grid grid-cols-2 gap-2 xl:grid-cols-5">
                  {[...WEB_IDS, ''].map((id) => {
                    const p = id ? byId.get(id) : null;
                    if (id && !p?.active) return null;
                    const checked = webSelected === id;
                    return (
                      <label key={id || 'none'} className="cursor-pointer">
                        <input type="radio" name="web-plan" checked={checked} onChange={() => setWeb(id)} className="peer sr-only" />
                        <span className="flex h-full min-h-16 flex-col justify-center rounded-2xl bg-white/55 px-4 py-3 ring-1 ring-ink/10 transition-[transform,background-color,box-shadow] duration-500 ease-[var(--ease-altitude)] hover:bg-white peer-checked:-translate-y-1 peer-checked:bg-white peer-checked:shadow-[var(--shadow-float)] peer-checked:ring-2 peer-checked:ring-action peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action">
                          {p ? (
                            <>
                              <span className="text-sm font-semibold text-ink">{p.name[locale]}</span>
                              <span className="tabular text-sm text-ink-soft">{p.priceIsFrom ? `${tp('from')} ` : ''}{formatEuros(p.monthlyPriceCents, locale)}{tp('perMonth')}</span>
                              {reasonFor(id) ? <span className="mt-1 text-xs font-medium text-electric-ink">{t('services.recommended')}</span> : null}
                            </>
                          ) : (
                            <span className="text-sm text-ink-soft">{t('services.noWeb')}</span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {webSelected && reasonFor(webSelected) ? <p className="mt-3 text-sm text-ink-soft">{t(`reason.${reasonFor(webSelected)!}`)}</p> : null}

              <fieldset className="mt-12">
                <legend className="text-lg font-semibold text-ink">{t('solutions.title')}</legend>
                <p className="mt-1 max-w-[62ch] text-sm text-ink-faint">{t('solutions.hint')}</p>
                <div className="mt-5 space-y-6">
                  {GROUPS.map((g) => (
                    <div key={g}>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-electric-ink" aria-hidden>{solutionGroups[g][locale]}</p>
                      <ul className="mt-2 grid gap-2 sm:grid-cols-2" aria-label={solutionGroups[g][locale]}>
                        {solutions.filter((s) => s.group === g).map((s) => {
                          const on = chosen.includes(s.id);
                          const adds = s.preselect.map((x) => byId.get(x.productId)?.name[locale]).filter(Boolean) as string[];
                          return (
                            <li key={s.id}>
                              <label className={cx('flex h-full cursor-pointer items-start gap-3 rounded-2xl p-4 transition-[background-color,box-shadow,transform] duration-300', on ? 'bg-white shadow-[var(--shadow-float)] ring-2 ring-action' : 'bg-white/50 ring-1 ring-ink/10 hover:bg-white/80')}>
                                <input type="checkbox" checked={on} onChange={() => toggleSolution(s.id)} className="peer sr-only" />
                                <Tick on={on} />
                                <span className="min-w-0">
                                  <span className="block font-semibold leading-snug text-ink">{s.name[locale]}</span>
                                  <span className="mt-0.5 block text-sm text-ink-soft">{s.pitch[locale]}</span>
                                  <span className="mt-1.5 block text-xs text-ink-faint">{t('solutions.adds', { products: new Intl.ListFormat(locale === 'ca' ? 'ca' : 'es').format(adds) })}</span>
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </fieldset>

              <fieldset className="mt-12">
                <legend className="text-lg font-semibold text-ink">{t('services.more')}</legend>
                <ul className="mt-4 space-y-2">
                  {catalog.products.filter((p) => ['crm', 'software', 'automation', 'ai'].includes(p.category) && p.active).map((p) => (
                    <ServiceRow key={p.id} product={p} locale={locale} selected={has(p.id)} onToggle={() => toggleItem(p.id)} reason={reasonFor(p.id) ? t(`reason.${reasonFor(p.id)!}`) : undefined} units={items.find((i) => i.productId === p.id)?.units} onUnit={(k, v) => setUnit(p.id, k, v)} warning={missingFor(p.id)} />
                  ))}
                </ul>
              </fieldset>

              <fieldset className="mt-12">
                <legend className="text-lg font-semibold text-ink">{t('services.addons')}</legend>
                <ul className="mt-4 space-y-2">
                  {catalog.products.filter((p) => p.category === 'addon' && p.active).map((p) => (
                    <ServiceRow key={p.id} product={p} locale={locale} selected={has(p.id)} onToggle={() => toggleItem(p.id)} units={items.find((i) => i.productId === p.id)?.units} onUnit={(k, v) => setUnit(p.id, k, v)} warning={missingFor(p.id)} />
                  ))}
                </ul>
              </fieldset>

              {quote.suggestions[0] ? (
                <div className="glass-tint mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 ring-1 ring-white/70">
                  <p className="text-ink">{t('services.bundle', { amount: formatEuros(quote.suggestions[0].savingCents, locale) })}</p>
                  <button
                    type="button"
                    className="inline-flex min-h-11 items-center rounded-full bg-action px-5 text-sm font-medium text-white hover:bg-action-hover"
                    onClick={() => {
                      const replaces = new Set(quote.suggestions[0]!.replaces);
                      setItems((xs) => [...xs.filter((i) => !replaces.has(i.productId) && !WEB_IDS.includes(i.productId)), { productId: 'business-360' }]);
                    }}
                  >
                    {t('services.applyBundle')}
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 3 ? <StepBudget answers={answers} setAnswers={setAnswers} quote={quote} /> : null}

          {step === 4 ? <StepSend answers={answers} items={items} quote={quote} bookingUrl={bookingUrl} onReset={() => { localStorage.removeItem(STORAGE_KEY); setState(initial); }} /> : null}
        </div>

        {step < 4 ? (
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-6">
            <button type="button" onClick={() => go(step - 1)} disabled={step === 0} className="min-h-11 rounded-full px-5 text-ink-soft hover:bg-white/70 hover:text-ink disabled:invisible">
              {t('back')}
            </button>
            <button type="button" onClick={() => go(step + 1)} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-action px-7 font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] hover:bg-action-hover">
              {t('next')}
              <span className="sr-only">: {t(`steps.${STEPS[step + 1]}`)}</span>
              <svg viewBox="0 0 20 20" aria-hidden className="h-4 w-4"><path d="M4 10h11m-4-4.5L15.5 10 11 14.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
        ) : null}
        {items.length > 0 && step < 4 ? (
          <div className="sticky bottom-3 z-20 mt-8 lg:hidden">
          <a href="#quote-panel" className="glass glass-rim flex items-center justify-between gap-4 rounded-full py-2 pl-5 pr-2">
            <span className="text-sm text-ink-soft">{t('summary.title')}</span>
            <span className="tabular flex items-center gap-2 rounded-full bg-action px-4 py-2 text-white">
              <span className="font-semibold">{quote.indicative ? `${tp('from')} ` : ''}{formatEuros(quote.netCents, locale)}</span>
              <span className="text-sm text-white/85">{tp('perMonth')}</span>
            </span>
          </a>
          </div>
        ) : null}
        <p className="mt-6 text-xs text-ink-faint">
          {t('autosave')}{' '}
          <button type="button" className="underline underline-offset-2 hover:text-ink" onClick={() => { localStorage.removeItem(STORAGE_KEY); setState(initial); setNote(null); go(0); }}>
            {t('reset')}
          </button>
        </p>
      </div>

      {/* SENYAL: the live signal panel */}
      <aside id="quote-panel" aria-label={t('summary.title')} className="scroll-mt-24 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
        <QuotePanel quote={quote} verifying={server.loading} verified={Boolean(server.quote)} hasItems={items.length > 0} stepLabel={stepTitle} />
        <button type="button" onClick={() => setAdvisorOpen((v) => !v)} aria-expanded={advisorOpen} aria-controls="advisor-panel" className="glass-soft mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-ink hover:bg-white">
          <span aria-hidden className="h-2 w-2 rounded-full bg-electric shadow-[0_0_0_4px_rgb(0_133_244/0.15)]" />
          {advisorOpen ? t('advisor.close') : t('advisor.open')}
        </button>
        <div id="advisor-panel" hidden={!advisorOpen} className="mt-4">
          {advisorOpen ? (
            <AdvisorChat
              locale={locale}
              context={{ answers: answers as unknown as Record<string, unknown>, items }}
              onSuggestItems={(suggested) => {
                setState((s) => ({ ...s, items: suggested, touchedItems: true, step: Math.max(s.step, 2) }));
              }}
            />
          ) : null}
        </div>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ server validation */

function useServerQuote(items: Items) {
  const [state, setState] = useState<{ quote: Quote | null; loading: boolean }>({ quote: null, loading: false });
  const key = JSON.stringify(items);
  useEffect(() => {
    const ctrl = new AbortController();
    if (!items.length) {
      queueMicrotask(() => setState({ quote: null, loading: false }));
      return;
    }
    queueMicrotask(() => !ctrl.signal.aborted && setState((s) => ({ ...s, loading: true })));
    const id = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: key === '[]' ? '{"items":[]}' : JSON.stringify({ items: JSON.parse(key) }), signal: ctrl.signal });
        if (res.ok) setState({ quote: (await res.json()) as Quote, loading: false });
        else setState({ quote: null, loading: false });
      } catch {
        if (!ctrl.signal.aborted) setState({ quote: null, loading: false });
      }
    }, 350);
    return () => {
      ctrl.abort();
      window.clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

/* ------------------------------------------------------------------ steps */

function StepBusiness({ answers, setAnswers, toggleGoal, locale }: { answers: Answers; setAnswers: (p: Partial<Answers>) => void; toggleGoal: (g: Answers['goals'][number]) => void; locale: Locale }) {
  const t = useTranslations('configurator');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [consent, setConsent] = useState(false);
  const urlId = useId();

  const analyze = async () => {
    setStatus('loading');
    setAnalysis(null);
    try {
      const res = await fetch('/api/analyze-website', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: answers.website, locale, consent: true, aiSummary: true }) });
      const data = (await res.json()) as { ok: boolean; analysis?: Analysis };
      if (!data.ok || !data.analysis) throw new Error();
      setAnalysis(data.analysis);
      sessionStorage.setItem('std-website-analysis', JSON.stringify(data.analysis));
      setStatus('idle');
    } catch {
      setStatus('error');
    }
  };

  return (
    <div>
      <Group legend={t('business.sector')}>
        {sectors.map((s) => <Chip key={s} type="radio" name="sector" checked={answers.sector === s} onChange={() => setAnswers({ sector: s })}>{t(`sector.${s}`)}</Chip>)}
      </Group>
      <Group legend={t('business.teamSize')}>
        {teamSizes.map((s) => <Chip key={s} type="radio" name="team" checked={answers.teamSize === s} onChange={() => setAnswers({ teamSize: s })}>{s}</Chip>)}
      </Group>
      <Group legend={t('business.goals')} hint={t('business.goalsHint')}>
        {goals.map((g) => <Chip key={g} checked={answers.goals.includes(g)} onChange={() => toggleGoal(g)}>{t(`goal.${g}`)}</Chip>)}
      </Group>
      <Group legend={t('business.hasWebsite')}>
        <Chip type="radio" name="hasweb" checked={answers.hasWebsite === true} onChange={() => setAnswers({ hasWebsite: true })}>{t('business.yes')}</Chip>
        <Chip type="radio" name="hasweb" checked={answers.hasWebsite === false} onChange={() => setAnswers({ hasWebsite: false })}>{t('business.no')}</Chip>
      </Group>
      {answers.hasWebsite ? (
        <div className="mt-6 max-w-xl">
          <label htmlFor={urlId} className="text-sm text-ink-soft">{t('business.website')}</label>
          <div className="mt-2 flex gap-2">
            <input id={urlId} type="url" inputMode="url" placeholder="https://" value={answers.website ?? ''} onChange={(e) => setAnswers({ website: e.target.value })} className={inputCls} autoComplete="url" />
            <button type="button" onClick={analyze} disabled={!answers.website || !consent || status === 'loading'} className={`${secondaryBtn} shrink-0 rounded-xl`}>
              {status === 'loading' ? t('business.analyzing') : t('business.analyze')}
            </button>
          </div>
          <label className="mt-3 flex items-start gap-2 text-sm text-ink-soft">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-action" />
            {t('business.analysisConsent')}
          </label>
          <div aria-live="polite">
            {status === 'error' ? <p className="mt-3 text-sm text-danger">{t('business.analysisError')}</p> : null}
            {analysis ? (
              <section className="glass-tint mt-5 rounded-[1.4rem] p-5">
                <h3 className="text-sm font-semibold text-electric-ink">{t('business.analysisTitle')}</h3>
                {analysis.aiSummary ? <p className="mt-2 text-ink-soft">{analysis.aiSummary}</p> : null}
                <ul className="mt-3 space-y-1.5 text-sm">
                  {analysis.findings.slice(0, 8).map((f) => (
                    <li key={f.key} className="flex gap-2">
                      <span aria-hidden className={f.severity === 'good' ? 'text-success' : f.severity === 'issue' ? 'text-danger' : 'text-warning'}>●</span>
                      <span className="text-ink-soft">{f.message[locale]}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-ink-faint">{t('business.analysisNote')}</p>
              </section>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ServiceRow({ product, locale, selected, onToggle, reason, units, onUnit, warning }: { product: Product; locale: Locale; selected: boolean; onToggle: () => void; reason?: string; units?: Record<string, number>; onUnit: (key: string, v: number) => void; warning?: string }) {
  const t = useTranslations('configurator');
  const tp = useTranslations('common.price');
  const id = useId();
  return (
    <li className={cx('rounded-2xl p-4 transition-[background-color,box-shadow] duration-300 sm:p-5', selected ? 'bg-white shadow-[var(--shadow-float)] ring-2 ring-action' : 'bg-white/50 ring-1 ring-ink/10 hover:bg-white/80')}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <label htmlFor={id} className="flex flex-1 cursor-pointer items-start gap-3">
          <input id={id} type="checkbox" checked={selected} onChange={onToggle} aria-describedby={warning ? `${id}-warn` : undefined} className="peer sr-only" />
          <Tick on={selected} />
          <span className="min-w-0">
            <span className="block text-lg font-semibold leading-snug text-ink">
              {product.name[locale]}
              {reason ? <span className="ml-2 inline-block rounded-full bg-sky-100 px-2 py-0.5 align-middle text-xs font-medium text-electric-ink">{t('services.recommended')}</span> : null}
            </span>
            <span className="block text-ink-soft">{reason ?? product.summary[locale]}</span>
          </span>
        </label>
        <span className="tabular whitespace-nowrap pl-9 text-ink-soft sm:pl-0">
          {product.priceIsFrom ? `${tp('from')} ` : ''}
          <span className="font-semibold text-ink">{formatEuros(product.monthlyPriceCents, locale)}</span>
          {tp('perMonth')}
        </span>
      </div>
      {selected && warning ? <p id={`${id}-warn`} className="mt-3 pl-9 text-sm font-medium text-warning">{warning}</p> : null}
      {selected && product.units.length ? (
        <div className="mt-4 flex flex-wrap gap-6 pl-9">
          {product.units.map((u) => {
            const value = Math.max(units?.[u.key] ?? u.included, u.included);
            return (
              <div key={u.key} className="flex flex-wrap items-center gap-3">
                <span className="text-sm text-ink-soft" id={`${id}-${u.key}`}>{u.label[locale]}</span>
                <div role="group" aria-labelledby={`${id}-${u.key}`} className="flex items-center rounded-full bg-sky-50 ring-1 ring-sky-200">
                  <button type="button" className="h-10 w-10 rounded-full text-lg text-ink hover:bg-white disabled:opacity-40" disabled={value <= u.included} onClick={() => onUnit(u.key, value - u.step)} aria-label={t('services.decrease', { label: u.label[locale] })}>−</button>
                  <output className="tabular w-8 text-center font-semibold text-ink" aria-live="polite">{value}</output>
                  <button type="button" className="h-10 w-10 rounded-full text-lg text-ink hover:bg-white disabled:opacity-40" disabled={value >= u.max} onClick={() => onUnit(u.key, value + u.step)} aria-label={t('services.increase', { label: u.label[locale] })}>+</button>
                </div>
                <span className="text-xs text-ink-faint">+{formatEuros(u.unitPriceCents, locale)}{tp('perMonth')}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </li>
  );
}

function StepBudget({ answers, setAnswers, quote }: { answers: Answers; setAnswers: (p: Partial<Answers>) => void; quote: Quote }) {
  const t = useTranslations('configurator');
  const ceiling = answers.budget ? budgetCeilingCents[answers.budget] : null;
  return (
    <div>
      <Group legend={t('budget.monthly')}>
        {budgets.map((b) => <Chip key={b} type="radio" name="budget" checked={answers.budget === b} onChange={() => setAnswers({ budget: b })}>{t(`budgets.${b}`)}</Chip>)}
      </Group>
      {ceiling !== null && quote.lines.length ? (
        <p role="status" className={`mt-4 rounded-2xl bg-white/80 p-4 text-sm font-medium ring-1 ${quote.netCents > ceiling ? 'text-warning ring-warning/40' : 'text-success ring-success/40'}`}>
          {quote.netCents > ceiling ? t('budget.over') : t('budget.fit')}
        </p>
      ) : null}
      <Group legend={t('budget.timeline')}>
        {timelines.map((x) => <Chip key={x} type="radio" name="timeline" checked={answers.timeline === x} onChange={() => setAnswers({ timeline: x })}>{t(`timelines.${x}`)}</Chip>)}
      </Group>
      <label className="mt-10 block max-w-2xl">
        <span className="text-lg font-semibold text-ink">{t('budget.notes')}</span>
        <textarea rows={4} maxLength={2000} value={answers.notes ?? ''} onChange={(e) => setAnswers({ notes: e.target.value })} className={`${inputCls} mt-3`} />
      </label>
    </div>
  );
}

function StepSend({ answers, items, quote, bookingUrl, onReset }: { answers: Answers; items: Items; quote: Quote; bookingUrl?: string; onReset: () => void }) {
  const t = useTranslations('configurator');
  const tp = useTranslations('common.price');
  const locale = useLocale() as Locale;
  const formId = useId();
  const [contact, setContact] = useState({ name: '', email: '', phone: '', company: '' });
  const [consents, setConsents] = useState({ privacy: false, commercialEmail: false, whatsapp: false });
  const [slots, setSlots] = useState(['', '', '']);
  const [channel, setChannel] = useState<'video' | 'phone' | 'in_person'>('video');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle');
  const [result, setResult] = useState<{ name: string; demo?: boolean; proposalToken?: string } | null>(null);
  const [pdf, setPdf] = useState<'idle' | 'loading' | 'error'>('idle');
  const honeypot = useRef<HTMLInputElement>(null);

  const validate = () => {
    const e: Record<string, string> = {};
    if (contact.name.trim().length < 2) e.name = t('send.required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) e.email = t('send.invalidEmail');
    if (!consents.privacy) e.privacy = t('send.privacyRequired');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) {
      document.querySelector<HTMLElement>(`[aria-invalid="true"]`)?.focus();
      return;
    }
    setStatus('sending');
    let website_analysis: Record<string, unknown> | undefined;
    try {
      const raw = sessionStorage.getItem('std-website-analysis');
      if (raw) website_analysis = JSON.parse(raw) as Record<string, unknown>;
    } catch {}
    const preferredSlots = slots.filter(Boolean);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale,
          contact: { ...contact, website: answers.website ?? '' },
          // budgetMonthlyCents: upper bound of the chosen band, read by the AI qualification.
          answers: { ...answers, budgetMonthlyCents: answers.budget ? (budgetCeilingCents[answers.budget] ?? undefined) : undefined },
          items,
          consents: { privacy: true, commercialEmail: consents.commercialEmail, whatsapp: consents.whatsapp },
          booking: preferredSlots.length ? { preferredSlots, channel } : undefined,
          website_analysis,
          honeypot: honeypot.current?.value ?? '',
        }),
      });
      const data = (await res.json()) as { ok?: boolean; demo?: boolean; proposalToken?: string };
      if (!res.ok || !data.ok) throw new Error();
      setResult({ name: contact.name.split(' ')[0] ?? contact.name, demo: data.demo, proposalToken: data.proposalToken });
      setStatus('idle');
    } catch {
      setStatus('error');
    }
  };

  const downloadPdf = useCallback(async () => {
    setPdf('loading');
    try {
      const res = await fetch('/api/proposals/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale, contact: { name: contact.name, company: contact.company, email: contact.email, website: answers.website }, items }),
      });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = locale === 'ca' ? 'proposta-skytopdigital.pdf' : 'propuesta-skytopdigital.pdf';
      a.click();
      URL.revokeObjectURL(a.href);
      setPdf('idle');
    } catch {
      setPdf('error');
    }
  }, [locale, contact, answers.website, items]);

  if (result) {
    return (
      <div role="status" className="relative overflow-hidden rounded-[1.75rem] bg-[linear-gradient(135deg,#ffffff,#93d1ff_30%,#0085f4_55%,#bfe3ff_80%,#ffffff)] p-[1.5px] shadow-[var(--shadow-float)]">
        <div className="relative grid gap-8 rounded-[1.7rem] bg-[linear-gradient(180deg,rgb(255_255_255/0.95),rgb(238_247_255/0.92))] p-6 sm:p-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div>
            <span aria-hidden className="aero-pop grid h-14 w-14 place-items-center rounded-full bg-action text-white shadow-[0_0_0_10px_rgb(0_112_224/0.12)]"><CheckIcon className="h-7 w-7" /></span>
            <h3 className="mt-6 text-3xl font-semibold tracking-[-0.03em] text-ink md:text-4xl">{t('done.title')}</h3>
            <p className="mt-3 text-lg text-ink-soft">{t('done.text', { name: result.name })}</p>
            {result.demo ? <p className="mt-3 text-sm font-medium text-warning">{t('done.demo')}</p> : null}
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={downloadPdf} disabled={pdf === 'loading'} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-action px-6 font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] hover:bg-action-hover disabled:opacity-60">
                <svg viewBox="0 0 20 20" aria-hidden className="h-4 w-4"><path d="M10 3v10m-4-4 4 4 4-4M4 16h12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                {pdf === 'loading' ? t('done.pdfLoading') : t('done.pdf')}
              </button>
              {result.proposalToken ? (
                <Link href={{ pathname: '/proposta/[token]', params: { token: result.proposalToken } }} className={`${secondaryBtn} min-h-12 px-6`}>
                  {t('done.view')}
                </Link>
              ) : null}
              <button type="button" onClick={onReset} className="min-h-12 rounded-full px-5 text-ink-soft hover:bg-white/70 hover:text-ink">{t('done.again')}</button>
            </div>
            {pdf === 'error' ? <p className="mt-3 text-sm text-danger">{t('done.pdfError')}</p> : null}
          </div>
          {/* Proposal ticket: what was sent, as the server priced it. */}
          <div className="glass glass-rim self-start rounded-[1.4rem] p-5">
            <p className="text-sm font-semibold text-ink">{t('done.selection')}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {quote.lines.map((l, i) => (
                <li key={l.productId} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-ink"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: segmentColor(i) }} />{l.name[locale]}</span>
                  <span className="tabular text-ink-soft">{formatEuros(l.monthlyCents, locale)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-end justify-between border-t border-dashed border-ink/15 pt-4">
              <span className="text-sm text-ink-soft">{t('done.monthly')}</span>
              <span className="tabular text-2xl font-semibold tracking-tight text-ink">{formatEuros(quote.netCents, locale)}<span className="text-sm font-normal text-ink-soft"> {tp('perMonth')}</span></span>
            </div>
            <p className="mt-1 text-right text-xs text-ink-faint">{tp('noVat')}</p>
          </div>
        </div>
      </div>
    );
  }

  const field = (key: keyof typeof contact, type: string, autoComplete: string, required = false) => (
    <label className="block">
      <span className="text-sm text-ink-soft">{t(`send.${key}`)}</span>
      <input
        type={type}
        name={key}
        autoComplete={autoComplete}
        required={required}
        value={contact[key]}
        onChange={(e) => setContact((c) => ({ ...c, [key]: e.target.value }))}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={errors[key] ? `${formId}-${key}-err` : undefined}
        className={`${inputCls} mt-2`}
      />
      {errors[key] ? <span id={`${formId}-${key}-err`} className="mt-1 block text-sm text-danger">{errors[key]}</span> : null}
    </label>
  );

  return (
    <form onSubmit={submit} noValidate className="max-w-2xl">
      <div className="grid gap-5 sm:grid-cols-2">
        {field('name', 'text', 'name', true)}
        {field('email', 'email', 'email', true)}
        {field('phone', 'tel', 'tel')}
        {field('company', 'text', 'organization')}
      </div>
      {/* Honeypot: hidden from people and assistive tech. */}
      <input ref={honeypot} type="text" name="website_url" tabIndex={-1} autoComplete="off" aria-hidden className="absolute left-[-9999px] h-0 w-0 opacity-0" />

      <fieldset className="mt-8 space-y-3">
        <legend className="sr-only">Consentiments</legend>
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={consents.privacy} onChange={(e) => setConsents((c) => ({ ...c, privacy: e.target.checked }))} aria-invalid={errors.privacy ? true : undefined} aria-describedby={errors.privacy ? `${formId}-privacy-err` : undefined} className="mt-1 h-5 w-5 shrink-0 accent-action" />
          <span className="text-ink-soft">{t.rich('send.privacy', { link: (c) => <Link href="/privadesa" className="font-medium text-electric-ink underline underline-offset-2" target="_blank">{c}</Link> })}</span>
        </label>
        {errors.privacy ? <p id={`${formId}-privacy-err`} className="text-sm text-danger">{errors.privacy}</p> : null}
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={consents.commercialEmail} onChange={(e) => setConsents((c) => ({ ...c, commercialEmail: e.target.checked }))} className="mt-1 h-5 w-5 shrink-0 accent-action" />
          <span className="text-ink-soft">{t('send.commercialEmail')}</span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={consents.whatsapp} onChange={(e) => setConsents((c) => ({ ...c, whatsapp: e.target.checked }))} className="mt-1 h-5 w-5 shrink-0 accent-action" />
          <span className="text-ink-soft">{t('send.whatsapp')}</span>
        </label>
      </fieldset>

      <fieldset className="glass-tint mt-10 rounded-[1.4rem] p-6">
        <legend className="float-left mb-3 w-full text-lg font-semibold text-ink">{t('send.meeting')}</legend>
        {bookingUrl ? (
          <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className={`${secondaryBtn} clear-both`}>{t('send.meetingBook')}</a>
        ) : null}
        <p className="clear-both mt-4 text-sm text-ink-soft">{t('send.meetingSlots')}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {slots.map((s, i) => (
            <label key={i} className="block">
              <span className="text-xs text-ink-faint">{t('send.slot', { n: i + 1 })}</span>
              <input type="datetime-local" value={s} onChange={(e) => setSlots((xs) => xs.map((x, j) => (j === i ? e.target.value : x)))} className={`${inputCls} mt-1 [color-scheme:light]`} />
            </label>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="mr-2 text-sm text-ink-soft">{t('send.channel')}</span>
          {(['video', 'phone', 'in_person'] as const).map((c) => (
            <Chip key={c} type="radio" name="channel" checked={channel === c} onChange={() => setChannel(c)}>{t(`send.channels.${c}`)}</Chip>
          ))}
        </div>
      </fieldset>

      <button type="submit" disabled={status === 'sending'} className="mt-10 min-h-14 w-full rounded-full bg-action px-8 text-lg font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.8)] hover:bg-action-hover disabled:opacity-60 sm:w-auto">
        {status === 'sending' ? t('send.sending') : t('send.submit')}
      </button>
      {status === 'error' ? <p role="alert" className="mt-4 text-danger">{t('send.error')}</p> : null}
    </form>
  );
}

/* ------------------------------------------------------------------ quote panel */

function QuotePanel({ quote, verifying, verified, hasItems, stepLabel }: { quote: Quote; verifying: boolean; verified: boolean; hasItems: boolean; stepLabel: string }) {
  const t = useTranslations('configurator.summary');
  const tp = useTranslations('common.price');
  const locale = useLocale() as Locale;
  const rolled = useRollingNumber(quote.netCents);
  return (
    <div className="glass glass-rim overflow-hidden rounded-[1.75rem]">
      <div className="relative p-6">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgb(49_200_255/0.35),transparent_70%)]" />
        <div className="relative flex items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">{t('title')}</p>
          <p className="flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-electric-ink">
            <span aria-hidden className={cx('h-1.5 w-1.5 rounded-full', hasItems ? 'bg-electric aero-dot' : 'bg-ink/20')} />
            {t('signal')}
          </p>
        </div>
        {/* Screen readers get the settled amount once; the rolling digits are visual only. */}
        <p className="sr-only" aria-live="polite" aria-atomic>
          {hasItems ? `${quote.indicative ? `${tp('from')} ` : ''}${formatEuros(quote.netCents, locale)}${tp('perMonth')} ${tp('noVat')}` : '—'}
        </p>
        <p aria-hidden className="tabular relative mt-2 flex items-end gap-1 text-ink">
          {hasItems ? (
            <>
              {quote.indicative ? <span className="mb-2 mr-1 text-sm text-ink-soft">{tp('from')}</span> : null}
              <span className="font-semibold leading-none tracking-[-0.05em] [font-size:clamp(3rem,2.4rem+2vw,4rem)]">{formatEuros(rolled, locale)}</span>
              <span className="mb-1 text-lg text-ink-soft">{tp('perMonth')}</span>
            </>
          ) : (
            <span className="text-4xl font-light text-ink-faint">—</span>
          )}
        </p>
        <p className="relative mt-2 text-xs text-ink-faint">{tp('noVat')} · {stepLabel}</p>
        <SignalMeter quote={quote} className="relative mt-5" />
      </div>
      {hasItems ? (
        <div className="border-t border-white/70 bg-white/35 p-6 text-sm">
          <h3 className="sr-only">{t('detail')}</h3>
          <ul className="space-y-2">
            {quote.lines.map((l, i) => (
              <li key={l.productId}>
                <div className="flex justify-between gap-4">
                  <span className="flex items-center gap-2 text-ink"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: segmentColor(i) }} />{l.name[locale]}</span>
                  <span className="tabular text-ink">{formatEuros(l.monthlyCents, locale)}</span>
                </div>
                {l.extras.map((e) => (
                  <div key={e.key} className="flex justify-between gap-4 pl-4 text-ink-faint">
                    <span>+ {e.quantity} · {e.label[locale]}</span>
                    <span className="tabular">{formatEuros(e.totalCents, locale)}</span>
                  </div>
                ))}
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-1 border-t border-dashed border-ink/15 pt-4">
            <div className="flex justify-between"><dt className="text-ink-soft">{t('net')}</dt><dd className="tabular text-ink">{formatEuros(quote.netCents, locale)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">{t('vat', { rate: Math.round(quote.vatRate * 100) })}</dt><dd className="tabular text-ink">{formatEuros(quote.vatCents, locale)}</dd></div>
            <div className="flex justify-between font-semibold text-ink"><dt>{t('total')}</dt><dd className="tabular">{formatEuros(quote.totalCents, locale)}</dd></div>
          </dl>
          {quote.minTermMonths ? <p className="mt-4 text-ink-soft">{t('term', { months: quote.minTermMonths })}</p> : null}
          {quote.indicative ? <p className="mt-2 text-ink-faint">{t('indicative')}</p> : null}
          {quote.requiresCustomQuote ? <p className="mt-2 font-medium text-warning">{t('custom')}</p> : null}
          <p className="mt-4 flex items-center gap-2 text-xs text-ink-faint" aria-live="polite">
            <span aria-hidden className={cx('h-1.5 w-1.5 rounded-full', verifying ? 'animate-pulse bg-warning' : verified ? 'bg-success' : 'bg-ink/20')} />
            {verifying ? t('verifying') : verified ? t('verified') : null}
          </p>
        </div>
      ) : (
        <p className="border-t border-white/70 bg-white/35 p-6 text-sm text-ink-soft">{t('empty')}</p>
      )}
    </div>
  );
}
