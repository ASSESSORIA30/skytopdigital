import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';
import { PageIntro } from '@/components/site/page-intro';
import { ContactForm } from '@/components/contact/contact-form';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'contact.meta' });
  return pageMetadata({ href: '/contacte', locale, title: t('title'), description: t('description') });
}

export default async function ContactPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('contact');
  const tc = await getTranslations('common');
  return (
    <>
      <PageIntro title={t('title')} lead={t('lead')} />
      <div className="container-site grid gap-16 py-20 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="form-title" className="glass glass-rim rounded-[2rem] p-6 md:p-10">
          <h2 id="form-title" className="mb-8 text-3xl font-light tracking-tight text-ink">{t('formTitle')}</h2>
          <ContactForm />
        </section>
        <aside className="sky-backdrop self-start overflow-hidden rounded-[2rem] p-8 shadow-[var(--shadow-float)] lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
          <h2 className="text-xl font-semibold">{t('configureTitle')}</h2>
          <p className="mt-2 text-mist">{t('configureText')}</p>
          <Link href="/configurador" className="mt-6 inline-flex rounded-full bg-action px-6 py-3 font-medium text-white hover:bg-action-hover">{tc('cta.configure')}</Link>
        </aside>
      </div>
    </>
  );
}
