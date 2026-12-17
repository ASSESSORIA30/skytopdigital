# Marketing Skills a SkyTop Sales AI

Configuració reutilitzable per a **SkyTopDigital, Sellbird, ModularDom i Assessoria 3.0**.
Font: [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) (MIT), commit `913b902` (2026-12-14).

> Res d’aquesta configuració envia missatges, activa automatitzacions ni contracta serveis. Els
> enviaments reals continuen darrere `evaluateSendGate` (`src/lib/sales/registry.ts`) i els interruptors
> d’`automation_settings`, que segueixen apagats.

## 1. Què hi ha instal·lat

Instal·lació a nivell de projecte amb la CLI oficial (es fa servir dins `.claude/skills/`, que és el que
llegeix Claude Code, incloses les sessions noves al núvol perquè el directori està versionat):

```bash
npx skills@latest add coreyhaines31/marketingskills -a claude-code -y \
  --skill product-marketing prospecting cold-email emails sales-enablement revops offers \
          customer-research marketing-psychology copy-editing lead-magnets competitor-profiling
```

`skills-lock.json` (arrel) desa el commit i el hash de cada skill per poder reproduir-ho i detectar canvis.

| Skill | Per a què la fem servir | Etapes |
|---|---|---|
| `product-marketing` | Context de cada marca (`.agents/brands/<marca>/product-marketing.md`), base de totes les altres | Totes |
| `prospecting` | ICP, senyals de compra, recerca de comptes (fonts amb llicència, mai *scraping* de LinkedIn) | Primer contacte |
| `cold-email` | Primer contacte i seguiments 1:1, assumptes, gestió de respostes | Primer contacte, seguiment |
| `customer-research` | Diagnòstic, frases literals del client, JTBD | Diagnòstic |
| `revops` | Etapes del lead (MQL/SQL), puntuació, traspàs a persona | Diagnòstic, reunió |
| `sales-enablement` | Proposta, objeccions, guions de trucada i demo, *win-loss* | Proposta, objeccions, reunió, tancament |
| `offers` | Estructura de l’oferta, garanties honestes, urgència real | Proposta, tancament |
| `marketing-psychology` | Ancoratge, aversió a la pèrdua… amb límits ètics | Objeccions, tancament |
| `emails` | Seqüències automatitzades (benvinguda, *nurture*, recordatoris de proposta) | Seguiment |
| `copy-editing` | Treure fórmules genèriques i «tics d’IA» d’un esborrany | Totes |
| `lead-magnets` | Recursos per captar contactes amb consentiment (formulari del configurador) | Captació |
| `competitor-profiling` | Fitxes de competidors separant fets i inferències | Proposta, objeccions |

Ja existien (instal·lades el 2026-12-01 des del commit `68882ca`, **no s’han tocat**): `copywriting`, `cro`,
`pricing`, `seo-audit`, `ai-seo`, `content-strategy`, `site-architecture`, `schema`.
Les sis primeres tenen versió nova a l’origen; actualitzar-les és una decisió a part (vegeu §8).

**No instal·lades** (poc útils ara o fora d’abast): `ads`, `ad-creative`, `aso`, `paywalls`, `onboarding`,
`sms`, `social`, `video`, `image`, `influencer-marketing`, `directory-submissions`, `programmatic-seo`…
Es poden afegir amb la mateixa comanda i `--skill <nom>`.

## 2. Peces pròpies del projecte

| Peça | Ruta | Què fa |
|---|---|---|
| Playbook comercial | `src/lib/sales/playbook/` | Funcions pures (sense xarxa ni BD): etapes, sectors, objeccions, política de contacte, linter de missatges, *brief* de contacte |
| Proves | `src/lib/sales/playbook/playbook.test.ts` | 25 proves amb empreses i persones fictícies (dominis `.test`) |
| Revisor a demanda | `src/lib/sales/playbook/review-draft.test.ts` | Passa el linter a un esborrany concret (s’omet a `npm test`) |
| Subagent | `.claude/agents/sales-copilot.md` | Redacta i revisa esborranys amb les skills i el playbook; **no envia** |
| Context de marca | `.agents/brands/<marca>/product-marketing.md` | Un per marca (`skytopdigital`, `sellbird`, `modulardom`, `assessoria-3-0`) + `_template` |

