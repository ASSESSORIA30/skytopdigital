'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { Catalog } from '@/lib/catalog/types';
import { CONCEPTS, type Concept } from '@/components/proto/types';
import { creativeStyles } from '@/components/proto/styles';
import { formatEuros, type Quote } from '@/lib/pricing/engine';

const NEEDS = ['web-new', 'web-redesign', 'shop', 'software', 'automation', 'ai'] as const;
type Need = (typeof NEEDS)[number];
const WEB_NEEDS: Need[] = ['web-new', 'web-redesign', 'shop'];
const CUSTOM_NEEDS: Need[] = ['software', 'automation', 'ai'];
const LEVELS = ['auto', 'web-essential', 'web-premium', 'web-signature'] as const;
type Level = (typeof LEVELS)[number];

/** Transparent rule: a shop needs Signature; otherwise Premium is the default recommendation. */
export function recommendPlan(needs: Need[], level: Level): string | null {
  if (!needs.some((n) => WEB_NEEDS.includes(n))) return null;
  if (level !== 'auto') return level;
  return needs.includes('shop') ? 'web-signature' : 'web-premium';
}

const input = 'mt-2 w-full rounded-2xl border border-line-strong bg-white px-4 py-3.5 text-ink placeholder:text-ink-faint focus:border-action focus:outline-none focus:ring-4 focus:ring-sky-100 aria-[invalid=true]:border-danger';

interface SimpleConfiguratorProps {
  catalog: Catalog;
  preselect?: string;
  initialStyles?: Concept[];
  initialWeb?: boolean;
  requestedEffect?: 'cyborg-reveal';
  bookingUrl?: string;
  /** How the visitor arrived: `case:<slug>`, `plan:<id>`, `styles` or `direct`. Sent with the request. */
  entry?: string;
  /** Portfolio case the visitor came from, shown as the reference of the request. */
  reference?: { slug: string; name: string };
}

interface Received {
  answers: Record<string, unknown>;
  items: { productId: string }[];
  quote: { lines: { productId: string; monthlyCents: number; minTermMonths: number }[]; netCents: number };
}

