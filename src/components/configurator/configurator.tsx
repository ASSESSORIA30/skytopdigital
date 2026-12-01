'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { Catalog, Product } from '@/lib/catalog/types';
import { computeQuote, formatEuros, type Quote, type QuoteInput } from '@/lib/pricing/engine';
import { recommend } from '@/lib/configurator/recommend';
import { budgetCeilingCents, budgets, goals, processes, sectors, teamSizes, timelines, type Answers } from '@/lib/configurator/model';
import { AdvisorChat } from './advisor-chat';

type Items = QuoteInput['items'];
type Analysis = { title?: string | null; findings: { key: string; severity: string; message: Record<Locale, string> }[]; aiSummary?: string | null } & Record<string, unknown>;

const STORAGE_KEY = 'std-configurator-v1';
const STEPS = ['business', 'processes', 'services', 'budget', 'send'] as const;
const WEB_IDS = ['web-essential', 'web-premium', 'web-signature', 'business-360'];

interface State {
  step: number;
  answers: Answers;
  items: Items;
  touchedItems: boolean;
}
const initial: State = { step: 0, answers: { goals: [], processes: [] }, items: [], touchedItems: false };

/* ------------------------------------------------------------------ small UI atoms */

function Chip({ checked, onChange, children, type = 'checkbox', name }: { checked: boolean; onChange: () => void; children: ReactNode; type?: 'checkbox' | 'radio'; name?: string }) {
  return (
    <label className="cursor-pointer">
      <input type={type} name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 text-[0.95rem] text-mist transition-colors peer-checked:border-cyan peer-checked:bg-cyan/10 peer-checked:text-ice peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cyan hover:text-ice">
        {children}
      </span>
    </label>
  );
}

