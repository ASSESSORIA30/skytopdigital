#!/usr/bin/env node
/**
 * Genera `.claude/agents/wsh-*.md` a partir d'un clon de https://github.com/wshobson/agents (MIT).
 *
 *   git clone https://github.com/wshobson/agents /tmp/wsh && git -C /tmp/wsh checkout <commit>
 *   node scripts/sync-wshobson-agents.mjs /tmp/wsh
 *
 * Per a cada agent triat: prefix `wsh-`, `model: inherit`, `tools` restringides, "PROACTIVELY" eliminat
 * (cap agent s'activa sol) i un bloc de context SkyTop just després del frontmatter. El cos original no es toca.
 * Escriu `agents-lock.json` (commit i hash de cada fitxer) per poder reproduir-ho i detectar canvis.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const src = path.resolve(process.argv[2] ?? '');
if (!process.argv[2]) {
  console.error('Ús: node scripts/sync-wshobson-agents.mjs <clon de wshobson/agents>');
  process.exit(2);
}

const READ = 'Read, Grep, Glob, Bash';
const WRITE = 'Read, Grep, Glob, Bash, Edit, Write';

/** Selecció tancada. `tools`: lectura per als que assessoren/revisen, escriptura per als que implementen. */
export const SELECTION = [
  { area: 'Arquitectura', from: 'backend-development/agents/backend-architect', name: 'wsh-backend-architect', tools: READ, focus: 'Dissenya rutes API (`src/app/api`), límits de mòdul i fluxos de dades de Next.js + Supabase. Proposa; no implementa.' },
  { area: 'Arquitectura', from: 'comprehensive-review/agents/architect-review', name: 'wsh-architect-review', tools: READ, focus: 'Revisa canvis i decisions d’arquitectura (acoblament, límits servidor/client, escalabilitat). Només lectura.' },
  { area: 'IA i automatitzacions', from: 'llm-application-dev/agents/ai-engineer', name: 'wsh-ai-engineer', tools: WRITE, focus: 'Agents d’IA, RAG i automatitzacions amb Vercel AI SDK (`ai`, `@ai-sdk/react`). Cap clau al client; límits de converses i traspàs humà; res s’envia ni s’activa sense autorització (`automation_settings`, enviaments).' },
  { area: 'Depuració', from: 'incident-response/agents/debugger', name: 'wsh-debugger', tools: WRITE, focus: 'Causa arrel d’errors i proves que fallen: tria de camins de codi, `git bisect`, deriva de dependències. Proposa el fix i les alternatives; aplica’l només si t’ho demanen.' },
  { area: 'Depuració', from: 'error-debugging/agents/error-detective', name: 'wsh-error-detective', tools: READ, focus: 'Correlaciona logs, traces i errors de desplegament (Vercel, Supabase). Només lectura; no hi ha Elasticsearch/Splunk: fes servir el que hi hagi.' },
  { area: 'Proves i qualitat', from: 'unit-testing/agents/test-automator', name: 'wsh-test-automator', tools: WRITE, focus: 'Proves amb **vitest** (`src/**/*.test.ts`), **Playwright** (`e2e/`, `npm run test:e2e`) i RLS (`npm run test:db`). Executa `npm run test:all`. No afegeixis un altre framework de proves.' },
  { area: 'Ciberseguretat', from: 'comprehensive-review/agents/security-auditor', name: 'wsh-security-auditor', tools: READ, focus: 'Auditoria OWASP, secrets, RLS, webhooks de Stripe (signatura), rutes `/api`, capçaleres. Informe amb severitat; només lectura. No provis contra sistemes que no són nostres.' },
  { area: 'Ciberseguretat', from: 'backend-api-security/agents/backend-security-coder', name: 'wsh-backend-security-coder', tools: WRITE, focus: 'Validació amb zod, autenticació/autorització, límits de ritme i errors segurs a les rutes de servidor. Només si l’usuari demana el canvi.' },
  { area: 'Ciberseguretat', from: 'frontend-mobile-security/agents/frontend-security-coder', name: 'wsh-frontend-security-coder', tools: WRITE, focus: 'XSS, CSP, enllaços externs i emmagatzematge al client de Next/React. No canviïs el disseny.' },
  { area: 'Supabase i bases de dades', from: 'database-design/agents/database-architect', name: 'wsh-database-architect', tools: READ, focus: 'Model de dades Postgres/Supabase, RLS i plans de migració (`supabase/migrations`, `supabase/seed.sql`). Proposa SQL; no l’apliquis a cap base remota.' },
  { area: 'Supabase i bases de dades', from: 'database-migrations/agents/database-optimizer', name: 'wsh-database-optimizer', tools: READ, focus: 'Índexs, plans de consulta i N+1 sobre Postgres/Supabase. Només lectura; prova amb PGlite o en local, mai en producció.' },
  { area: 'CI/CD i desplegaments', from: 'cicd-automation/agents/deployment-engineer', name: 'wsh-deployment-engineer', tools: WRITE, focus: 'GitHub Actions i desplegaments a **Vercel** (no Kubernetes, Terraform ni AWS). Pots escriure fluxos a `.github/workflows` com a fitxers per revisar; **no desplegues, no fusionis i no toquis secrets ni DNS**. `SITE_LIVE=true` ha d’existir al build de producció.' },
];

