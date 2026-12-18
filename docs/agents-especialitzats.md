# Agents especialitzats (wshobson/agents)

Configuració reutilitzable per a **SkyTopDigital, ModularDom, Assessoria 3.0** i webs de clients.
Font: [wshobson/agents](https://github.com/wshobson/agents) (MIT, © Seth Hobson), commit `ec7a90c`
(catàleg de 94 plugins, 199 agents). Només n'hem agafat **12 agents**; la resta no s'instal·la.

> No canvia cap lògica de producció, no activa serveis de pagament i no instal·la servidors MCP, *hooks* ni comandes.
> Són fitxers `.claude/agents/wsh-*.md` versionats: les sessions noves al núvol els carreguen soles.

## 1. Per què fitxers i no el plugin sencer

El catàleg es pot instal·lar com a *marketplace*, però cada plugin porta tots els seus agents, skills i comandes
(`backend-development` en té 8 agents, 9 skills i una comanda; moltes són per a Kubernetes, Terraform o Temporal, que no fem servir).
Això infla el context de cada sessió i duplica agents amb el mateix nom entre plugins (`debugger`, `test-automator`, `security-auditor`
apareixen fins a 8 vegades amb contingut diferent). Per això **copiem només l'agent**, amb una transformació mínima i reproduïble.

## 2. Selecció (12) i criteri

| Àmbit | Agent | Eines | Què fa a SkyTop |
|---|---|---|---|
| Arquitectura | `wsh-backend-architect` | lectura | Dissenya rutes API, límits de mòdul i dades (Next.js + Supabase) |
| Arquitectura | `wsh-architect-review` | lectura | Revisa decisions i canvis d'arquitectura |
| IA i automatització | `wsh-ai-engineer` | escriptura | Agents d'IA, RAG i fluxos amb Vercel AI SDK; sense enviaments ni claus al client |
| Depuració | `wsh-debugger` | escriptura | Causa arrel, `git bisect`, deriva de dependències |
| Depuració | `wsh-error-detective` | lectura | Correlació de logs i errors de desplegament |
| Proves i qualitat | `wsh-test-automator` | escriptura | vitest, Playwright i RLS; executa `npm run test:all` |
| Ciberseguretat | `wsh-security-auditor` | lectura | Auditoria OWASP, secrets, RLS, webhooks de Stripe |
| Ciberseguretat | `wsh-backend-security-coder` | escriptura | Validació (zod), autenticació i límits a les rutes de servidor |
| Ciberseguretat | `wsh-frontend-security-coder` | escriptura | XSS, CSP, enllaços externs |
| Supabase i BD | `wsh-database-architect` | lectura | Model Postgres, RLS i plans de migració |
| Supabase i BD | `wsh-database-optimizer` | lectura | Índexs, plans de consulta, N+1 |
| CI/CD | `wsh-deployment-engineer` | escriptura | GitHub Actions i desplegaments a Vercel; **no desplega** |

**«Lectura»** = `Read, Grep, Glob, Bash` (sense `Edit`/`Write`); **«escriptura»** afegeix `Edit, Write`. Cap agent té `WebFetch` ni `Agent`.

### Descartats (i per què)

| Descartat | Motiu |
|---|---|
| `code-reviewer`, `tdd-orchestrator`, `team-*`, `conductor`, `context-manager`, comandes de depuració/revisió | **Mètode** (TDD, depuració sistemàtica, plans, revisió): ho cobreix Superpowers |
| `api-documenter`, agents de documentació de llibreries | Documentació d'APIs: ho cobreix Context7 |
| `seo-*`, `ui-design`, `accessibility-compliance`, `frontend-developer` | Ja hi ha `claude-seo:*`, `ui-ux-pro-max`, `frontend-design`, `web-design-guidelines` |
| `customer-sales-automation`, `payment-processing`, `social-publishing` | Duplicarien `sales-copilot` i el playbook; toquen enviaments i pagaments |
| `kubernetes-*`, `terraform-specialist`, `cloud-architect`, `temporal-python-pro`, `blockchain`, `quant`, `game`, llenguatges (Python, Rust, Java…) | No és el nostre stack (Vercel + Supabase + TypeScript) |
| `protect-mcp`, `pensyve`, `deja-vu`, `review-agent-governance` | Instal·len *hooks*/MCP/memòria externa: fora d'abast |
| `sql-pro`, `devops-troubleshooter`, `security-compliance`, `threat-modeling-expert` | Se solapen amb els triats; es poden afegir més endavant |

**Superpowers i Context7 no estan instal·lats en aquest projecte ni al contenidor del núvol**: la separació és de disseny
(cada agent ho diu al seu bloc de context). Si els afegiu, no hi haurà duplicats: ells aporten mètode i documentació, nosaltres l'especialitat.

## 3. Què es modifica de cada agent

`scripts/sync-wshobson-agents.mjs` escriu cada fitxer amb:

1. `name: wsh-<nom>`: prefix que evita col·lisions amb Superpowers o plugins futurs.
2. `model: inherit`: el cost el decideix la sessió (l'original fixa `opus`/`haiku` en alguns).
3. `tools` restringides (taula §2).
4. «Use PROACTIVELY» → «Use»: cap agent s'activa sol.
5. Un bloc `<!-- skytop:begin … end -->` just sota el frontmatter, amb stack real, regles de `CLAUDE.md`, límits (no desplegar, no fusionar, no SQL remot, no pagament, no secrets) i la tasca concreta.

El cos original **no es toca**. `agents-lock.json` desa el commit d'origen i el hash de l'original i del resultat; una prova (`src/lib/specialist-agents.test.ts`) falla si algú n'edita un a mà.

## 4. Ús

Claude els tria sol segons la `description`, o s'invoquen pel nom: «fes servir `wsh-security-auditor` per revisar `src/app/api/stripe`».
Exemples:

- «`wsh-database-architect`: proposa una migració per a X, sense aplicar-la.» → SQL per revisar a `supabase/migrations`, validat amb `npm run test:db`.
- «`wsh-test-automator`: cobreix el flux del configurador.» → proves vitest/Playwright; executa `npm run test:all`.
- «`wsh-deployment-engineer`: proposa un workflow de CI.» → fitxer a `.github/workflows` per revisar; no s'activa res (ara no hi ha `.github`).

## 5. Verificar en una sessió nova al núvol

1. Clonar la branca en un directori net i, dins, executar un torn mínim amb l'esdeveniment `init`:
   ```bash
   claude -p "ok" --output-format stream-json --verbose --max-turns 1 | grep '"subtype":"init"'
   ```
   El camp `agents` ha de contenir els 12 `wsh-*` i `sales-copilot` (comprovat el 2026-12-18 sobre un clon net: 13 de 20 agents totals; la resta són els integrats). `claude agents` **no** serveix: gestiona sessions en segon pla, no definicions.
2. `npx vitest run src/lib/specialist-agents.test.ts` (16 proves).
3. No cal instal·lar res ni confiar en cap plugin: són fitxers del repo.

## 6. Actualitzar o ampliar

```bash
git clone https://github.com/wshobson/agents /tmp/wsh && git -C /tmp/wsh checkout <commit>
# llegir els canvis dels agents triats; editar SELECTION a scripts/sync-wshobson-agents.mjs si cal afegir-ne
node scripts/sync-wshobson-agents.mjs /tmp/wsh && npm test
```

Per afegir-ne un: nova entrada a `SELECTION` (àrea, ruta d'origen, `tools`, `focus`), regenerar, i comprovar que no dupliqui res (la prova ho vigila).
**Llegeix l'agent abans d'incorporar-lo**: és text de tercers que es converteix en instruccions.

## 7. Reutilitzar en una altra web

Copiar `scripts/sync-wshobson-agents.mjs`, `agents-lock.json`, `.claude/agents/wsh-*.md` i la prova; adaptar el bloc `block()` del *script*
(stack i regles de la nova web) i regenerar. Els agents són agnòstics del client: només canvia el context.
