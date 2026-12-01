'use client';

import { useId, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

const input = 'mt-2 w-full rounded-lg border border-line-strong bg-night-950 px-4 py-3 text-ice placeholder:text-mist-600 focus:border-cyan focus:outline-none aria-[invalid=true]:border-danger';

/** Contact form. Reuses the lead endpoint (no products selected) so every contact lands in the CRM. */
export function ContactForm() {
  const t = useTranslations('contact');
  const locale = useLocale();
  const id = useId();
  const honeypot = useRef<HTMLInputElement>(null);
  const [v, setV] = useState({ name: '', email: '', phone: '', company: '', website: '', message: '' });
  const [analysis, setAnalysis] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [commercial, setCommercial] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'demo' | 'error'>('idle');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (v.name.trim().length < 2) errs.name = t('required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errs.email = t('invalidEmail');
    if (v.message.trim().length < 5) errs.message = t('required');
    if (!privacy) errs.privacy = t('privacyRequired');
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale,
          contact: { name: v.name, email: v.email, phone: v.phone, company: v.company, website: v.website },
          answers: { source: 'contact_form', message: v.message, freeWebsiteAnalysis: analysis, website: v.website || undefined },
          items: [],
          consents: { privacy: true, commercialEmail: commercial, whatsapp: false },
          honeypot: honeypot.current?.value ?? '',
        }),
      });
      const data = (await res.json()) as { ok?: boolean; demo?: boolean };
      if (!res.ok || !data.ok) throw new Error();
      setStatus(data.demo ? 'demo' : 'sent');
    } catch {
      setStatus('error');
    }
  };

  if (status === 'sent' || status === 'demo') {
    return (
      <div role="status" className="rounded-2xl border border-cyan/40 bg-cyan/5 p-8">
        <p className="text-xl font-semibold">{t('sent')}</p>
        {status === 'demo' ? <p className="mt-2 text-sm text-warning">{t('demo')}</p> : null}
      </div>
    );
  }

  const field = (key: keyof typeof v, label: string, type = 'text', autoComplete?: string) => (
    <label className="block">
      <span className="text-sm text-mist">{label}</span>
      <input type={type} name={key} autoComplete={autoComplete} value={v[key]} onChange={(e) => setV((s) => ({ ...s, [key]: e.target.value }))} aria-invalid={errors[key] ? true : undefined} aria-describedby={errors[key] ? `${id}-${key}` : undefined} className={input} />
      {errors[key] ? <span id={`${id}-${key}`} className="mt-1 block text-sm text-danger">{errors[key]}</span> : null}
    </label>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        {field('name', t('name'), 'text', 'name')}
        {field('email', t('email'), 'email', 'email')}
        {field('phone', t('phone'), 'tel', 'tel')}
        {field('company', t('company'), 'text', 'organization')}
      </div>
      {field('website', t('website'), 'url', 'url')}
      <label className="block">
        <span className="text-sm text-mist">{t('message')}</span>
        <textarea rows={5} name="message" value={v.message} onChange={(e) => setV((s) => ({ ...s, message: e.target.value }))} aria-invalid={errors.message ? true : undefined} aria-describedby={errors.message ? `${id}-message` : undefined} className={input} maxLength={4000} />
        {errors.message ? <span id={`${id}-message`} className="mt-1 block text-sm text-danger">{errors.message}</span> : null}
      </label>
      <input ref={honeypot} type="text" name="website_url" tabIndex={-1} autoComplete="off" aria-hidden className="absolute left-[-9999px] h-0 w-0 opacity-0" />
      <label className="flex items-start gap-3"><input type="checkbox" checked={analysis} onChange={(e) => setAnalysis(e.target.checked)} className="mt-1 h-5 w-5 accent-cyan" /><span className="text-mist">{t('freeAnalysis')}</span></label>
      <label className="flex items-start gap-3">
        <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} aria-invalid={errors.privacy ? true : undefined} aria-describedby={errors.privacy ? `${id}-privacy` : undefined} className="mt-1 h-5 w-5 accent-cyan" />
        <span className="text-mist">{t.rich('privacy', { link: (c) => <Link href="/privadesa" className="text-cyan underline underline-offset-2">{c}</Link> })}</span>
      </label>
      {errors.privacy ? <p id={`${id}-privacy`} className="text-sm text-danger">{errors.privacy}</p> : null}
      <label className="flex items-start gap-3"><input type="checkbox" checked={commercial} onChange={(e) => setCommercial(e.target.checked)} className="mt-1 h-5 w-5 accent-cyan" /><span className="text-mist">{t('commercialEmail')}</span></label>
      <button type="submit" disabled={status === 'sending'} className="min-h-13 rounded-full bg-electric px-8 py-3.5 font-medium text-white hover:bg-electric-400 disabled:opacity-60">
        {status === 'sending' ? t('sending') : t('submit')}
      </button>
      {status === 'error' ? <p role="alert" className="text-danger">{t('error')}</p> : null}
    </form>
  );
}
