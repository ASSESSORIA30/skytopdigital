import 'server-only';
import { generateText, Output } from 'ai';
import { env, features } from '@/lib/env';
import { loadCatalog } from '@/lib/catalog/load';
import type { Quote } from '@/lib/pricing/engine';
import { adminDb, logRun } from './automations';
import { notifyHuman } from './notify';
import {
  qualificationSchema,
  ruleBasedQualification,
  sanitizeProductIds,
  type LeadForQualification,
  type Qualification,
} from './qualification-rules';

export { qualificationSchema, ruleBasedQualification, sanitizeProductIds, type Qualification };

const INSTRUCTIONS = {
  ca: `Ets l'analista comercial de SkyTopDigital, una agència que ven subscripcions mensuals de webs, CRM, software a mida, automatitzacions i agents d'IA. Qualifica el lead amb honestedat a partir de les dades. No inventis informació que no hi és. Recomana NOMÉS identificadors de producte de la llista donada. No parlis de preus ni descomptes. Marca needsHuman si hi ha pressupost personalitzat, dubtes legals, peticions fora de catàleg, un pressupost clarament insuficient o una reunió demanada. Escriu el resum en català, en 2-4 frases, sense adjectius promocionals.`,
  es: `Eres el analista comercial de SkyTopDigital, una agencia que vende suscripciones mensuales de webs, CRM, software a medida, automatizaciones y agentes de IA. Califica el lead con honestidad a partir de los datos. No inventes información que no esté. Recomienda SOLO identificadores de producto de la lista dada. No hables de precios ni descuentos. Marca needsHuman si hay presupuesto personalizado, dudas legales, peticiones fuera de catálogo, un presupuesto claramente insuficiente o una reunión solicitada. Escribe el resumen en castellano, en 2-4 frases, sin adjetivos promocionales.`,
};

async function aiQualification(lead: LeadForQualification, catalogSummary: { id: string; name: string; summary: string }[]): Promise<Qualification> {
  const { output } = await generateText({
    model: env.aiModel,
    instructions: INSTRUCTIONS[lead.locale],
    output: Output.object({ schema: qualificationSchema }),
    prompt: JSON.stringify({
      catalog: catalogSummary,
      lead: {
        company: lead.company,
        hasWebsite: Boolean(lead.website),
        hasPhone: Boolean(lead.phone),
        answers: lead.needs,
        selectedProducts: lead.quoteItems,
        requiresCustomQuote: lead.requiresCustomQuote,
        budgetAlignmentHint:
          lead.budgetMonthlyCents != null && lead.quoteNetCents ? Math.round((lead.budgetMonthlyCents / lead.quoteNetCents) * 100) / 100 : null,
        meetingRequested: lead.hasBooking,
      },
    }),
    maxOutputTokens: 800,
    abortSignal: AbortSignal.timeout(20_000),
  });
  return { ...output, method: 'ai', model: env.aiModel };
}

/**
 * Scores a lead (0-100) and stores the result in `leads.score/qualification/needs_human`.
 * AI when configured, deterministic rules otherwise (or if the AI call fails). Recommended products
 * are always filtered against the live catalog.
 */
export async function qualifyLeadById(leadId: string): Promise<Qualification> {
  const db = adminDb();
  const [{ data: lead, error }, catalog, { count: bookings }] = await Promise.all([
    db.from('leads').select('*').eq('id', leadId).single(),
    loadCatalog(),
    db.from('bookings').select('id', { count: 'exact', head: true }).eq('lead_id', leadId),
  ]);
  if (error || !lead) throw new Error('Lead no trobat');

  const quote = lead.quote as (Quote & { input?: { items?: { productId: string }[] } }) | null;
  const active = catalog.products.filter((p) => p.active);
  const catalogIds = active.map((p) => p.id);
  const input: LeadForQualification = {
    locale: lead.locale === 'es' ? 'es' : 'ca',
    company: lead.company,
    website: lead.website,
    phone: lead.phone,
    needs: (lead.needs as Record<string, unknown>) ?? {},
    budgetMonthlyCents: lead.budget_monthly_cents,
    quoteNetCents: quote?.netCents ?? lead.monthly_estimate_cents ?? null,
    quoteItems: quote?.lines?.map((l) => l.productId) ?? [],
    requiresCustomQuote: Boolean(quote?.requiresCustomQuote),
    hasBooking: (bookings ?? 0) > 0,
  };

  let result: Qualification;
  let aiError: string | null = null;
  if (features.ai) {
    try {
      result = await aiQualification(
        input,
        active.map((p) => ({ id: p.id, name: p.name[input.locale], summary: p.summary[input.locale] })),
      );
      result.recommendedProducts = sanitizeProductIds(result.recommendedProducts, catalogIds);
      // Business rules the model cannot override.
      if (input.requiresCustomQuote && !result.needsHuman) {
        result.needsHuman = true;
        result.needsHumanReasons.push(input.locale === 'es' ? 'Requiere presupuesto personalizado' : 'Requereix pressupost personalitzat');
      }
    } catch (e) {
      aiError = e instanceof Error ? e.message : 'ai_error';
      result = ruleBasedQualification(input, catalogIds);
    }
  } else {
    result = ruleBasedQualification(input, catalogIds);
  }

  await db
    .from('leads')
    .update({
      score: result.score,
      qualification: { ...result, qualifiedAt: new Date().toISOString(), aiError },
      needs_human: result.needsHuman || lead.needs_human,
      stage: lead.stage === 'new_contact' && result.score >= 40 ? 'qualified' : lead.stage,
    })
    .eq('id', leadId);

  await logRun('lead_qualification', aiError ? 'error' : 'success', {
    leadId,
    output: { score: result.score, method: result.method, needsHuman: result.needsHuman },
    error: aiError,
  });

  if (result.needsHuman) {
    await notifyHuman({
      leadId,
      title: `Lead ${lead.company ?? lead.contact_name}: cal revisió (${result.score}/100)`,
      detail: `${result.summary}\n\nMotius: ${result.needsHumanReasons.join('; ') || '—'}`,
      reason: 'qualification',
    });
  }
  return result;
}
