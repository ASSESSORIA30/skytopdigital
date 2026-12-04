import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { RestaurantMenu } from './restaurant-menu';

export const metadata = { title: 'Caliu · Carta interactiva', robots: { index: false, follow: false } };

export default async function CartaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <RestaurantMenu locale={locale} />;
}
