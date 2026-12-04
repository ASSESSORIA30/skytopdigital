import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { SoundCompare } from '@/components/proto/sound-compare';
import type { Locale } from '@/i18n/routing';

export const metadata: Metadata = { title: 'So dels prototips', robots: { index: false, follow: false } };

export default async function SoundPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SoundCompare locale={locale} />;
}
