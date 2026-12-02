import type { Locale } from '@/i18n/routing';
import mediaManifest from './portfolio-media.json';

type L<T = string> = Record<Locale, T>;

/**
 * Portfolio, in the approved order. RULES: only real material provided by the owner (covers,
 * screenshots, videos). No generated interfaces, no invented results, no personal data.
 *
 * Media is produced by `npm run media:build` (scripts/process-media.mjs) from the originals in
 * `media-src/<slug>/` and recorded in `portfolio-media.json`. A project is shown publicly only
 * once it has at least a real cover.
 */
export interface MediaVideo { webm?: string; mp4?: string; poster: string; width: number; height: number }
export interface ProjectMedia {
  cover?: { src: string; width: number; height: number; blur?: string };
  desktop?: MediaVideo;
  mobile?: MediaVideo;
  gallery?: { src: string; width: number; height: number; alt: L }[];
}

export interface Project {
  slug: string;
  name: string;
  kind: L;
  /** Short commercial description. Describes the work, never results we cannot prove. */
  summary: L;
  /** What we did, for the case page. */
  scope: L<string[]>;
  url?: string;
}

export const projects: Project[] = [
  {
    slug: 'modulardom',
    name: 'ModularDom',
    kind: { ca: 'Web premium', es: 'Web premium' },
    summary: {
      ca: 'Una experiència digital que transforma la manera de descobrir, personalitzar i pressupostar habitatges industrialitzats.',
      es: 'Una experiencia digital que transforma la manera de descubrir, personalizar y presupuestar viviendas industrializadas.',
    },
    scope: { ca: ['Direcció d’art', 'Disseny i desenvolupament web', 'Configurador i pressupost'], es: ['Dirección de arte', 'Diseño y desarrollo web', 'Configurador y presupuesto'] },
    url: 'https://www.modulardom.com',
  },
  {
    slug: 'crm-assessoria',
    name: 'CRM Assessoria',
    kind: { ca: 'Software a mida', es: 'Software a medida' },
    summary: {
      ca: 'Una plataforma empresarial a mida que centralitza clients, contractes, comissions, comparatives energètiques i renovacions automatitzades.',
      es: 'Una plataforma empresarial a medida que centraliza clientes, contratos, comisiones, comparativas energéticas y renovaciones automatizadas.',
    },
    scope: { ca: ['Mapa de processos', 'Disseny d’interfície', 'Desenvolupament a mida'], es: ['Mapa de procesos', 'Diseño de interfaz', 'Desarrollo a medida'] },
  },
  {
    slug: 'whatsapp-ia',
    name: 'WhatsApp IA',
    kind: { ca: 'Intel·ligència artificial', es: 'Inteligencia artificial' },
    summary: {
      ca: 'Un assessor energètic intel·ligent dissenyat per analitzar factures i oferir alternatives d’estalvi directament des de WhatsApp.',
      es: 'Un asesor energético inteligente diseñado para analizar facturas y ofrecer alternativas de ahorro directamente desde WhatsApp.',
    },
    scope: { ca: ['Agent conversacional', 'Lectura de factures', 'Integració amb WhatsApp Business'], es: ['Agente conversacional', 'Lectura de facturas', 'Integración con WhatsApp Business'] },
  },
  {
    slug: 'savenergy-ia',
    name: 'SavEnergy IA',
    kind: { ca: 'Intel·ligència artificial', es: 'Inteligencia artificial' },
    summary: {
      ca: 'Intel·ligència artificial aplicada a l’energia. Analitza factures, compara tarifes i identifica oportunitats d’estalvi.',
      es: 'Inteligencia artificial aplicada a la energía. Analiza facturas, compara tarifas e identifica oportunidades de ahorro.',
    },
    scope: { ca: ['Disseny de producte', 'Integració d’IA', 'Comparador de tarifes'], es: ['Diseño de producto', 'Integración de IA', 'Comparador de tarifas'] },
  },
  {
    slug: 'assessoria-3-0',
    name: 'Web Assessoria 3.0',
    kind: { ca: 'Web premium', es: 'Web premium' },
    summary: {
      ca: 'Una plataforma comercial que combina assessorament energètic, captació de clients i eines intel·ligents.',
      es: 'Una plataforma comercial que combina asesoramiento energético, captación de clientes y herramientas inteligentes.',
    },
    scope: { ca: ['Disseny i desenvolupament web', 'Captació de clients', 'Eines intel·ligents'], es: ['Diseño y desarrollo web', 'Captación de clientes', 'Herramientas inteligentes'] },
    url: 'https://www.assessoria30.com',
  },
];

const manifest = mediaManifest as Record<string, ProjectMedia>;

export const mediaFor = (slug: string): ProjectMedia => manifest[slug] ?? {};

/** Projects with real media, in the approved order. */
export const publishedProjects = () => projects.filter((p) => Boolean(mediaFor(p.slug).cover));
export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);
