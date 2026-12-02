import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { routing, type Locale } from '@/i18n/routing';
import { projects, mediaFor } from '@/content/portfolio';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { formatEuros } from '@/lib/pricing/engine';
import { protoCopy } from '@/components/proto/copy';
import { CONCEPTS, type Concept, type ProtoProps } from '@/components/proto/types';
import { ProtoBar } from '@/components/proto/proto-bar';
import { FlowPrototype } from '@/components/proto/flow';
import { DimensionPrototype } from '@/components/proto/dimension';
import { MotionPrototype } from '@/components/proto/motion';

type Params = Promise<{ locale: Locale; concept: string }>;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => CONCEPTS.map((concept) => ({ locale, concept })));
}
export const dynamicParams = false;

export const metadata: Metadata = { title: 'Prototip de portada', robots: { index: false, follow: false } };

const PUBLIC_PLANS = ['web-essential', 'web-premium', 'web-signature'];

export default async function PrototypePage({ params }: { params: Params }) {
  const { locale, concept } = await params;
  if (!(CONCEPTS as readonly string[]).includes(concept)) notFound();
  setRequestLocale(locale);
  const catalog = await loadPublicCatalog();
  const props: ProtoProps = {
    locale,
    copy: protoCopy[locale],
    // Prices always come from the catalog.
    plans: PUBLIC_PLANS.map((id) => catalog.products.find((p) => p.id === id)).filter((p) => p !== undefined).map((p) => ({ id: p.id, name: p.name[locale].replace('Web ', ''), price: formatEuros(p.monthlyPriceCents, locale) })),
    projects: projects.map((p, i) => ({ slug: p.slug, index: String(i + 1).padStart(2, '0'), name: p.name, kind: p.kind[locale], summary: p.summary[locale], url: p.url, media: mediaFor(p.slug) })),
  };
  const c = concept as Concept;
  return (
    <>
      {c === 'flow' ? <FlowPrototype {...props} /> : c === 'dimension' ? <DimensionPrototype {...props} /> : <MotionPrototype {...props} />}
      <ProtoBar current={c} />
    </>
  );
}
