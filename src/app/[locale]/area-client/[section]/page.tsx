import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { getPortalContext } from '../_lib/data';
import { sectionFromSlug, type Section } from '../_lib/sections';
import { AddonsSection } from '../_sections/addons';
import { ContractsSection } from '../_sections/contracts';
import { DocumentsSection } from '../_sections/documents';
import { InvoicesSection } from '../_sections/invoices';
import { MessagesSection } from '../_sections/messages';
import { ProjectSection } from '../_sections/project';
import { RequestsSection } from '../_sections/requests';
import { ServicesSection } from '../_sections/services';
import type { SectionProps } from '../_sections/types';

type Props = { params: Promise<{ locale: string; section: string }>; searchParams: Promise<SectionProps['searchParams']> };

const COMPONENTS: Record<Section, (p: SectionProps) => Promise<ReactNode>> = {
  serveis: ServicesSection,
  projecte: ProjectSection,
  factures: InvoicesSection,
  contractes: ContractsSection,
  sollicituds: RequestsSection,
  documents: DocumentsSection,
  missatges: MessagesSection,
  ampliar: AddonsSection,
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, section } = await params;
  const key = sectionFromSlug(section);
  if (!key) return {};
  const t = await getTranslations({ locale, namespace: 'portal' });
  return { title: t(`nav.${key}`) };
}

export default async function PortalSectionPage({ params, searchParams }: Props) {
  const { locale: raw, section } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  setRequestLocale(locale);
  const key = sectionFromSlug(section);
  if (!key) notFound();
  const ctx = await getPortalContext(locale);
  if (ctx.mode !== 'demo' && ctx.mode !== 'live') return null;
  const Component = COMPONENTS[key];
  return <Component ctx={ctx} locale={locale} searchParams={await searchParams} />;
}
