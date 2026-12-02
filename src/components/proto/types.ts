import type { Locale } from '@/i18n/routing';
import type { ProjectMedia } from '@/content/portfolio';

export const CONCEPTS = ['flow', 'dimension', 'motion'] as const;
export type Concept = (typeof CONCEPTS)[number];

export interface ProtoProject {
  slug: string;
  /** "01".."05" in the approved order. */
  index: string;
  name: string;
  kind: string;
  summary: string;
  url?: string;
  /** Real media only. Empty object when the owner has not provided material yet. */
  media: ProjectMedia;
}

export interface ProtoPlan { id: string; name: string; price: string }

export interface ProtoCopy {
  titleA: string;
  titleB: string;
  claim: string;
  from: string;
  price: string;
  perMonth: string;
  perDay: string;
  cta: string;
  ctaWork: string;
  scroll: string;
  manifesto: string;
  workTitle: string;
  workLead: string;
  visit: string;
  soon: string;
  servicesTitle: string;
  services: { name: string; text: string }[];
  plansTitle: string;
  plansNote: string;
  custom: string;
  finalTitle: string;
}

export interface ProtoProps {
  locale: Locale;
  copy: ProtoCopy;
  plans: ProtoPlan[];
  projects: ProtoProject[];
}
