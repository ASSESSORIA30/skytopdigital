import 'server-only';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import { env, features } from '@/lib/env';

import { CATEGORIES } from './shared';

export { CATEGORIES, CATEGORY_LABEL } from './shared';

export interface PostFields {
  locale: 'ca' | 'es';
  title: string;
  slug: string;
  category: (typeof CATEGORIES)[number];
  excerpt: string;
  body_md: string;
  seo_title: string;
  seo_description: string;
}

const LANG = { ca: 'català', es: 'castellà' } as const;

/** Shared editorial rules (copywriting + ai-seo + content-strategy skills, condensed). */
const RULES = `Ets editor de continguts de SkyTopDigital, agència que ofereix subscripcions mensuals de webs, CRM, software a mida, automatitzacions i agents d'IA per a pimes i professionals.
Regles editorials obligatòries:
- Escriu per a propietaris de negoci, no per a tècnics. Frases curtes, veu activa, to directe i honest.
- Resposta primer: cada secció comença amb la resposta concreta en 1-2 frases i després l'explica (format fàcil de citar per cercadors i assistents d'IA).
- Encapçalaments H2/H3 formulats com les preguntes reals que es fa el client.
- Aporta alguna cosa pròpia: criteris de decisió, passos, exemples de processos, llistes de comprovació.
- PROHIBIT inventar estadístiques, percentatges, estudis, clients, testimonis, cites o resultats. Si una dada ajudaria, escriu [DADA PENDENT: què caldria verificar].
- Res de bombo ("revolucionari", "líder", "increïble"), ni fórmules buides ("no és X, és Y").
- No mencionis preus concrets: si cal, remet al configurador.
- Markdown net: ## i ###, llistes, negretes puntuals. Sense H1 (el títol ja és l'H1).`;

function assertAi() {
  if (!features.ai) throw new Error('La IA no està configurada (AI_GATEWAY_API_KEY o OIDC de Vercel).');
}

export async function aiOutline(p: PostFields): Promise<string> {
  assertAi();
  const { text } = await generateText({
    model: env.aiModel,
    instructions: `${RULES}\nRespon en ${LANG[p.locale]}.`,
    prompt: `Proposa l'esquema d'un article del blog.
Títol provisional: ${p.title}
Categoria: ${p.category}
Notes de l'autor / esborrany actual:
${p.body_md.slice(0, 6000) || '(cap)'}

Retorna només Markdown: una línia "Intenció de cerca: …", una línia "Lector: …", una línia "Què aportem que no tenen els altres: …", després l'esquema amb ## i ### i 2-3 punts clau sota cada secció, i al final "## Preguntes freqüents" amb 3-5 preguntes. Indica [DADA PENDENT] on calgui verificar informació.`,
    maxOutputTokens: 1500,
    abortSignal: AbortSignal.timeout(60_000),
  });
  return text.trim();
}

export async function aiDraft(p: PostFields): Promise<{ body_md: string; excerpt: string }> {
  assertAi();
  const { output } = await generateText({
    model: env.aiModel,
    instructions: `${RULES}\nRespon en ${LANG[p.locale]}.`,
    output: Output.object({
      schema: z.object({
        body_md: z.string().describe('Article complet en Markdown, 900-1500 paraules'),
        excerpt: z.string().max(300).describe('Resum de 1-2 frases per a la llista del blog'),
      }),
    }),
    prompt: `Redacta l'esborrany complet de l'article seguint l'esquema o les notes.
Títol: ${p.title}
Categoria: ${p.category}
Esquema / notes:
${p.body_md.slice(0, 12000) || '(cap: proposa tu l’estructura)'}

Acaba amb una secció breu de pas següent que convidi a provar el configurador o a parlar amb l'equip, sense pressió.`,
    maxOutputTokens: 4000,
    abortSignal: AbortSignal.timeout(90_000),
  });
  return output;
}

export async function aiTranslate(p: PostFields, target: 'ca' | 'es'): Promise<Omit<PostFields, 'category'>> {
  assertAi();
  const { output } = await generateText({
    model: env.aiModel,
    instructions: `Ets traductor professional ${LANG[p.locale]}→${LANG[target]} per a SkyTopDigital. Tradueix amb naturalitat (no literal), mantén el Markdown, els termes de producte (Web Premium, Business 360…) i les marques [DADA PENDENT]. No afegeixis ni treguis informació. El slug ha de ser en ${LANG[target]}, en minúscules, amb guions i sense accents.`,
    output: Output.object({
      schema: z.object({
        title: z.string().max(160),
        slug: z.string().max(100),
        excerpt: z.string().max(300),
        body_md: z.string(),
        seo_title: z.string().max(70),
        seo_description: z.string().max(170),
      }),
    }),
    prompt: JSON.stringify({ title: p.title, slug: p.slug, excerpt: p.excerpt, body_md: p.body_md, seo_title: p.seo_title, seo_description: p.seo_description }),
    maxOutputTokens: 5000,
    abortSignal: AbortSignal.timeout(90_000),
  });
  return { ...output, locale: target };
}

export async function aiSeoReview(p: PostFields): Promise<{ seo_title: string; seo_description: string; notes: string[] }> {
  assertAi();
  const { output } = await generateText({
    model: env.aiModel,
    instructions: `${RULES}\nEts revisor SEO i de visibilitat en assistents d'IA. Respon en ${LANG[p.locale]}.`,
    output: Output.object({
      schema: z.object({
        seo_title: z.string().max(65).describe('Títol SEO de 45-60 caràcters amb la consulta principal al principi'),
        seo_description: z.string().max(160).describe('Meta descripció de 130-155 caràcters, concreta, sense bombo'),
        notes: z.array(z.string().max(240)).max(10).describe('Millores concretes i accionables'),
      }),
    }),
    prompt: `Revisa aquest article per a SEO i per ser citable per assistents d'IA. Comprova: intenció de cerca clara, resposta al primer paràgraf, H2 en forma de pregunta, definicions explícites, dades sense font (marca-les), enllaços interns suggerits (serveis, configurador, altres articles), longitud del títol i la descripció, i paritat amb la versió en l'altre idioma.
Títol: ${p.title}
Slug: ${p.slug}
Extracte: ${p.excerpt}
SEO actual: ${p.seo_title} | ${p.seo_description}
Cos:
${p.body_md.slice(0, 15000)}`,
    maxOutputTokens: 1500,
    abortSignal: AbortSignal.timeout(60_000),
  });
  return output;
}

export function slugify(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/l·l/g, 'll')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}
