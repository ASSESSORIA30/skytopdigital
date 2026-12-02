import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getSessionUser } from '@/lib/auth';
import { isDemoMode } from '@/lib/demo';
import { features } from '@/lib/env';
import { buttonClass, noticeClass } from '@/components/admin/ui';
import { SkySymbol } from '@/components/brand/symbol';
import { LoginPanel, NewPasswordForm } from './_components/login-panel';
import { destinationFor, safeNext } from './_lib/next-path';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const KNOWN_ERRORS = new Set(['link_invalid']);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'portal.auth' });
  return { title: t('metaTitle'), robots: { index: false, follow: false } };
}

export default async function AccessPage({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations('portal.auth');
  const next = safeNext(typeof sp.next === 'string' ? sp.next : null);
  const mode = sp.mode === 'new-password' ? 'new-password' : 'login';
  const error = typeof sp.error === 'string' && KNOWN_ERRORS.has(sp.error) ? sp.error : undefined;

  let body: ReactNode;
  if (!features.supabase) {
    body = (
      <div className="space-y-4">
        <p role="status" className={`${noticeClass.warning} px-4 py-3 text-sm`}>{t('notConfigured')}</p>
        {isDemoMode ? (
          <Link href="/area-client" className={`${buttonClass('primary')} w-full`}>{t('viewDemo')}</Link>
        ) : null}
      </div>
    );
  } else {
    const user = await getSessionUser();
    if (mode === 'new-password') {
      body = user ? <NewPasswordForm locale={locale} /> : <LoginPanel next={next} locale={locale} initialError="session_expired" />;
    } else {
      if (user) redirect(destinationFor(user.role, next, locale));
      body = <LoginPanel next={next} locale={locale} initialError={error} />;
    }
  }

  return (
    <div className="sky-backdrop relative isolate flex min-h-dvh items-center justify-center overflow-hidden px-4 pt-[calc(var(--header-h)+2.5rem)] pb-16">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-[linear-gradient(to_bottom,transparent,rgb(245_249_253/0.85))]" />
      <div className="glass glass-rim w-full max-w-md rounded-[2rem] p-6 shadow-[var(--shadow-float)] sm:p-9">
        <div className="flex items-center gap-3">
          <SkySymbol className="h-11 w-11 shrink-0" />
          <p className="text-sm font-medium text-ink-soft">SkyTopDigital</p>
        </div>
        <h1 className="wdth-semi mt-5 text-[1.75rem] leading-tight font-semibold tracking-tight text-ink">{t('title')}</h1>
        <p className="mt-2 mb-7 text-[0.95rem] text-ink-soft">{t('intro')}</p>
        {body}
      </div>
    </div>
  );
}
