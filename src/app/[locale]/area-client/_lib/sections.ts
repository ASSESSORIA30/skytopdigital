import { getPathname } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

/** Client area sections. Keys are the canonical (Catalan) slugs; Spanish URLs use their own slug. */
export const SECTIONS = ['serveis', 'projecte', 'factures', 'contractes', 'sollicituds', 'documents', 'missatges', 'ampliar'] as const;
export type Section = (typeof SECTIONS)[number];

const ES_SLUGS: Record<Section, string> = {
  serveis: 'servicios',
  projecte: 'proyecto',
  factures: 'facturas',
  contractes: 'contratos',
  sollicituds: 'solicitudes',
  documents: 'documentos',
  missatges: 'mensajes',
  ampliar: 'ampliar',
};

export function sectionSlug(section: Section, locale: Locale) {
  return locale === 'es' ? ES_SLUGS[section] : section;
}

/** Accepts either language's slug (people switch language mid-session). */
export function sectionFromSlug(slug: string): Section | null {
  if ((SECTIONS as readonly string[]).includes(slug)) return slug as Section;
  const hit = (Object.entries(ES_SLUGS) as [Section, string][]).find(([, es]) => es === slug);
  return hit ? hit[0] : null;
}

export type PortalHref =
  | '/area-client'
  | { pathname: '/area-client/[section]'; params: { section: string }; query?: Record<string, string> };

export function portalHref(section: Section | null, locale: Locale, query?: Record<string, string>): PortalHref {
  if (!section) return '/area-client';
  return { pathname: '/area-client/[section]', params: { section: sectionSlug(section, locale) }, ...(query ? { query } : {}) };
}

/** Localized path (without origin) of a client area section. */
export function portalPath(section: Section | null, locale: Locale, query?: Record<string, string>) {
  const href = portalHref(section, locale, query);
  return getPathname({ href, locale });
}
