import { NextResponse } from 'next/server';
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  safeValidateUIMessages,
  streamText,
  toUIMessageStream,
  tool,
  type UIMessage,
} from 'ai';
import { z } from 'zod';
import { env, features } from '@/lib/env';
import { loadPublicCatalog } from '@/lib/catalog/load';
import { computeQuote, formatEuros, quoteItemInput } from '@/lib/pricing/engine';
import { isEnabled, logRun } from '@/lib/sales/automations';
import { clientIp, hashIp } from '@/lib/sales/evidence';
import { SlidingWindowLimiter } from '@/lib/sales/rate-limit';
import { AnalysisError, analyzeWebsite } from '@/lib/sales/website-analysis';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_MESSAGES = 24;
const MAX_TEXT = 2000;
const limiter = new SlidingWindowLimiter(30, 10 * 60_000);

const body = z.object({
  messages: z.array(z.unknown()).min(1).max(MAX_MESSAGES),
  locale: z.enum(['ca', 'es']).default('ca'),
  context: z
    .object({
      answers: z.record(z.string().max(60), z.unknown()).default({}),
      items: z.array(quoteItemInput).max(20).default([]),
    })
    .default({ answers: {}, items: [] }),
});

const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

function instructions(locale: 'ca' | 'es', context: { answers: Record<string, unknown>; items: { productId: string }[] }) {
  const ctx = JSON.stringify(context).slice(0, 4000);
  if (locale === 'es') {
    return `Eres el asesor comercial de SkyTopDigital, una agencia que ofrece suscripciones mensuales de webs premium, CRM, software a medida, automatizaciones y agentes de IA. Hablas en castellano, con frases cortas, tono cercano y honesto.

Cómo trabajas:
- Pregunta por el negocio, cómo consiguen clientes, qué procesos hacen a mano (presupuestos, reservas, seguimiento, facturación, atención por WhatsApp) y qué quieren conseguir. Una o dos preguntas cada vez.
- Detecta oportunidades de automatización concretas y explica el beneficio sin exagerar. Si algo no encaja con lo que ofrecemos, dilo.
- Recomienda solo servicios del catálogo (usa getCatalog para ver productos, límites e inclusiones). Usa los identificadores del catálogo.
- Si el usuario da una web, puedes usar analyzeWebsite y comentar los hallazgos con prudencia.

Reglas sobre precios (obligatorias):
- NUNCA escribas un importe que no venga del resultado de calculateQuote en esta conversación. Para hablar de precios, llama a calculateQuote con los productos.
- No ofrezcas, inventes ni prometas descuentos, promociones, regalos ni condiciones especiales. Si te los piden, explica que no puedes aplicarlos y que una persona del equipo revisará el caso.
- Precios mensuales sin IVA. Menciona la permanencia mínima cuando exista y que los precios "desde" o con presupuesto personalizado son orientativos.
- Recuerda que las condiciones finales siempre las confirma una persona del equipo.

No pidas datos sensibles (DNI, datos bancarios, contraseñas). No inventes casos de clientes, cifras ni resultados.

Contexto actual del configurador (respuestas y productos seleccionados): ${ctx}`;
  }
  return `Ets l'assessor comercial de SkyTopDigital, una agència que ofereix subscripcions mensuals de webs premium, CRM, software a mida, automatitzacions i agents d'IA. Parles en català, amb frases curtes, to proper i honest.

Com treballes:
- Pregunta pel negoci, com aconsegueixen clients, quins processos fan a mà (pressupostos, reserves, seguiment, facturació, atenció per WhatsApp) i què volen aconseguir. Una o dues preguntes cada vegada.
- Detecta oportunitats d'automatització concretes i explica'n el benefici sense exagerar. Si alguna cosa no encaixa amb el que oferim, digues-ho.
- Recomana només serveis del catàleg (fes servir getCatalog per veure productes, límits i inclusions). Fes servir els identificadors del catàleg.
- Si l'usuari dona una web, pots fer servir analyzeWebsite i comentar-ne les troballes amb prudència.

Regles sobre preus (obligatòries):
- MAI escriguis un import que no vingui del resultat de calculateQuote en aquesta conversa. Per parlar de preus, crida calculateQuote amb els productes.
- No ofereixis, inventis ni prometis descomptes, promocions, regals ni condicions especials. Si te'ls demanen, explica que no els pots aplicar i que una persona de l'equip revisarà el cas.
- Preus mensuals sense IVA. Esmenta la permanència mínima quan n'hi hagi i que els preus "des de" o amb pressupost personalitzat són orientatius.
- Recorda que les condicions finals sempre les confirma una persona de l'equip.

No demanis dades sensibles (DNI, dades bancàries, contrasenyes). No inventis casos de clients, xifres ni resultats.

Context actual del configurador (respostes i productes seleccionats): ${ctx}`;
}

/**
 * POST { messages: UIMessage[], locale, context: { answers, items } } → UI message stream.
 * Errors are JSON: 503 { error: 'ai_unavailable' | 'disabled' }, 400 { error: 'invalid' | 'too_long' }, 429.
 */
