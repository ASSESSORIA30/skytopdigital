import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { after } from 'next/server';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { features } from '@/lib/env';
import { loadCatalog } from '@/lib/catalog/load';
import { formatEuros } from '@/lib/pricing/engine';
import { DEMO_PROPOSAL_TOKEN, demoProposal } from '@/lib/demo/sales';
import { getProposalByToken, recordProposalView, type PublicProposal } from '@/lib/sales/proposals';
import { buttonClass, surfaceClass } from '@/components/admin/ui';
import { AcceptanceForm } from './acceptance-form';

type Params = Promise<{ locale: string; token: string }>;

async function load(token: string, locale: 'ca' | 'es'): Promise<{ p: PublicProposal; demo: boolean } | null> {
  if (!features.supabaseAdmin) return token === DEMO_PROPOSAL_TOKEN ? { p: demoProposal(locale), demo: true } : null;
  const p = await getProposalByToken(token);
  return p ? { p, demo: false } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'advisor' });
  return { title: t('proposal.metaTitle'), robots: { index: false, follow: false, nocache: true }, referrer: 'no-referrer' };
}

export default async function ProposalPage({ params }: { params: Params }) {
  const { locale: rawLocale, token } = await params;
  const locale = rawLocale === 'es' ? 'es' : 'ca';
  setRequestLocale(locale);
  const loaded = await load(token, locale);
  if (!loaded) notFound();
  const { p, demo } = loaded;
  const [t, catalog] = await Promise.all([getTranslations({ locale, namespace: 'advisor' }), loadCatalog()]);

  if (!demo) {
    const ua = (await headers()).get('user-agent');
    after(() => recordProposalView(p, { userAgent: ua }));
  }

  const q = p.quote;
  const eur = (c: number) => formatEuros(c, locale);
  const byId = new Map(catalog.products.map((x) => [x.id, x]));
  const dateFmt = new Intl.DateTimeFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const validUntil = dateFmt.format(new Date(`${p.validUntil}T12:00:00Z`));
  const pdfHref = `/api/proposals/${p.token}/pdf${demo ? `?locale=${locale}` : ''}`;
  const open = !p.expired && p.status !== 'accepted' && p.status !== 'rejected';

  return (
    <div className="relative isolate min-h-dvh text-ink">
      <div
        aria-hidden
        className="sky-backdrop pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem] opacity-60 [mask-image:linear-gradient(to_bottom,#000_0%,rgb(0_0_0/0.5)_50%,transparent_100%)]"
      />
      <div className="mx-auto max-w-5xl px-5 pt-[calc(var(--header-h)+2.5rem)] pb-16 sm:pt-[calc(var(--header-h)+4rem)]">
        {demo ? (
          <p role="status" className="mb-8 rounded-xl border border-warning/25 bg-[#fff6e6] px-4 py-2.5 text-sm text-warning">
            {t('proposal.demo')}
          </p>
        ) : null}

        <p className="inline-flex rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-electric-ink shadow-[0_1px_2px_rgb(0_40_100/0.08)]">{t('proposal.eyebrow')} · <span className="tabular">{p.number}</span></p>
        <h1 className="wdth-expanded mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{p.title}</h1>
        <p className="mt-3 text-ink-soft">
          {t('proposal.for', { name: p.contact.name })}
          {p.contact.company ? ` · ${p.contact.company}` : ''} · {t('proposal.validUntil', { date: validUntil })}
        </p>

        {p.status === 'accepted' ? (
          <p role="status" className="mt-6 rounded-xl border border-success/25 bg-[#e3f5ec] px-4 py-3 text-success">
            {t('proposal.accepted', { name: p.acceptedName ?? '' })}
          </p>
        ) : p.expired ? (
          <p role="status" className="mt-6 rounded-xl border border-warning/25 bg-[#fff6e6] px-4 py-3 text-warning">
            {t('proposal.expired')}
          </p>
        ) : null}

        {p.summary ? (
          <section aria-labelledby="needs" className="mt-10">
            <h2 id="needs" className="wdth-semi text-xl font-semibold">{t('proposal.needs')}</h2>
            <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">{p.summary}</p>
          </section>
        ) : null}

        <section aria-labelledby="services" className="mt-10">
          <h2 id="services" className="wdth-semi text-xl font-semibold">{t('proposal.services')}</h2>
          <div className={`mt-4 overflow-x-auto ${surfaceClass}`} tabIndex={0} role="region" aria-label={locale === 'es' ? 'Servicios de la propuesta' : 'Serveis de la proposta'}>
            <table className="w-full min-w-[560px] text-left text-sm">
              <caption className="sr-only">{t('proposal.tableCaption')}</caption>
              <thead className="border-b border-line bg-[#f4f8fc] text-[0.72rem] tracking-[0.04em] text-ink-soft uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">{t('proposal.service')}</th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold">{t('proposal.monthly')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {q.lines.map((l) => {
                  const product = byId.get(l.productId);
                  return (
                    <tr key={l.productId} className="align-top">
                      <th scope="row" className="px-5 py-5 font-normal">
                        <span className="font-semibold text-ink">{l.name[locale]}</span>
                        {product ? <span className="mt-1 block text-mist">{product.summary[locale]}</span> : null}
                        {product?.includes[locale].length ? (
                          <ul className="mt-2 grid gap-x-6 gap-y-1 text-xs text-mist sm:grid-cols-2">
                            {product.includes[locale].map((i) => (
                              <li key={i}>· {i}</li>
                            ))}
                          </ul>
                        ) : null}
                        {product?.limits.length ? (
                          <p className="mt-2 text-xs text-mist-600">
                            {t('proposal.limits')}: {product.limits.map((x) => x.label[locale]).join(' · ')}
                          </p>
                        ) : null}
                        {l.extras.map((e) => (
                          <p key={e.key} className="mt-1 text-xs text-mist">
                            + {e.quantity} {e.label[locale]} × {eur(e.unitPriceCents)}
                          </p>
                        ))}
                        {l.minTermMonths > 0 ? (
                          <p className="mt-1 text-xs text-mist-600">{t('proposal.minTerm', { months: l.minTermMonths })}</p>
                        ) : null}
                      </th>
                      <td className="tabular px-5 py-5 text-right font-semibold whitespace-nowrap text-ink">
                        {l.requiresCustomQuote ? t('proposal.custom') : `${l.priceIsFrom ? `${t('proposal.from')} ` : ''}${eur(l.monthlyCents)}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <dl className={`ml-auto mt-4 max-w-sm space-y-1.5 p-5 text-sm ${surfaceClass}`}>
            {q.discount ? (
              <div className="flex justify-between">
                <dt className="text-mist">{t('proposal.discount', { percent: q.discount.percent })}</dt>
                <dd className="tabular">−{eur(q.discount.cents)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt className="text-mist">{t('proposal.net')}</dt>
              <dd className="tabular font-semibold">{eur(q.netCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-mist">{t('proposal.vat', { rate: Math.round(q.vatRate * 100) })}</dt>
              <dd className="tabular">{eur(q.vatCents)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2.5 text-base text-ink">
              <dt>{t('proposal.total')}</dt>
              <dd className="tabular wdth-semi text-lg font-semibold text-electric-ink">{eur(q.totalCents)}</dd>
            </div>
            <div className="flex justify-between text-xs text-mist">
              <dt>{t('proposal.minTermLabel')}</dt>
              <dd>{q.minTermMonths > 0 ? t('proposal.months', { months: q.minTermMonths }) : t('proposal.noTerm')}</dd>
            </div>
          </dl>
          {q.indicative ? <p className="mt-4 text-sm text-mist">{t('proposal.indicative')}</p> : null}
        </section>

        <section aria-labelledby="conditions" className="mt-10">
          <h2 id="conditions" className="wdth-semi text-xl font-semibold">{t('proposal.conditions')}</h2>
          <ul className="mt-3 max-w-3xl list-disc space-y-1 pl-5 text-sm text-mist">
            {catalog.terms.notes[locale].map((n) => (
              <li key={n}>{n}</li>
            ))}
            <li>{t('proposal.validity', { date: validUntil })}</li>
            <li>{t('proposal.human')}</li>
          </ul>
          <a
            href={pdfHref}
            className={`mt-6 ${buttonClass('secondary')} min-h-11`}
          >
            {t('proposal.downloadPdf')}
          </a>
        </section>

        {open ? (
          <section aria-labelledby="accept" className="mt-12 rounded-[1.75rem] border border-sky-200 bg-[linear-gradient(160deg,#eef7ff,#ffffff_60%)] p-6 shadow-[0_24px_60px_-30px_rgb(0_60_140/0.35)] sm:p-9">
            <h2 id="accept" className="wdth-semi text-xl font-semibold">{t('proposal.accept.title')}</h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-soft">{t('proposal.accept.intro')}</p>
            <AcceptanceForm token={p.token} locale={locale} demo={demo} />
          </section>
        ) : null}
      </div>
    </div>
  );
}