### Estratègia per etapa (`stages.ts`)

| Etapa | Objectiu | Clau |
|---|---|---|
| Primer contacte | Una resposta, no una venda | Començar per un senyal observat amb font, una hipòtesi, una sola petició, 80-120 paraules |
| Diagnòstic | Problema, impacte, urgència, pressupost orientatiu i decisor | Preguntes del perfil del sector; frases literals del client |
| Proposta | Que el client la pugui defensar internament | Problema en paraules seves, fases, preu de `computeQuote`, cost de no fer res |
| Objeccions | Entendre l’objecció real | Reconèixer → preguntar → fet verificable → pas petit; mai baixar preu sense reduir abast |
| Reunió | Curta, amb agenda i decisor | Dues franges o enllaç de reserva; tancar amb pas i data |
| Tancament | Facilitar el sí o el no | Acceptació digital; acceptar el no i registrar el motiu |
| Seguiment | Aportar alguna cosa nova o deixar-ho | Màxim dos recordatoris (+3 i +7 dies), aturar-ho tot quan respon |

### Personalització

- **Sector** (`sectors.ts`): construcció industrialitzada, serveis professionals, comerç local, hostaleria,
  indústria B2B, salut, comerç electrònic i genèric. Cada perfil té hipòtesis de problema (per preguntar,
  no per afirmar), preguntes de diagnòstic, vocabulari i objeccions probables.
- **Empresa**: només a partir de `Signal { kind, fact, source }`. Sense senyal amb font, `buildContactBrief`
  no genera esborrany (`blockers: ['no_signals']`). Això és el que evita els textos genèrics.
- **Idioma**: tot és bilingüe `ca`/`es` amb paritat (la prova ho comprova). El linter bloqueja un text en
  l’idioma equivocat.

### Linter de missatges (`lint.ts`)

Bloqueja: fórmules genèriques («espero que et trobis bé», «som líders»), camps sense substituir
(`{{nom}}`, `[signatura…]`), afirmacions sense font (%, «x3», «més de 100 clients»), imports fora de proposta,
assumptes «Re:» falsos, dues o més paraules d’spam, idioma equivocat, falta de baixa i primer contacte
sense referència a cap senyal. Avisa: llargada, «tics d’IA» («no és X, és Y»), majúscules/exclamacions,
més d’una pregunta en el primer contacte.

## 3. Privadesa i baixes (`compliance.ts`)

Criteri conservador, **no és assessorament legal** (cal revisió de l’assessoria abans d’activar enviaments):

| Canal | Sense consentiment | Amb consentiment |
|---|---|---|
| Correu, WhatsApp | Bloquejat (LSSI art. 21), excepte client actual i servei similar, amb baixa | Permès, amb línia de baixa |
| Telèfon | Només 1:1 per una persona (interès legítim), fora de la llista Robinson | Permès |
| LinkedIn | Només 1:1 manual, amb opció de no rebre més missatges | Permès |

- La baixa mana sempre (`optedOut` → bloquejat a tots els canals).
- `detectOptOut(text)` reconeix «baixa», «baja», «stop», «no em torneu a escriure», «borrad mis datos»…
  Prefereix falsos positius (una persona ho revisa) a falsos negatius.
- `cold-email` i `prospecting` són d’origen nord-americà: aquí **no** es fan campanyes massives en fred
  per correu. El primer contacte sense consentiment és per telèfon o LinkedIn, 1:1 i fet per una persona.

## 4. Integració amb els agents comercials actuals