function Group({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="mt-10 first:mt-0">
      <legend className="text-lg font-semibold text-ice">{legend}</legend>
      {hint ? <p className="mt-1 text-sm text-mist-600">{hint}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

const inputCls = 'w-full rounded-lg border border-line-strong bg-night-950 px-4 py-3 text-ice placeholder:text-mist-600 focus:border-cyan focus:outline-none aria-[invalid=true]:border-danger';

/* ------------------------------------------------------------------ main */

export function Configurator({ catalog, bookingUrl, preselect }: { catalog: Catalog; bookingUrl?: string; preselect?: string }) {
  const t = useTranslations('configurator');
  const tp = useTranslations('common.price');
  const locale = useLocale() as Locale;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [state, setState] = useState<State>(initial);
  const [hydrated, setHydrated] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const byId = useMemo(() => new Map(catalog.products.map((p) => [p.id, p])), [catalog]);

  // Restore autosaved answers (and an optional ?p= product preselection from the plans page).
  useEffect(() => {
    let next = initial;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) next = { ...initial, ...(JSON.parse(raw) as State) };
    } catch {}
    if (preselect && byId.has(preselect) && !next.items.some((i) => i.productId === preselect)) {
      const items = WEB_IDS.includes(preselect) ? [...next.items.filter((i) => !WEB_IDS.includes(i.productId)), { productId: preselect }] : [...next.items, { productId: preselect }];
      next = { ...next, items, touchedItems: true };
    }
    // Syncing from an external store (localStorage) after hydration is the intended use of an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(next);
    setHydrated(true);
  }, [preselect, byId]);
  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  const { answers, items, step } = state;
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

  const stepTitle = t(`steps.${STEPS[step]}`);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
      <div>
        {/* Progress */}
        <nav aria-label={t('stepOf', { current: step + 1, total: STEPS.length })} className="mb-10">
          <ol className="grid grid-cols-5 gap-2">
            {STEPS.map((s, i) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => i < step && go(i)}
                  disabled={i > step}
                  aria-current={i === step ? 'step' : undefined}
                  className="group w-full text-left disabled:cursor-default"
                >
                  <span className={`block h-1 rounded-full transition-colors duration-500 ${i <= step ? 'bg-cyan' : 'bg-line-strong'}`} />
                  <span className={`mt-2 block text-xs max-sm:sr-only ${i === step ? 'text-ice' : 'text-mist-600'}`}>{t(`steps.${s}`)}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <h2 ref={headingRef} tabIndex={-1} className="wdth-semi text-3xl font-semibold tracking-tight focus:outline-none md:text-4xl">
          <span className="sr-only">{t('stepOf', { current: step + 1, total: STEPS.length })}: </span>
          {step === 0 ? t('business.title') : step === 1 ? t('processes.title') : step === 2 ? t('services.title') : step === 3 ? t('budget.title') : t('send.title')}
        </h2>

        <div className="mt-8">
          {step === 0 ? <StepBusiness answers={answers} setAnswers={setAnswers} toggleGoal={(g) => toggleIn('goals', g)} locale={locale} /> : null}

          {step === 1 ? (
            <div>
              <p className="max-w-[60ch] text-mist">{t('processes.lead')}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {processes.map((p) => (
                  <Chip key={p} checked={answers.processes.includes(p)} onChange={() => toggleIn('processes', p)}>{t(`process.${p}`)}</Chip>
                ))}
              </div>
              <label className="mt-8 block">
                <span className="text-sm text-mist">{t('processes.other')}</span>
                <textarea rows={3} maxLength={1000} value={answers.otherProcesses ?? ''} onChange={(e) => setAnswers({ otherProcesses: e.target.value })} className={`${inputCls} mt-2`} />
              </label>
              <section aria-live="polite" className="mt-10 rounded-xl border border-line bg-night-800/50 p-6">
                <h3 className="text-sm font-semibold text-cyan">{t('processes.opportunities')}</h3>
                {rec.opportunities.length ? (
                  <ul className="mt-3 space-y-2">
                    {rec.opportunities.map((o) => <li key={o} className="border-l-2 border-cyan pl-3 text-mist">{t(`opportunity.${o}`)}</li>)}
                  </ul>
                ) : (
                  <p className="mt-3 text-mist-600">{t('processes.none')}</p>
                )}
              </section>
            </div>
          ) : null}

          {step === 2 ? (
            <div>
              <p className="max-w-[60ch] text-mist">{t('services.lead')}</p>
              <Group legend={t('services.webPlan')}>
                {[...WEB_IDS, ''].map((id) => {
                  const p = id ? byId.get(id) : null;
                  if (id && !p?.active) return null;
                  return (
                    <Chip key={id || 'none'} type="radio" name="web-plan" checked={webSelected === id} onChange={() => setWeb(id)}>
                      {p ? <>{p.name[locale]}<span className="tabular ml-2 text-mist">{p.priceIsFrom ? `${tp('from')} ` : ''}{formatEuros(p.monthlyPriceCents, locale)}</span>{reasonFor(id) ? <span className="ml-2 text-xs text-cyan">· {t('services.recommended')}</span> : null}</> : t('services.noWeb')}
                    </Chip>
                  );
                })}
              </Group>
              {webSelected && reasonFor(webSelected) ? <p className="mt-3 text-sm text-mist">{t(`reason.${reasonFor(webSelected)!}`)}</p> : null}

              <fieldset className="mt-10">
                <legend className="text-lg font-semibold">{t('services.more')}</legend>
                <ul className="mt-4 divide-y divide-line border-y border-line">
                  {catalog.products.filter((p) => ['crm', 'software', 'automation', 'ai'].includes(p.category) && p.active).map((p) => (
                    <ServiceRow key={p.id} product={p} locale={locale} selected={has(p.id)} onToggle={() => toggleItem(p.id)} reason={reasonFor(p.id) ? t(`reason.${reasonFor(p.id)!}`) : undefined} units={items.find((i) => i.productId === p.id)?.units} onUnit={(k, v) => setUnit(p.id, k, v)} />
                  ))}
                </ul>
              </fieldset>

              <fieldset className="mt-10">
                <legend className="text-lg font-semibold">{t('services.addons')}</legend>
                <ul className="mt-4 divide-y divide-line border-y border-line">
                  {catalog.products.filter((p) => p.category === 'addon' && p.active).map((p) => (
                    <ServiceRow key={p.id} product={p} locale={locale} selected={has(p.id)} onToggle={() => toggleItem(p.id)} units={items.find((i) => i.productId === p.id)?.units} onUnit={(k, v) => setUnit(p.id, k, v)} />
                  ))}
                </ul>
              </fieldset>

              {quote.suggestions[0] ? (
                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-cyan/40 bg-cyan/5 p-5">
                  <p>{t('services.bundle', { amount: formatEuros(quote.suggestions[0].savingCents, locale) })}</p>
                  <button
                    type="button"
                    className="rounded-full border border-cyan px-4 py-2 text-sm text-cyan hover:bg-cyan/10"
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

          {step === 4 ? <StepSend answers={answers} items={items} bookingUrl={bookingUrl} onReset={() => { localStorage.removeItem(STORAGE_KEY); setState(initial); }} /> : null}
        </div>

        {step < 4 ? (
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
            <button type="button" onClick={() => go(step - 1)} disabled={step === 0} className="min-h-11 rounded-full px-5 text-mist hover:text-ice disabled:invisible">
              {t('back')}
            </button>
            <button type="button" onClick={() => go(step + 1)} className="min-h-12 rounded-full bg-action px-7 font-medium text-white hover:bg-action-hover">
              {t('next')}
              <span className="sr-only">: {t(`steps.${STEPS[step + 1]}`)}</span>
            </button>
          </div>
        ) : null}
        <p className="mt-6 text-xs text-mist-600">
          {t('autosave')}{' '}
          <button type="button" className="underline underline-offset-2 hover:text-ice" onClick={() => { localStorage.removeItem(STORAGE_KEY); setState(initial); go(0); }}>
            {t('reset')}
          </button>
        </p>
      </div>

      {/* SENYAL: the live signal panel */}
      <aside aria-label={t('summary.title')} className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
        <QuotePanel quote={quote} verifying={server.loading} verified={Boolean(server.quote)} hasItems={items.length > 0} stepLabel={stepTitle} />
        <button type="button" onClick={() => setAdvisorOpen((v) => !v)} aria-expanded={advisorOpen} aria-controls="advisor-panel" className="mt-4 w-full rounded-full border border-line-strong px-5 py-3 text-sm hover:border-cyan hover:text-cyan">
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
          <label htmlFor={urlId} className="text-sm text-mist">{t('business.website')}</label>
          <div className="mt-2 flex gap-2">
            <input id={urlId} type="url" inputMode="url" placeholder="https://" value={answers.website ?? ''} onChange={(e) => setAnswers({ website: e.target.value })} className={inputCls} autoComplete="url" />
            <button type="button" onClick={analyze} disabled={!answers.website || !consent || status === 'loading'} className="shrink-0 rounded-lg border border-line-strong px-4 text-sm hover:border-cyan hover:text-cyan disabled:opacity-50">
              {status === 'loading' ? t('business.analyzing') : t('business.analyze')}
            </button>
          </div>
          <label className="mt-3 flex items-start gap-2 text-sm text-mist">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-cyan" />
            {t('business.analysisConsent')}
          </label>
          <div aria-live="polite">
            {status === 'error' ? <p className="mt-3 text-sm text-danger">{t('business.analysisError')}</p> : null}
            {analysis ? (
              <section className="mt-5 rounded-xl border border-line bg-night-800/50 p-5">
                <h3 className="text-sm font-semibold text-cyan">{t('business.analysisTitle')}</h3>
                {analysis.aiSummary ? <p className="mt-2 text-mist">{analysis.aiSummary}</p> : null}
                <ul className="mt-3 space-y-1.5 text-sm">
                  {analysis.findings.slice(0, 8).map((f) => (
                    <li key={f.key} className="flex gap-2">
                      <span aria-hidden className={f.severity === 'good' ? 'text-success' : f.severity === 'issue' ? 'text-danger' : 'text-warning'}>●</span>
                      <span className="text-mist">{f.message[locale]}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-mist-600">{t('business.analysisNote')}</p>
              </section>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ServiceRow({ product, locale, selected, onToggle, reason, units, onUnit }: { product: Product; locale: Locale; selected: boolean; onToggle: () => void; reason?: string; units?: Record<string, number>; onUnit: (key: string, v: number) => void }) {
  const t = useTranslations('configurator');
  const tp = useTranslations('common.price');
  const id = useId();
  return (
    <li className="py-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <label htmlFor={id} className="flex flex-1 cursor-pointer items-start gap-3">
          <input id={id} type="checkbox" checked={selected} onChange={onToggle} className="mt-1.5 h-5 w-5 shrink-0 accent-cyan" />
          <span>
            <span className="block text-lg font-semibold">
              {product.name[locale]}
              {reason ? <span className="ml-2 align-middle text-xs font-normal text-cyan">{t('services.recommended')}</span> : null}
            </span>
            <span className="block text-mist">{reason ?? product.summary[locale]}</span>
          </span>
        </label>
        <span className="tabular whitespace-nowrap text-mist">
          {product.priceIsFrom ? `${tp('from')} ` : ''}
          <span className="font-semibold text-ice">{formatEuros(product.monthlyPriceCents, locale)}</span>
          {tp('perMonth')}
        </span>
      </div>
      {selected && product.units.length ? (
        <div className="mt-4 flex flex-wrap gap-6 pl-8">
          {product.units.map((u) => {
            const value = Math.max(units?.[u.key] ?? u.included, u.included);
            return (
              <div key={u.key} className="flex items-center gap-3">
                <span className="text-sm text-mist" id={`${id}-${u.key}`}>{u.label[locale]}</span>
                <div role="group" aria-labelledby={`${id}-${u.key}`} className="flex items-center rounded-full border border-line-strong">
                  <button type="button" className="h-9 w-9 rounded-full text-lg hover:text-cyan disabled:opacity-40" disabled={value <= u.included} onClick={() => onUnit(u.key, value - u.step)} aria-label={t('services.decrease', { label: u.label[locale] })}>−</button>
                  <output className="tabular w-8 text-center" aria-live="polite">{value}</output>
                  <button type="button" className="h-9 w-9 rounded-full text-lg hover:text-cyan disabled:opacity-40" disabled={value >= u.max} onClick={() => onUnit(u.key, value + u.step)} aria-label={t('services.increase', { label: u.label[locale] })}>+</button>
                </div>
                <span className="text-xs text-mist-600">+{formatEuros(u.unitPriceCents, locale)}{tp('perMonth')}</span>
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
        <p role="status" className={`mt-4 rounded-lg border p-4 text-sm ${quote.netCents > ceiling ? 'border-warning/40 text-warning' : 'border-success/40 text-success'}`}>
          {quote.netCents > ceiling ? t('budget.over') : t('budget.fit')}
        </p>
      ) : null}
      <Group legend={t('budget.timeline')}>
        {timelines.map((x) => <Chip key={x} type="radio" name="timeline" checked={answers.timeline === x} onChange={() => setAnswers({ timeline: x })}>{t(`timelines.${x}`)}</Chip>)}
      </Group>
      <label className="mt-10 block max-w-2xl">
        <span className="text-lg font-semibold">{t('budget.notes')}</span>
        <textarea rows={4} maxLength={2000} value={answers.notes ?? ''} onChange={(e) => setAnswers({ notes: e.target.value })} className={`${inputCls} mt-3`} />
      </label>
    </div>
  );
}

function StepSend({ answers, items, bookingUrl, onReset }: { answers: Answers; items: Items; bookingUrl?: string; onReset: () => void }) {
  const t = useTranslations('configurator');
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
      <div role="status" className="rounded-2xl border border-cyan/40 bg-cyan/5 p-8">
        <h3 className="wdth-semi text-3xl font-semibold">{t('done.title')}</h3>
        <p className="mt-3 text-lg text-mist">{t('done.text', { name: result.name })}</p>
        {result.demo ? <p className="mt-3 text-sm text-warning">{t('done.demo')}</p> : null}
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={downloadPdf} disabled={pdf === 'loading'} className="rounded-full bg-action px-6 py-3.5 font-medium text-white hover:bg-action-hover disabled:opacity-60">
            {pdf === 'loading' ? t('done.pdfLoading') : t('done.pdf')}
          </button>
          {result.proposalToken ? (
            <Link href={{ pathname: '/proposta/[token]', params: { token: result.proposalToken } }} className="rounded-full border border-line-strong px-6 py-3.5 hover:border-cyan hover:text-cyan">
              {t('done.view')}
            </Link>
          ) : null}
          <button type="button" onClick={onReset} className="rounded-full px-6 py-3.5 text-mist hover:text-ice">{t('done.again')}</button>
        </div>
        {pdf === 'error' ? <p className="mt-3 text-sm text-danger">{t('done.pdfError')}</p> : null}
      </div>
    );
  }

  const field = (key: keyof typeof contact, type: string, autoComplete: string, required = false) => (
    <label className="block">
      <span className="text-sm text-mist">{t(`send.${key}`)}</span>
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
          <input type="checkbox" checked={consents.privacy} onChange={(e) => setConsents((c) => ({ ...c, privacy: e.target.checked }))} aria-invalid={errors.privacy ? true : undefined} aria-describedby={errors.privacy ? `${formId}-privacy-err` : undefined} className="mt-1 h-5 w-5 shrink-0 accent-cyan" />
          <span className="text-mist">{t.rich('send.privacy', { link: (c) => <Link href="/privadesa" className="text-cyan underline underline-offset-2" target="_blank">{c}</Link> })}</span>
        </label>
        {errors.privacy ? <p id={`${formId}-privacy-err`} className="text-sm text-danger">{errors.privacy}</p> : null}
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={consents.commercialEmail} onChange={(e) => setConsents((c) => ({ ...c, commercialEmail: e.target.checked }))} className="mt-1 h-5 w-5 shrink-0 accent-cyan" />
          <span className="text-mist">{t('send.commercialEmail')}</span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={consents.whatsapp} onChange={(e) => setConsents((c) => ({ ...c, whatsapp: e.target.checked }))} className="mt-1 h-5 w-5 shrink-0 accent-cyan" />
          <span className="text-mist">{t('send.whatsapp')}</span>
        </label>
      </fieldset>

      <fieldset className="mt-10 rounded-xl border border-line p-6">
        <legend className="px-2 text-lg font-semibold">{t('send.meeting')}</legend>
        {bookingUrl ? (
          <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full border border-line-strong px-5 py-2.5 text-sm hover:border-cyan hover:text-cyan">{t('send.meetingBook')}</a>
        ) : null}
        <p className="mt-4 text-sm text-mist">{t('send.meetingSlots')}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {slots.map((s, i) => (
            <label key={i} className="block">
              <span className="text-xs text-mist-600">{t('send.slot', { n: i + 1 })}</span>
              <input type="datetime-local" value={s} onChange={(e) => setSlots((xs) => xs.map((x, j) => (j === i ? e.target.value : x)))} className={`${inputCls} mt-1 [color-scheme:dark]`} />
            </label>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="mr-2 text-sm text-mist">{t('send.channel')}</span>
          {(['video', 'phone', 'in_person'] as const).map((c) => (
            <Chip key={c} type="radio" name="channel" checked={channel === c} onChange={() => setChannel(c)}>{t(`send.channels.${c}`)}</Chip>
          ))}
        </div>
      </fieldset>

      <button type="submit" disabled={status === 'sending'} className="mt-10 min-h-14 w-full rounded-full bg-action px-8 text-lg font-medium text-white hover:bg-action-hover disabled:opacity-60 sm:w-auto">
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
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-night-950">
      <div className="blueprint-fine border-b border-line p-6">
        <p className="text-sm text-mist">{t('title')}</p>
        <p className="wdth-expanded tabular mt-2 text-5xl font-bold tracking-tight" aria-live="polite" aria-atomic>
          {hasItems ? (
            <>
              {quote.indicative ? <span className="mr-1 text-lg font-normal text-mist">{tp('from')}</span> : null}
              {formatEuros(quote.netCents, locale)}
              <span className="text-lg font-normal text-mist">{tp('perMonth')}</span>
            </>
          ) : (
            <span className="text-2xl font-normal text-mist">—</span>
          )}
        </p>
        <p className="mt-1 text-sm text-mist-600">{tp('noVat')} · {stepLabel}</p>
      </div>
      {hasItems ? (
        <div className="p-6 text-sm">
          <ul className="space-y-2">
            {quote.lines.map((l) => (
              <li key={l.productId}>
                <div className="flex justify-between gap-4">
                  <span>{l.name[locale]}</span>
                  <span className="tabular">{formatEuros(l.monthlyCents, locale)}</span>
                </div>
                {l.extras.map((e) => (
                  <div key={e.key} className="flex justify-between gap-4 pl-3 text-mist-600">
                    <span>+ {e.quantity} · {e.label[locale]}</span>
                    <span className="tabular">{formatEuros(e.totalCents, locale)}</span>
                  </div>
                ))}
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-1 border-t border-line pt-4">
            <div className="flex justify-between"><dt className="text-mist">{t('net')}</dt><dd className="tabular">{formatEuros(quote.netCents, locale)}</dd></div>
            <div className="flex justify-between"><dt className="text-mist">{t('vat', { rate: Math.round(quote.vatRate * 100) })}</dt><dd className="tabular">{formatEuros(quote.vatCents, locale)}</dd></div>
            <div className="flex justify-between font-semibold"><dt>{t('total')}</dt><dd className="tabular">{formatEuros(quote.totalCents, locale)}</dd></div>
          </dl>
          {quote.minTermMonths ? <p className="mt-4 text-mist">{t('term', { months: quote.minTermMonths })}</p> : null}
          {quote.indicative ? <p className="mt-2 text-mist-600">{t('indicative')}</p> : null}
          {quote.requiresCustomQuote ? <p className="mt-2 text-warning">{t('custom')}</p> : null}
          <p className="mt-4 flex items-center gap-2 text-xs text-mist-600" aria-live="polite">
            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${verifying ? 'animate-pulse bg-warning' : verified ? 'bg-success' : 'bg-line-strong'}`} />
            {verifying ? t('verifying') : verified ? t('verified') : null}
          </p>
        </div>
      ) : (
        <p className="p-6 text-sm text-mist">{t('empty')}</p>
      )}
    </div>
  );
}
