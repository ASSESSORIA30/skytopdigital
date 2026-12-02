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
      ca: 'Web corporativa per a ModularDom: una presentació visual i clara dels seus habitatges, pensada per generar contactes.',
      es: 'Web corporativa para ModularDom: una presentación visual y clara de sus viviendas, pensada para generar contactos.',
    },
    scope: { ca: ['Direcció d’art', 'Disseny i desenvolupament web', 'SEO tècnic'], es: ['Dirección de arte', 'Diseño y desarrollo web', 'SEO técnico'] },
  },
  {
    slug: 'crm-assessoria',
    name: 'CRM Assessoria',
    kind: { ca: 'CRM a mida', es: 'CRM a medida' },
    summary: {
      ca: 'CRM a mida per a una assessoria: clients, expedients i seguiment comercial en una sola eina.',
      es: 'CRM a medida para una asesoría: clientes, expedientes y seguimiento comercial en una sola herramienta.',
    },
    scope: { ca: ['Mapa de processos', 'Disseny d’interfície', 'Desenvolupament a mida'], es: ['Mapa de procesos', 'Diseño de interfaz', 'Desarrollo a medida'] },
  },
  {
    slug: 'whatsapp-ia',
    name: 'WhatsApp IA',
    kind: { ca: 'Intel·ligència artificial', es: 'Inteligencia artificial' },
    summary: {
      ca: 'Agent d’intel·ligència artificial per WhatsApp Business que atén consultes i deriva a una persona quan cal.',
      es: 'Agente de inteligencia artificial para WhatsApp Business que atiende consultas y deriva a una persona cuando hace falta.',
    },
    scope: { ca: ['Base de coneixement', 'Integració amb WhatsApp Business', 'Traspàs humà'], es: ['Base de conocimiento', 'Integración con WhatsApp Business', 'Traspaso humano'] },
  },
  {
    slug: 'savenergy-ia',
    name: 'SavEnergy IA',
    kind: { ca: 'Intel·ligència artificial', es: 'Inteligencia artificial' },
    summary: {
      ca: 'Projecte d’intel·ligència artificial per a SavEnergy.',
      es: 'Proyecto de inteligencia artificial para SavEnergy.',
    },
    scope: { ca: ['Disseny de producte', 'Integració d’IA'], es: ['Diseño de producto', 'Integración de IA'] },
  },
  {
    slug: 'assessoria-3-0',
    name: 'Assessoria 3.0',
    kind: { ca: 'Web premium', es: 'Web premium' },
    summary: {
      ca: 'Web per a Assessoria 3.0: serveis clars, confiança i un camí directe cap al contacte.',
      es: 'Web para Assessoria 3.0: servicios claros, confianza y un camino directo hacia el contacto.',
    },
    scope: { ca: ['Disseny i desenvolupament web', 'Contingut i SEO'], es: ['Diseño y desarrollo web', 'Contenido y SEO'] },
  },
];

const manifest = mediaManifest as Record<string, ProjectMedia>;

export const mediaFor = (slug: string): ProjectMedia => manifest[slug] ?? {};

/** Projects with real media, in the approved order. */
export const publishedProjects = () => projects.filter((p) => Boolean(mediaFor(p.slug).cover));
export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);
