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
import { AcceptanceForm } from './acceptance-form';

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
};

type Params = Promise<{ locale: string; token: string }>;

async function load(token: string, locale: 'ca' | 'es'): Promise<{ p: PublicProposal; demo: boolean } | null> {
  if (!features.supabaseAdmin) return token === DEMO_PROPOSAL_TOKEN ? { p: demoProposal(locale), demo: true } : null;
  const p = await getProposalByToken(token);
  return p ? { p, demo: false } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'advisor' });
  return { title: t('proposal.metaTitle'), robots: { index: false, follow: false } };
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
    <div className="min-h-dvh bg-night-900 text-ice">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <img src="/brand/logo-dark-bg.svg" alt="SkyTopDigital" width={120} height={145} className="h-10 w-auto" />
          <p className="tabular text-sm text-mist">{p.number}</p>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
        {demo ? (
          <p role="status" className="mb-6 rounded-md border border-warning/40 bg-warning/5 px-4 py-2 text-sm text-warning">
            {t('proposal.demo')}
          </p>
        ) : null}

        <p className="text-sm uppercase tracking-[0.18em] text-cyan">{t('proposal.eyebrow')}</p>
        <h1 className="wdth-expanded mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{p.title}</h1>
        <p className="mt-3 text-mist">
          {t('proposal.for', { name: p.contact.name })}
          {p.contact.company ? ` · ${p.contact.company}` : ''} · {t('proposal.validUntil', { date: validUntil })}
        </p>

        {p.status === 'accepted' ? (
          <p role="status" className="mt-6 rounded-md border border-success/40 bg-success/5 px-4 py-3 text-success">
            {t('proposal.accepted', { name: p.acceptedName ?? '' })}
          </p>
        ) : p.expired ? (
          <p role="status" className="mt-6 rounded-md border border-warning/40 bg-warning/5 px-4 py-3 text-warning">
            {t('proposal.expired')}
          </p>
        ) : null}

        {p.summary ? (
          <section aria-labelledby="needs" className="mt-10">
            <h2 id="needs" className="wdth-semi text-xl font-semibold">{t('proposal.needs')}</h2>
            <p className="mt-3 max-w-3xl leading-relaxed text-mist">{p.summary}</p>
          </section>
        ) : null}

        <section aria-labelledby="services" className="mt-10">
          <h2 id="services" className="wdth-semi text-xl font-semibold">{t('proposal.services')}</h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[560px] text-left text-sm">
              <caption className="sr-only">{t('proposal.tableCaption')}</caption>
              <thead className="bg-night-800 text-xs text-mist">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">{t('proposal.service')}</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">{t('proposal.monthly')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {q.lines.map((l) => {
                  const product = byId.get(l.productId);
                  return (
                    <tr key={l.productId} className="align-top">
                      <th scope="row" className="px-4 py-4 font-normal">
                        <span className="font-semibold text-ice">{l.name[locale]}</span>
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
                      <td className="tabular px-4 py-4 text-right">
                        {l.requiresCustomQuote ? t('proposal.custom') : `${l.priceIsFrom ? `${t('proposal.from')} ` : ''}${eur(l.monthlyCents)}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <dl className="ml-auto mt-4 max-w-sm space-y-1 text-sm">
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
            <div className="flex justify-between border-t border-line-strong pt-2 text-base">
              <dt>{t('proposal.total')}</dt>
              <dd className="tabular wdth-semi font-semibold">{eur(q.totalCents)}</dd>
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
            className="mt-6 inline-flex min-h-11 items-center rounded-md border border-line-strong px-4 text-sm font-medium hover:border-cyan hover:text-cyan"
          >
            {t('proposal.downloadPdf')}
          </a>
        </section>

        {open ? (
          <section aria-labelledby="accept" className="mt-12 rounded-lg border border-line bg-night-800/60 p-6 sm:p-8">
            <h2 id="accept" className="wdth-semi text-xl font-semibold">{t('proposal.accept.title')}</h2>
            <p className="mt-2 max-w-2xl text-sm text-mist">{t('proposal.accept.intro')}</p>
            <AcceptanceForm token={p.token} locale={locale} demo={demo} />
          </section>
        ) : null}
      </main>
    </div>
  );
}