export function SimpleConfigurator({ catalog, preselect, initialStyles = [], initialWeb, requestedEffect, bookingUrl, entry = 'direct', reference }: SimpleConfiguratorProps) {
  const t = useTranslations('configurator');
  const locale = useLocale() as Locale;
  const formId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const preLevel = (LEVELS as readonly string[]).includes(preselect ?? '') ? (preselect as Level) : 'auto';
  const [step, setStep] = useState(0);
  const [needs, setNeeds] = useState<Need[]>(preLevel !== 'auto' || initialWeb ? ['web-new'] : []);
  const [styles, setStyles] = useState(initialStyles);
  const [level, setLevel] = useState<Level>(preLevel);
  const [f, setF] = useState({ name: '', email: '', phone: '', company: '', sector: '', website: '', message: '' });
  const [consents, setConsents] = useState({ privacy: false, commercialEmail: false, whatsapp: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<Quote | null>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle');
  const [done, setDone] = useState<{ demo?: boolean; received?: Received } | null>(null);
  const [pdf, setPdf] = useState<'idle' | 'loading' | 'error'>('idle');

  const plan = recommendPlan(needs, level);
  // A server quote only counts if it matches the plan currently recommended.
  const verifiedQuote = quote && quote.lines[0]?.productId === plan ? quote : null;
  const product = useMemo(() => catalog.products.find((p) => p.id === plan), [catalog, plan]);
  const custom = needs.filter((n) => CUSTOM_NEEDS.includes(n));
  const wantsWeb = needs.some((n) => WEB_NEEDS.includes(n));

  // The amount shown in the result always comes from the server.
  useEffect(() => {
    if (step !== 2 || !plan) return;
    const ctrl = new AbortController();
    fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [{ productId: plan }] }), signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((q: Quote | null) => setQuote(q))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [step, plan]);

  const go = (n: number) => {
    setStep(n);
    requestAnimationFrame(() => heading.current?.focus());
  };
  const toggle = (n: Need) => setNeeds((xs) => (xs.includes(n) ? xs.filter((x) => x !== n) : [...xs, n]));

  const validateStep = () => {
    const e: Record<string, string> = {};
    if (step === 0 && !needs.length) e.needs = t('needs.required');
    if (step === 1) {
      if (f.name.trim().length < 2) e.name = t('business.requiredField');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = t('business.invalidEmail');
      if (f.company.trim().length < 2) e.company = t('business.requiredField');
      if (!consents.privacy) e.privacy = t('business.privacyRequired');
    }
    setErrors(e);
    if (Object.keys(e).length) requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    return !Object.keys(e).length;
  };

  const submit = async () => {
    setStatus('sending');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale,
          contact: { name: f.name, email: f.email, phone: f.phone, company: f.company, website: f.website },
          answers: {
            source: 'configurator',
            needs,
            level,
            sector: f.sector || undefined,
            message: f.message || undefined,
            customQuote: custom,
            creativeStyles: wantsWeb && styles.length ? styles : undefined,
            entry,
            visualEffect: requestedEffect,
            referenceProject: reference?.slug,
          },
          items: plan ? [{ productId: plan }] : [],
          consents: { privacy: true, commercialEmail: consents.commercialEmail, whatsapp: consents.whatsapp },
          honeypot: honeypot.current?.value ?? '',
        }),
      });
      const data = (await res.json()) as { ok?: boolean; demo?: boolean; received?: Received };
      if (!res.ok || !data.ok) throw new Error();
      setDone({ demo: data.demo, received: data.received });
      setStatus('idle');
    } catch {
      setStatus('error');
    }
  };

  const downloadPdf = async () => {
    if (!plan) return;
    setPdf('loading');
    try {
      const res = await fetch('/api/proposals/pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ locale, contact: { name: f.name, company: f.company, email: f.email, website: f.website }, items: [{ productId: plan }] }) });
      if (!res.ok) throw new Error();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(await res.blob());
      a.download = locale === 'ca' ? 'proposta-skytopdigital.pdf' : 'propuesta-skytopdigital.pdf';
      a.click();
      URL.revokeObjectURL(a.href);
      setPdf('idle');
    } catch {
      setPdf('error');
    }
  };

  if (done) {
    return (
      <div role="status" className="glass glass-rim rounded-[2.2rem] p-8 md:p-12">
        <h2 className="text-4xl font-light tracking-tight text-ink">{t('done.title', { name: f.name.split(' ')[0] ?? f.name })}</h2>
        <p className="mt-3 text-lg text-ink-soft">{t('done.text')}</p>
        {done.demo ? <p className="mt-3 text-sm text-warning">{t('done.demo')}</p> : null}
        {done.demo && done.received ? (
          <details className="mt-6 rounded-2xl bg-white/80 p-5 text-sm text-ink shadow-[0_0_0_1px_rgb(10_26_58/0.08)]" data-testid="received">
            <summary className="cursor-pointer font-medium">{t('done.received')}</summary>
            <dl className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
              <dt className="text-ink-faint">{t('done.receivedPlan')}</dt>
              <dd className="tabular">{done.received.quote.lines.map((l) => `${l.productId} · ${formatEuros(l.monthlyCents, locale)}${t('result.perMonth')}`).join(', ') || '—'}</dd>
              <dt className="text-ink-faint">{t('done.receivedEntry')}</dt>
              <dd>{String(done.received.answers.entry ?? '—')}{done.received.answers.referenceProject ? ` · ${String(done.received.answers.referenceProject)}` : ''}</dd>
              <dt className="text-ink-faint">{t('done.receivedNeeds')}</dt>
              <dd>{(done.received.answers.needs as string[] | undefined)?.join(', ') || '—'}</dd>
              <dt className="text-ink-faint">{t('done.receivedStyles')}</dt>
              <dd>{(done.received.answers.creativeStyles as string[] | undefined)?.join(', ') || '—'}</dd>
            </dl>
          </details>
        ) : null}
        <div className="mt-8 flex flex-wrap gap-3">
          {bookingUrl ? <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className="rounded-full bg-action px-6 py-3.5 font-medium text-white hover:bg-action-hover">{t('done.book')}</a> : null}
          {plan ? (
            <button type="button" onClick={downloadPdf} disabled={pdf === 'loading'} className="rounded-full bg-white px-6 py-3.5 font-medium text-ink shadow-[0_0_0_1px_rgb(10_26_58/0.1)] hover:bg-sky-50 disabled:opacity-60">
              {pdf === 'loading' ? t('done.pdfLoading') : t('done.pdf')}
            </button>
          ) : null}
        </div>
        {pdf === 'error' ? <p className="mt-3 text-sm text-danger">{t('done.pdfError')}</p> : null}
      </div>
    );
  }

  const field = (key: keyof typeof f, label: string, type = 'text', autoComplete?: string, area = false) => (
    <label className={area ? 'block sm:col-span-2' : 'block'}>
      <span className="text-sm font-medium text-ink">{label}</span>
      {area ? (
        <textarea rows={3} maxLength={1500} value={f[key]} onChange={(e) => setF((s) => ({ ...s, [key]: e.target.value }))} className={input} />
      ) : (
        <input type={type} autoComplete={autoComplete} value={f[key]} onChange={(e) => setF((s) => ({ ...s, [key]: e.target.value }))} aria-invalid={errors[key] ? true : undefined} aria-describedby={errors[key] ? `${formId}-${key}` : undefined} className={input} />
      )}
      {errors[key] ? <span id={`${formId}-${key}`} className="mt-1 block text-sm text-danger">{errors[key]}</span> : null}
    </label>
  );

  return (
    <div className="glass glass-rim rounded-[2.2rem] p-6 md:p-10">
      <ol className="mb-8 flex flex-wrap gap-2" aria-label={t('stepOf', { current: step + 1, total: 3 })}>
        {(['needs', 'business', 'result'] as const).map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm ${i === step ? 'bg-navy text-white' : i < step ? 'bg-sky-100 text-electric-ink' : 'bg-white/70 text-ink-faint'}`}>
            <span className="tabular font-semibold">{i + 1}</span>
            {t(`steps.${s}`)}
          </li>
        ))}
      </ol>

      {reference ? (
        <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm text-ink shadow-[0_0_0_1px_rgb(10_26_58/0.08)]">
          <span className="text-ink-faint">{t('reference')}</span> <span className="font-medium">{reference.name}</span>
        </p>
      ) : null}
      {requestedEffect === 'cyborg-reveal' ? (
        <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-medium text-ink shadow-[0_0_0_1px_rgb(10_26_58/0.08)]">
          {locale === 'ca' ? 'Efecte seleccionat: Humà → Cíborg (revelat fluid)' : 'Efecto seleccionado: Humano → Cíborg (revelado fluido)'}
        </p>
      ) : null}
      <h2 ref={heading} tabIndex={-1} className="text-3xl font-light tracking-tight text-ink focus:outline-none md:text-4xl">
        <span className="sr-only">{t('stepOf', { current: step + 1, total: 3 })}: </span>
        {step === 0 ? t('needs.title') : step === 1 ? t('business.title') : t('result.title')}
      </h2>

      {step === 0 ? (
        <div className="mt-6">
          <fieldset aria-describedby={errors.needs ? `${formId}-needs` : undefined}>
            <legend className="text-ink-soft">{t('needs.hint')}</legend>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {NEEDS.map((n) => (
                <label key={n} className="cursor-pointer">
                  <input type="checkbox" checked={needs.includes(n)} onChange={() => toggle(n)} className="peer sr-only" />
                  <span className="flex min-h-16 items-center gap-3 rounded-2xl bg-white px-5 py-4 text-ink shadow-[0_0_0_1px_rgb(10_26_58/0.08)] transition-all peer-checked:shadow-[0_0_0_2px_var(--color-action),0_14px_30px_-18px_rgb(0_112_224/0.7)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action">
                    <span aria-hidden className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${needs.includes(n) ? 'border-action bg-action text-white' : 'border-line-strong'}`}>
                      {needs.includes(n) ? <svg viewBox="0 0 20 20" className="h-3.5 w-3.5"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}
                    </span>
                    {t(`needs.options.${n}`)}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {errors.needs ? <p id={`${formId}-needs`} className="mt-3 text-sm text-danger" role="alert">{errors.needs}</p> : null}
          {wantsWeb ? (
            <fieldset className="mt-8">
              <legend className="text-lg font-semibold text-ink">{t('styles.title')}</legend>
              <p className="mt-2 text-ink-soft">{t('styles.hint')}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {CONCEPTS.map((concept) => (
                  <label key={concept} className="cursor-pointer">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={styles.includes(concept)}
                      onChange={(event) => {
                        const checked = event.currentTarget.checked;
                        setStyles((current) => checked ? [...current, concept] : current.filter((value) => value !== concept));
                      }}
                    />
                    <span className="flex items-center gap-2 rounded-full border border-line-strong bg-white px-5 py-3 text-sm font-semibold text-ink peer-checked:border-action peer-checked:bg-sky-100 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action">
                      <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: creativeStyles[concept].palette[2] }} aria-hidden />
                      {creativeStyles[concept].name}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          {wantsWeb ? (
            <fieldset className="mt-10">
              <legend className="text-lg font-semibold text-ink">{t('needs.levelTitle')}</legend>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {LEVELS.map((l) => {
                  const p = catalog.products.find((x) => x.id === l);
                  return (
                    <label key={l} className="cursor-pointer">
                      <input type="radio" name={`${formId}-level`} checked={level === l} onChange={() => setLevel(l)} className="peer sr-only" />
                      <span className="block h-full rounded-2xl bg-white px-5 py-4 shadow-[0_0_0_1px_rgb(10_26_58/0.08)] transition-all peer-checked:shadow-[0_0_0_2px_var(--color-action)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-ink">{t(`needs.levels.${l}`)}</span>
                          {p ? <span className="tabular text-sm text-ink-soft">{formatEuros(p.monthlyPriceCents, locale)}{t('result.perMonth')}</span> : null}
                        </span>
                        <span className="mt-1 block text-sm text-ink-soft">{t(`needs.levelHints.${l}`)}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ) : null}
        </div>
      ) : null}

      {step === 1 ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {field('name', t('business.name'), 'text', 'name')}
          {field('email', t('business.email'), 'email', 'email')}
          {field('company', t('business.company'), 'text', 'organization')}
          {field('phone', t('business.phone'), 'tel', 'tel')}
          {field('sector', t('business.sector'))}
          {field('website', t('business.website'), 'url', 'url')}
          {field('message', t('business.message'), 'text', undefined, true)}
          <input ref={honeypot} type="text" name="website_url" tabIndex={-1} autoComplete="off" aria-hidden className="absolute left-[-9999px] h-0 w-0 opacity-0" />
          <div className="space-y-3 sm:col-span-2">
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={consents.privacy} onChange={(e) => setConsents((c) => ({ ...c, privacy: e.target.checked }))} aria-invalid={errors.privacy ? true : undefined} aria-describedby={errors.privacy ? `${formId}-privacy` : undefined} className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-action)]" />
              <span className="text-ink-soft">{t.rich('business.privacy', { link: (c) => <Link href="/privadesa" className="font-medium text-action underline underline-offset-2">{c}</Link> })}</span>
            </label>
            {errors.privacy ? <p id={`${formId}-privacy`} className="text-sm text-danger">{errors.privacy}</p> : null}
            <label className="flex items-start gap-3"><input type="checkbox" checked={consents.commercialEmail} onChange={(e) => setConsents((c) => ({ ...c, commercialEmail: e.target.checked }))} className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-action)]" /><span className="text-ink-soft">{t('business.commercialEmail')}</span></label>
            <label className="flex items-start gap-3"><input type="checkbox" checked={consents.whatsapp} onChange={(e) => setConsents((c) => ({ ...c, whatsapp: e.target.checked }))} className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-action)]" /><span className="text-ink-soft">{t('business.whatsapp')}</span></label>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          {product ? (
            <div className="rounded-[1.8rem] bg-navy p-7 text-white md:p-9">
              <p className="text-sky-100">{t('result.planLead')}</p>
              <p className="mt-2 text-4xl font-semibold tracking-tight">{product.name[locale]}</p>
              <p className="mt-6 flex items-baseline gap-1" aria-live="polite">
                <span className="tabular text-6xl font-semibold tracking-tight">{formatEuros(verifiedQuote?.netCents ?? product.monthlyPriceCents, locale)}</span>
                <span className="text-sky-100">{t('result.perMonth')} · {t('result.noVat')}</span>
              </p>
              <p className="mt-2 text-sm text-sky-200">{t('result.term', { months: product.minTermMonths })}{verifiedQuote ? ` · ${t('result.verified')}` : ''}</p>
              <p className="mt-6 text-sm font-medium text-sky-100">{t('result.includes')}</p>
              <ul className="mt-2 space-y-1.5 text-[0.95rem]">
                {product.includes[locale].map((i) => <li key={i} className="flex gap-2"><span aria-hidden className="text-sky-200">✓</span>{i}</li>)}
              </ul>
            </div>
          ) : (
            <div className="rounded-[1.8rem] bg-white p-7 text-ink-soft shadow-[0_0_0_1px_rgb(10_26_58/0.06)]">{t('result.noWeb')}</div>
          )}
          <div className="space-y-5">
            {custom.length ? (
              <div className="rounded-[1.8rem] bg-white p-7 shadow-[0_0_0_1px_rgb(10_26_58/0.06)]">
                <p className="text-lg font-semibold text-ink">{t('result.customTitle')}</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {custom.map((n) => <li key={n} className="rounded-full bg-sky-100 px-3 py-1.5 text-sm font-medium text-electric-ink">{t(`needs.options.${n}`)}</li>)}
                </ul>
                <p className="mt-3 text-ink-soft">{t('result.customText')}</p>
              </div>
            ) : null}
            <button type="button" onClick={submit} disabled={status === 'sending'} className="w-full rounded-full bg-action px-8 py-4 text-lg font-medium text-white shadow-[0_14px_30px_-12px_rgb(0_112_224/0.75)] hover:bg-action-hover disabled:opacity-60">
              {status === 'sending' ? t('result.sending') : t('result.send')}
            </button>
            {status === 'error' ? <p role="alert" className="text-danger">{t('result.error')}</p> : null}
            <button type="button" onClick={() => go(0)} className="w-full text-sm text-ink-soft underline-offset-4 hover:underline">{t('result.change')}</button>
          </div>
        </div>
      ) : null}

      {step < 2 ? (
        <div className="mt-10 flex items-center justify-between gap-4 border-t border-line pt-6">
          <button type="button" onClick={() => go(step - 1)} className={`min-h-11 rounded-full px-5 text-ink-soft hover:text-ink ${step === 0 ? 'invisible' : ''}`}>{t('back')}</button>
          <button type="button" onClick={() => validateStep() && go(step + 1)} className="min-h-12 rounded-full bg-action px-8 font-medium text-white hover:bg-action-hover">
            {t('next')}<span className="sr-only">: {t(`steps.${step === 0 ? 'business' : 'result'}`)}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