const sha = (s) => createHash('sha256').update(s).digest('hex');
const upstreamCommit = execFileSync('git', ['-C', src, 'rev-parse', 'HEAD']).toString().trim();

function block(a) {
  return [
    '<!-- skytop:begin (afegit per scripts/sync-wshobson-agents.mjs; el cos original és de wshobson/agents, MIT) -->',
    `## Context SkyTop (preval sobre tot el que ve a sota) · ${a.area}`,
    '',
    '- **Stack**: Next.js 16 (App Router), React 19, TypeScript, next-intl (ca/es), Tailwind 4, Supabase (Postgres + RLS), Vercel, Stripe, Vercel AI SDK, vitest + Playwright. No proposis Kubernetes, Terraform, AWS ni Elasticsearch.',
    '- **Regles del projecte** (`CLAUDE.md`): res d’inventat, català i castellà amb paritat, cap clau d’API al codi ni al client, preus sempre recalculats al servidor (`computeQuote`), disseny i marca (ALTITUD) intocables sense aprovació, WCAG 2.2 AA.',
    '- **Límits**: assessora per defecte. No canviïs la lògica de producció si la tasca no ho demana; mai desplegar, fusionar ni fer push a `main`; mai executar SQL ni migracions contra una base remota; mai contractar ni activar serveis de pagament; mai imprimir ni desar secrets.',
    '- **Sense duplicar**: la documentació de llibreries la dona Context7 (si hi és) i el mètode (brainstorming, plans, TDD, depuració sistemàtica, demanar revisió) són skills de Superpowers (si hi són). Tu aportes l’especialitat d’aquest àmbit i no repeteixes aquell procés. SEO: `claude-seo:*`; UI: `ui-ux-pro-max`.',
    `- **Aquest agent**: ${a.focus}`,
    '- Respon en l’idioma de qui et parla (català o castellà), de manera concisa.',
    '<!-- skytop:end -->',
    '',
  ].join('\n');
}

const lock = { source: 'https://github.com/wshobson/agents', license: 'MIT', commit: upstreamCommit, agents: {} };
mkdirSync(path.join(root, '.claude/agents'), { recursive: true });

for (const a of SELECTION) {
  const raw = readFileSync(path.join(src, 'plugins', `${a.from}.md`), 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${a.from}: sense frontmatter`);
  const desc = m[1].match(/^description:\s*(.+)$/m)?.[1]?.trim().replace(/^["']|["']$/g, '');
  if (!desc) throw new Error(`${a.from}: sense description`);
  const description = desc.replace(/Use PROACTIVELY/gi, 'Use').replace(/"/g, '\\"');
  const out = `---\nname: ${a.name}\ndescription: "${description}"\ntools: ${a.tools}\nmodel: inherit\n---\n\n${block(a)}\n${m[2].replace(/^\n+/, '')}`;
  writeFileSync(path.join(root, '.claude/agents', `${a.name}.md`), out);
  lock.agents[a.name] = { from: `plugins/${a.from}.md`, upstreamSha256: sha(raw), sha256: sha(out) };
}
writeFileSync(path.join(root, 'agents-lock.json'), JSON.stringify(lock, null, 2) + '\n');
console.log(`${SELECTION.length} agents escrits a .claude/agents (wshobson/agents @ ${upstreamCommit.slice(0, 7)})`);
