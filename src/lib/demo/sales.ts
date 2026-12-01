import { defaultCatalog } from '@/lib/catalog/default-catalog';
import { computeQuote } from '@/lib/pricing/engine';

/**
 * Fictitious data for the sales/automation/insights screens in demo mode (no Supabase).
 * Names, companies and numbers are invented and always shown with a demo banner.
 */

export const DEMO_PROPOSAL_TOKEN = 'demo';

const demoInput = { items: [{ productId: 'web-premium' }, { productId: 'automation' }, { productId: 'addon-local-seo' }] };

export function demoProposal(locale: 'ca' | 'es') {
  const quote = { ...computeQuote(demoInput, defaultCatalog), input: demoInput };
  const today = new Date();
  const valid = new Date(today.getTime() + 30 * 86_400_000);
  return {
    id: '00000000-0000-4000-8000-000000000001',
    number: 'STD-2026-0000',
    token: DEMO_PROPOSAL_TOKEN,
    status: 'sent' as const,
    locale,
    title: locale === 'es' ? 'Propuesta para Fusteria Exemple (demo)' : 'Proposta per a Fusteria Exemple (demo)',
    summary:
      locale === 'es'
        ? 'Carpintería ficticia que quiere una web bilingüe para captar encargos, automatizar las solicitudes de presupuesto y mejorar su presencia en Google Maps.'
        : 'Fusteria fictícia que vol una web bilingüe per captar encàrrecs, automatitzar les sol·licituds de pressupost i millorar la presència a Google Maps.',
    quote,
    catalogVersion: quote.catalogVersion,
    validUntil: valid.toISOString().slice(0, 10),
    expired: false,
    acceptedAt: null,
    acceptedName: null,
    createdAt: today.toISOString(),
    contact: { name: 'Marta Exemple', company: 'Fusteria Exemple SL', email: 'marta@exemple.test', website: 'https://exemple.test' },
  };
}

const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export const demoAutomationRuns = [
  { id: 'r1', key: 'lead_capture', status: 'success', created_at: ago(2), error: null, output: { leadId: 'demo-lead-1' } },
  { id: 'r2', key: 'lead_qualification', status: 'success', created_at: ago(2), error: null, output: { score: 72, method: 'rules' } },
  { id: 'r3', key: 'proposal_generation', status: 'success', created_at: ago(2), error: null, output: { number: 'STD-2026-0000' } },
  { id: 'r4', key: 'proposal_email', status: 'skipped', created_at: ago(2), error: null, output: { status: 'blocked', reason: 'external_sending_off' } },
  { id: 'r5', key: 'human_handoff', status: 'success', created_at: ago(1), error: null, output: { email: 'blocked:external_sending_off' } },
  { id: 'r6', key: 'proposal_followup', status: 'dry_run', created_at: ago(0.5), error: null, output: { wouldRun: false } },
];

export const demoPosts = [
  {
    id: '00000000-0000-4000-8000-0000000000a1',
    translation_group: '00000000-0000-4000-8000-0000000000g1',
    locale: 'ca',
    slug: 'quan-val-la-pena-automatitzar-pressupostos',
    category: 'automation',
    title: 'Quan val la pena automatitzar els pressupostos (exemple)',
    excerpt: 'Criteris per decidir si automatitzar la sol·licitud de pressupostos d’un petit negoci.',
    body_md: '## Esborrany de demostració\n\nAquest article és fictici i serveix per provar l’editor.',
    seo_title: null,
    seo_description: null,
    status: 'review',
    ai_assisted: true,
    reviewed_by: null,
    published_at: null,
    updated_at: ago(5),
  },
  {
    id: '00000000-0000-4000-8000-0000000000a2',
    translation_group: '00000000-0000-4000-8000-0000000000g2',
    locale: 'es',
    slug: 'web-bilingue-catalan-castellano',
    category: 'web-design',
    title: 'Web bilingüe en catalán y castellano: qué revisar (ejemplo)',
    excerpt: 'Lista de comprobación para una web con dos idiomas.',
    body_md: '## Borrador de demostración\n\nArtículo ficticio.',
    seo_title: null,
    seo_description: null,
    status: 'draft',
    ai_assisted: false,
    reviewed_by: null,
    published_at: null,
    updated_at: ago(30),
  },
];
