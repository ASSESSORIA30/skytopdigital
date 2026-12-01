import { z } from 'zod';

/** Structured qualification result. Produced by the AI (validated) or by the deterministic rules. */
export const qualificationSchema = z.object({
  score: z.number().int().min(0).max(100),
  fit: z.enum(['low', 'medium', 'high']),
  urgency: z.enum(['low', 'medium', 'high', 'unknown']),
  budgetAlignment: z.enum(['below', 'aligned', 'above', 'unknown']),
  /** Catalog product ids ONLY. Anything else is dropped after validation. */
  recommendedProducts: z.array(z.string().max(64)).max(6),
  summary: z.string().max(1200),
  needsHuman: z.boolean(),
  needsHumanReasons: z.array(z.string().max(200)).max(6),
});
export type Qualification = z.infer<typeof qualificationSchema> & { method: 'ai' | 'rules'; model?: string };

export interface LeadForQualification {
  locale: 'ca' | 'es';
  company: string | null;
  website: string | null;
  phone: string | null;
  needs: Record<string, unknown>;
  budgetMonthlyCents: number | null;
  quoteNetCents: number | null;
  quoteItems: string[];
  requiresCustomQuote: boolean;
  hasBooking: boolean;
}

const text = (v: unknown) => (typeof v === 'string' ? v.toLowerCase() : Array.isArray(v) ? v.join(' ').toLowerCase() : '');

/** Keeps only ids that exist (and are active) in the catalog, in order, without duplicates. */
export function sanitizeProductIds(ids: string[], catalogIds: string[]): string[] {
  const allowed = new Set(catalogIds);
  return [...new Set(ids.filter((id) => allowed.has(id)))];
}

/** Deterministic fallback used when AI is not configured, disabled or fails. */
export function ruleBasedQualification(lead: LeadForQualification, catalogIds: string[]): Qualification {
  let score = 20;
  const reasons: string[] = [];
  const es = lead.locale === 'es';

  if (lead.company) score += 10;
  if (lead.website) score += 5;
  if (lead.phone) score += 5;
  if (lead.hasBooking) score += 15;
  if (lead.quoteItems.length > 0) score += 10;
  if (lead.quoteItems.length >= 3) score += 5;

  const urgencyText = text(lead.needs.urgency ?? lead.needs.timeline ?? lead.needs.when);
  let urgency: Qualification['urgency'] = 'unknown';
  if (/(urgent|ja|ya|asap|immediat|inmediat|1 ?mes|this month|aquest mes|este mes)/.test(urgencyText)) urgency = 'high';
  else if (/(3 ?mes|trimestre|quarter|aviat|pronto)/.test(urgencyText)) urgency = 'medium';
  else if (urgencyText) urgency = 'low';
  score += urgency === 'high' ? 15 : urgency === 'medium' ? 8 : 0;

  let budgetAlignment: Qualification['budgetAlignment'] = 'unknown';
  if (lead.budgetMonthlyCents != null && lead.quoteNetCents != null && lead.quoteNetCents > 0) {
    const ratio = lead.budgetMonthlyCents / lead.quoteNetCents;
    budgetAlignment = ratio < 0.8 ? 'below' : ratio > 1.5 ? 'above' : 'aligned';
    score += budgetAlignment === 'below' ? -10 : 10;
  }

  if (lead.requiresCustomQuote) reasons.push(es ? 'Requiere presupuesto personalizado' : 'Requereix pressupost personalitzat');
  if (lead.hasBooking) reasons.push(es ? 'Ha pedido una reunión' : 'Ha demanat una reunió');
  if (budgetAlignment === 'below') reasons.push(es ? 'Presupuesto indicado por debajo de la estimación' : 'Pressupost indicat per sota de l’estimació');

  score = Math.max(0, Math.min(100, score));
  const fit: Qualification['fit'] = score >= 65 ? 'high' : score >= 40 ? 'medium' : 'low';
  const recommendedProducts = sanitizeProductIds(lead.quoteItems, catalogIds).slice(0, 6);

  const summary = es
    ? `Lead ${lead.company ? `de ${lead.company}` : 'sin empresa indicada'} con ${lead.quoteItems.length} servicio(s) seleccionado(s). Puntuación calculada con reglas fijas (sin IA).`
    : `Lead ${lead.company ? `de ${lead.company}` : 'sense empresa indicada'} amb ${lead.quoteItems.length} servei(s) seleccionat(s). Puntuació calculada amb regles fixes (sense IA).`;

  return {
    score,
    fit,
    urgency,
    budgetAlignment,
    recommendedProducts,
    summary,
    needsHuman: reasons.length > 0 || score >= 70,
    needsHumanReasons: score >= 70 && reasons.length === 0 ? [es ? 'Lead con alta puntuación' : 'Lead amb puntuació alta'] : reasons,
    method: 'rules',
  };
}
