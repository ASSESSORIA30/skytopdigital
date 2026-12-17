# Product Marketing Context — SkyTopDigital

**Document version:** v1 (esborrany automàtic a partir del codi; cal revisió de la propietat)
**Last updated:** 2026-12-17
**Idiomes:** català i castellà amb paritat completa. Escriu sempre en l’idioma del client (`leads.locale`).

> Regla del projecte: no inventar clients, testimonis, resultats ni estadístiques. Els camps marcats
> **PENDENT** no es poden fer servir en missatges fins que la propietat els confirmi per escrit.

## Product Overview
**One-liner:** Webs premium, CRM, software a mida, automatitzacions i agents d’IA per subscripció mensual.
**What it does:** Dissenya i programa webs a mida (velocitat, accessibilitat i SEO des del primer dia), CRM adaptats al procés comercial, eines internes, automatitzacions entre eines i agents d’IA. Tot es paga amb una quota mensual que inclou allotjament, manteniment i hores de canvis.
**Product category:** Agència digital / desenvolupament web i software per subscripció.
**Product type:** Servei recurrent (B2B).
**Business model:** Quota mensual sense IVA segons el catàleg (`src/lib/catalog/default-catalog.ts`). Els imports sempre surten de `computeQuote` al servidor; mai s’escriuen a mà en un missatge.

## Target Audience
**Target companies:** Pimes i professionals de Catalunya i la resta de l’Estat (focus local a Lleida segons la branca SEO). Sector: **PENDENT** de confirmar prioritats.
**Decision-makers:** Gerència / propietat; direcció comercial en empreses amb equip de vendes.
**Primary use case:** Tenir una web que capti clients i ordenar el procés comercial (contactes, pressupostos, seguiment).
**Jobs to be done:**
- Que la web generi contactes qualificats.
- Deixar de perdre pressupostos i seguiments en correus i fulls de càlcul.
- Treure feina repetitiva a l’equip.

## Personas
| Persona | Cares about | Challenge | Value we promise |
|---------|-------------|-----------|------------------|
| Gerent de pime | Cost previsible, poc temps | No té equip digital | Quota mensual amb manteniment inclòs |
| Direcció comercial | Seguiment de clients | Dades disperses | CRM adaptat al seu procés |
| Administració | Menys feina manual | Tasques repetitives | Automatitzacions amb alertes |

## Problems & Pain Points
**Core problem:** La part digital no ajuda a vendre i el seguiment comercial depèn de la memòria de les persones.
**Why alternatives fall short:** **PENDENT** (validar amb entrevistes; vegeu skill `customer-research`).
**What it costs them:** **PENDENT** (no fer servir xifres sense font).

## Competitive Landscape
**PENDENT.** Fer servir la skill `competitor-profiling` i separar fets observats d’inferències.

## Differentiation
- Subscripció mensual sense quota d’alta (segons catàleg) amb allotjament, manteniment i hores de canvis.
- Web, CRM, automatitzacions i IA del mateix equip (pla Business 360).
- Pressupost recalculat al servidor; proposta i acceptació digital amb evidència.

## Objections & Anti-Personas
Vegeu `src/lib/sales/playbook/objections.ts` (preu, ara no, ja tenim, no tinc temps, envia’m informació, ho farem nosaltres, comitè, protecció de dades).
**Anti-persona:** qui vol un projecte puntual sense manteniment ni relació mensual. **PENDENT** de confirmar.

## Customer Language
**PENDENT.** Anotar frases literals de clients (amb permís) a la secció Learnings.
**Words to use:** pressupost, quota mensual, manteniment inclòs, canvis, clients, seguiment.
**Words to avoid:** «solucions integrals», «líders», «revolucionari», «sinergies», «potenciar», xifres sense font.

## Brand Voice
- **Directe i proper:** frases curtes, de persona a persona; tuteig en català i castellà per defecte, «vostè/usted» si el client el fa servir.
- **Concret:** parlar del cas del client, no de nosaltres.
- **Honest:** si no encaixa, dir-ho.

## Proof Points
**PENDENT.** Els projectes de `src/content/projects.ts` estan en estat `pending`: no es poden citar com a casos ni resultats fins que la propietat els aprovi.

## Goals
**Key conversion action:** sol·licitud del configurador (`POST /api/leads`) o reserva de trucada.

## Learnings
_(buit)_