| Automatització actual | Skills | Ús del playbook | Canvi proposat (no aplicat, cal aprovació) |
|---|---|---|---|
| `lead_qualification` (`qualification.ts`) | `revops`, `customer-research` | `sectorProfile()` per afegir preguntes de diagnòstic al resum | Desar `sector` al lead i definir MQL/SQL per bandes de `score` |
| `sales_assistant` (`/api/advisor`) | `sales-enablement`, `marketing-psychology` | `detectObjections()` per orientar la resposta | Afegir al *prompt* el mètode d’objeccions (reconèixer → preguntar → fet → pas) |
| `proposal_generation` / PDF | `sales-enablement`, `offers` | `STAGE_GUIDES.proposal` | Obrir la proposta amb el problema en paraules del client (camp de diagnòstic) |
| `proposal_followup` (`followup.ts`) | `emails`, `cold-email` | `lintMessage(..., { stage: 'followup' })` | El 2n recordatori amb un angle nou (avui repeteix el text del 1r). El text actual ja inclou la baixa |
| `interest_detection` / `human_handoff` | `revops` | `detectOptOut()` i `detectObjections()` sobre respostes entrants | Si `detectOptOut` → crear `consents.granted = false` automàticament (avui és manual, checklist punt 5) |
| Nou: `sales-copilot` (Claude Code) | Totes les de §1 | `buildContactBrief()` + `reviewDraft()` | — |

Cap d’aquests canvis toca enviaments: s’han de fer en una PR a part i passar per «Prova en sec».

## 5. Com es fa servir

En una sessió de Claude Code (local o al núvol) dins aquest repositori:

```text
Fes servir el subagent sales-copilot. Marca: modulardom. Client fictici: «Cases Exemple SL», gerent Marta,
català, sector construction_industrialized, canal linkedin, sense consentiment, revisat per una persona.
Senyal: «El formulari de pressupost no demana la ubicació de la parcel·la» (https://cases-exemple.test/pressupost).
Prepara el primer contacte.
```

### Revisar un esborrany

```bash
DRAFT=/ruta/esborrany.txt LOCALE=ca CHANNEL=email STAGE=first_contact OPT_OUT=1 \
SIGNALS="La carta del restaurant només està en català" \
npx vitest run src/lib/sales/playbook/review-draft
```

Surt el JSON amb `ok`, `score` i `issues`; la prova falla si hi ha algun problema bloquejant.

## 6. Reutilitzar-ho a Sellbird, ModularDom i Assessoria 3.0

**Dins aquest repositori:** omplir `.agents/brands/<marca>/product-marketing.md` amb la skill
`product-marketing` («actualitza el context de ModularDom»). Tot el que hi sigui **PENDENT** no es fa servir.

**En un altre repositori:**

1. `npx skills@latest add coreyhaines31/marketingskills -a claude-code -y --skill <mateixa llista de §1>`
   (o copiar `skills-lock.json` i la carpeta de cada skill).
2. Copiar `.claude/agents/sales-copilot.md`, `.agents/brands/_template/` i la carpeta de la marca.
3. Copiar `src/lib/sales/playbook/` (no depèn de res del projecte; només `vitest` per a les proves).
4. Afegir a `CLAUDE.md` del repositori les regles de §3 i «no inventar clients ni xifres».
5. Executar `npx vitest run src/lib/sales/playbook`.

## 7. Verificació

- `npm test` (135 proves, inclou les 25 del playbook), `npm run typecheck`, `npx eslint src/lib/sales/playbook`.
- Sessió nova de Claude Code al núvol sobre aquesta branca: les 12 skills apareixen a la llista de skills
  disponibles i el subagent `sales-copilot` es pot invocar (vegeu la PR per al resultat).

## 8. Actualitzar

```bash
npx skills@latest add coreyhaines31/marketingskills -a claude-code -y --skill <nom>
git diff .claude/skills/<nom> skills-lock.json   # revisar abans de fer commit
```

Les skills s’executen amb els permisos de l’agent: revisar sempre el diff (sobretot carpetes `scripts/`)
abans d’acceptar una actualització.
