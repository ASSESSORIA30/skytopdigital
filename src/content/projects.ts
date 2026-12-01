import type { Locale } from '@/i18n/routing';

type L<T = string> = Record<Locale, T>;

/**
 * Portfolio. RULE: only verified facts. No results, metrics, testimonials or quotes until the
 * owner provides them in writing. Fields marked `pending` render a "case in preparation" notice.
 *
 * `status` must be confirmed by the owner. Until then it is 'pending'.
 */
export type ProjectStatus = 'live' | 'in_development' | 'pending';

export interface Project {
  slug: string;
  name: string;
  /** What kind of work it is. Derived from the project name only; confirm with the owner. */
  kind: 'web' | 'crm' | 'ai';
  service: L;
  status: ProjectStatus;
  /** Internal data must be protected: the case shows a demo with fictitious data. */
  demo: 'crm' | 'web' | 'ai' | null;
  /** Short neutral description. Must not contain results or claims. */
  summary: L;
  /** Visual identity of the generated cover (no screenshots until approved). */
  cover: { hue: 'cyan' | 'electric' | 'ice'; pattern: 'strata' | 'grid' | 'orbit' };
  url?: string;
}

export const projects: Project[] = [
  {
    slug: 'modulardom',
    name: 'ModularDom',
    kind: 'web',
    service: { ca: 'Web i experiència digital', es: 'Web y experiencia digital' },
    status: 'pending',
    demo: 'web',
    summary: {
      ca: 'Presència digital de ModularDom. El detall del cas s’està preparant amb el client.',
      es: 'Presencia digital de ModularDom. El detalle del caso se está preparando con el cliente.',
    },
    cover: { hue: 'cyan', pattern: 'strata' },
  },
  {
    slug: 'crm-modulardom',
    name: 'CRM ModularDom',
    kind: 'crm',
    service: { ca: 'CRM a mida', es: 'CRM a medida' },
    status: 'pending',
    demo: 'crm',
    summary: {
      ca: 'CRM a mida per a ModularDom. Les captures utilitzen dades fictícies per protegir la informació interna.',
      es: 'CRM a medida para ModularDom. Las capturas usan datos ficticios para proteger la información interna.',
    },
    cover: { hue: 'electric', pattern: 'grid' },
  },
  {
    slug: 'assessoria-3-0',
    name: 'Assessoria 3.0',
    kind: 'web',
    service: { ca: 'Web i experiència digital', es: 'Web y experiencia digital' },
    status: 'pending',
    demo: 'web',
    summary: {
      ca: 'Presència digital d’Assessoria 3.0. El detall del cas s’està preparant.',
      es: 'Presencia digital de Assessoria 3.0. El detalle del caso se está preparando.',
    },
    cover: { hue: 'ice', pattern: 'orbit' },
  },
  {
    slug: 'crm-assessoria-3-0',
    name: 'CRM Assessoria 3.0',
    kind: 'crm',
    service: { ca: 'CRM a mida', es: 'CRM a medida' },
    status: 'pending',
    demo: 'crm',
    summary: {
      ca: 'CRM a mida per a Assessoria 3.0. Les captures utilitzen dades fictícies per protegir la informació interna.',
      es: 'CRM a medida para Assessoria 3.0. Las capturas usan datos ficticios para proteger la información interna.',
    },
    cover: { hue: 'electric', pattern: 'grid' },
  },
  {
    slug: 'savenergy-ia',
    name: 'SavEnergy IA',
    kind: 'ai',
    service: { ca: 'Intel·ligència artificial', es: 'Inteligencia artificial' },
    status: 'pending',
    demo: 'ai',
    summary: {
      ca: 'Projecte d’intel·ligència artificial de SavEnergy. El detall del cas s’està preparant.',
      es: 'Proyecto de inteligencia artificial de SavEnergy. El detalle del caso se está preparando.',
    },
    cover: { hue: 'cyan', pattern: 'orbit' },
  },
  {
    slug: 'frankfurt-almirall',
    name: 'Frankfurt Almirall',
    kind: 'web',
    service: { ca: 'Web i experiència digital', es: 'Web y experiencia digital' },
    status: 'pending',
    demo: 'web',
    summary: {
      ca: 'Presència digital de Frankfurt Almirall. El detall del cas s’està preparant.',
      es: 'Presencia digital de Frankfurt Almirall. El detalle del caso se está preparando.',
    },
    cover: { hue: 'ice', pattern: 'strata' },
  },
];

export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);
