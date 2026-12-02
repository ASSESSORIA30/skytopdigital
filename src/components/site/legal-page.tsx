import { Fragment } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { legal, legalUpdated, type LegalKind } from '@/content/legal';
import { PageIntro } from './page-intro';

/** Highlights [placeholders] so pending legal data is impossible to miss before launch. */
function withPlaceholders(text: string) {
  return text.split(/(\[[^\]]+\])/g).map((part, i) =>
    part.startsWith('[') ? <mark key={i} className="rounded bg-[#fff1dc] px-1 text-[#7a4600]">{part}</mark> : <Fragment key={i}>{part}</Fragment>,
  );
}

export async function LegalPage({ kind, locale }: { kind: LegalKind; locale: Locale }) {
  const t = await getTranslations('legal');
  const date = new Date(legalUpdated).toLocaleDateString(locale === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <PageIntro title={t(kind)} lead={t('updated', { date })} />
      <div className="container-site py-16">
        <p role="note" className="mb-12 max-w-[68ch] rounded-lg border border-warning/40 bg-warning/5 p-4 text-sm text-warning">{t('reviewNote')}</p>
        <div className="max-w-[72ch] space-y-12">
          {legal[kind][locale].map((s) => (
            <section key={s.h}>
              <h2 className="wdth-semi text-2xl font-semibold">{s.h}</h2>
              {s.p.map((p, i) => <p key={i} className="mt-4 text-lg leading-relaxed text-mist">{withPlaceholders(p)}</p>)}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