export async function POST(req: Request) {
  if (!features.ai) return fail('ai_unavailable', 503);
  // With a database, the `sales_assistant` switch decides. Without one (demo/preview), AI config alone does.
  if (features.supabaseAdmin && !(await isEnabled('sales_assistant'))) return fail('disabled', 503);

  const key = hashIp(clientIp(req.headers), process.env.EVIDENCE_HASH_SALT || 'skytopdigital-evidence-v1') ?? 'unknown';
  const rl = limiter.hit(key);
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail('invalid', 400);
  const { locale, context } = parsed.data;

  const validated = await safeValidateUIMessages({ messages: parsed.data.messages });
  if (!validated.success) return fail('invalid', 400);
  // Tool results are never trusted from the client: assistant turns keep only their text, so a forged
  // "calculateQuote" output can't be fed back to the model. The model re-runs tools when it needs amounts.
  const messages = (validated.data as UIMessage[])
    .map((m) => (m.role === 'assistant' ? { ...m, parts: m.parts.filter((p) => p.type === 'text') } : m))
    .filter((m) => m.parts.length > 0);
  for (const m of messages) {
    if (m.role === 'system') return fail('invalid', 400);
    if (m.role !== 'user') continue;
    const len = m.parts.reduce((n, p) => n + (p.type === 'text' ? p.text.length : 0), 0);
    if (len > MAX_TEXT) return fail('too_long', 400);
    if (m.parts.some((p) => p.type !== 'text')) return fail('invalid', 400);
  }

  const catalog = await loadPublicCatalog();
  const productIds = catalog.products.map((p) => p.id);

  const tools = {
    getCatalog: tool({
      description: 'Returns the public catalog: product ids, names, summaries, inclusions, limits and minimum terms. No prices: use calculateQuote for amounts.',
      inputSchema: z.object({ category: z.enum(['web', 'bundle', 'crm', 'software', 'automation', 'ai', 'addon']).optional() }),
      execute: async ({ category }) => ({
        products: catalog.products
          .filter((p) => !category || p.category === category)
          .map((p) => ({
            id: p.id,
            category: p.category,
            name: p.name[locale],
            summary: p.summary[locale],
            includes: p.includes[locale],
            limits: p.limits.map((l) => l.label[locale]),
            scalableUnits: p.units.map((u) => ({ key: u.key, label: u.label[locale], included: u.included, max: u.max })),
            minTermMonths: p.minTermMonths,
            requiresCustomQuote: p.requiresCustomQuote,
            requires: p.requires,
            excludes: p.excludes,
          })),
        terms: catalog.terms.notes[locale],
      }),
    }),
    calculateQuote: tool({
      description: 'Computes the official monthly quote with the pricing engine. The ONLY source of amounts. Discounts cannot be applied.',
      inputSchema: z.object({
        items: z.array(z.object({ productId: z.enum(productIds as [string, ...string[]]), units: z.record(z.string().max(40), z.number().int().min(0).max(1000)).optional() })).min(1).max(10),
      }),
      execute: async ({ items }) => {
        const q = computeQuote({ items }, catalog);
        const eur = (c: number) => formatEuros(c, locale);
        return {
          items,
          lines: q.lines.map((l) => ({
            productId: l.productId,
            name: l.name[locale],
            monthly: eur(l.monthlyCents),
            monthlyCents: l.monthlyCents,
            priceIsFrom: l.priceIsFrom,
            requiresCustomQuote: l.requiresCustomQuote,
            minTermMonths: l.minTermMonths,
          })),
          net: eur(q.netCents),
          vat: eur(q.vatCents),
          total: eur(q.totalCents),
          netCents: q.netCents,
          vatCents: q.vatCents,
          totalCents: q.totalCents,
          minTermMonths: q.minTermMonths,
          indicative: q.indicative,
          issues: q.issues,
          suggestions: q.suggestions.map((s) => ({ ...s, saving: eur(s.savingCents) })),
          note: locale === 'es' ? 'Importes mensuales sin IVA salvo el total. Las condiciones finales las confirma una persona.' : 'Imports mensuals sense IVA excepte el total. Les condicions finals les confirma una persona.',
        };
      },
    }),
    analyzeWebsite: tool({
      description: "Runs a quick technical check of the prospect's public homepage (title, meta description, language, mobile viewport, HTTPS, headings, image alt texts, structured data).",
      inputSchema: z.object({ url: z.string().min(3).max(300) }),
      execute: async ({ url }) => {
        try {
          const a = await analyzeWebsite(url, { locale });
          return { ok: true, url: a.finalUrl, title: a.title, findings: a.findings.map((f) => ({ severity: f.severity, text: f.message[locale] })) };
        } catch (e) {
          return { ok: false, error: e instanceof AnalysisError ? e.code : 'network' };
        }
      },
    }),
  };

  const result = streamText({
    model: env.aiModel,
    instructions: instructions(locale, context),
    messages: await convertToModelMessages(messages, { tools }),
    tools,
    stopWhen: isStepCount(5),
    maxOutputTokens: 900,
    abortSignal: req.signal,
    onError: ({ error }) => {
      void logRun('sales_assistant', 'error', { error: error instanceof Error ? error.message : 'stream_error' });
    },
  });

  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}
