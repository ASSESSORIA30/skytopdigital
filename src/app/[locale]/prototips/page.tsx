import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { CreativeShowcase } from '@/components/proto/creative-showcase';
import type { Locale } from '@/i18n/routing';

export const metadata: Metadata = { title: 'Imagina la teva web', robots: { index: false, follow: false } };

export default async function PrototypesIndex({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CreativeShowcase locale={locale} standalone />;
}
