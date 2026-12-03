import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { projects, mediaFor } from '@/content/portfolio';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { formatEuros } from '@/lib/pricing/engine';
import { protoCopy } from './copy';
import type { ProtoProps } from './types';

export type ExperienceParams = { params: Promise<{ locale: Locale }> };

export function experienceMetadata(name: string): Metadata {
  return { title: name, robots: { index: false, follow: false } };
}

const PUBLIC_PLANS = ['web-essential', 'web-premium', 'web-signature'];

export async function loadExperience(params: ExperienceParams['params']): Promise<ProtoProps> {
  const { locale } = await params;
  setRequestLocale(locale);
  const catalog = await loadPublicCatalog();
  return {
    locale,
    copy: {
      ...protoCopy[locale],
      cta: locale === 'ca' ? 'Vull una web amb aquest estil' : 'Quiero una web con este estilo',
    },
    // The prices are provided by the existing commercial catalog.
    plans: PUBLIC_PLANS.map((id) => catalog.products.find((p) => p.id === id)).filter((p) => p !== undefined).map((p) => ({ id: p.id, name: p.name[locale].replace('Web ', ''), price: formatEuros(p.monthlyPriceCents, locale) })),
    projects: projects.map((p, i) => ({ slug: p.slug, index: String(i + 1).padStart(2, '0'), name: p.name, kind: p.kind[locale], summary: p.summary[locale], url: p.url, media: mediaFor(p.slug) })),
  };
}
