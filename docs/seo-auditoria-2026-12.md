# Auditoria SEO tècnica i estratègia · SkyTopDigital 2.0

Data: 2026-12-17 (P0 aplicats 2026-12-18) · Eina: Claude SEO `v3.0.0` (rastrejador, `agentic_check`) + Lighthouse 12 · Mètode: **només lectura**.
L'auditoria va ser de només lectura; les correccions P0 de §0 s'han aplicat després, sense tocar disseny, domini ni DNS. La resta són **propostes** per aprovar.

**Abast i límits (honestedat de les dades)**
- Auditat: la build de producció de la branca v2 (`SITE_LIVE=true`, 88 URL rastrejades, 0 errors de rastreig), servida en local. La web actual només s'ha llegit per comparar (títol, canònic, JSON-LD, `robots.txt`, `sitemap.xml`).
- **No tenim** dades de Google Search Console, Bing Webmaster ni d'analítica, ni volums de cerca ni posicions. Cap xifra de cerca d'aquest document és real: les paraules clau van **sense volum** i s'han de validar (§6).
- Lighthouse en local: la categoria SEO surt 92 perquè el canònic apunta a `skytopdigital.com` i no a `localhost` (artefacte de mesura, no un error). Rendiment, mòbil, entorn de proves, un sol mostreig: orientatiu.
- No hi ha Chromium de rastreig renderitzat (host `cdn.playwright.dev` bloquejat); s'ha comprovat que el contingut principal arriba sense JavaScript (806 paraules a la home).
- Visibilitat real a ChatGPT, Gemini i Perplexity: **no mesurable** sense eines de pagament o proves manuals; el que hi ha és la preparació tècnica (§5).

## 0. Estat de les correccions P0 (2026-12-18)

Aplicades a la mateixa PR, sense canvis de disseny (només contingut, enllaços i metadades). Verificat amb una build `SITE_LIVE=true`, 102 URL rastrejades (0 enllaços interns trencats, 0 cadenes de redirecció) i els 78 tests e2e (3 viewports).

| # | Correcció | Com |
|---|---|---|
| 1 | Senyals locals de Lleida | Incorporat `89d2ff3` (`claude/seo-ia-lleida`) adaptat a v2: JSON-LD amb `PostalAddress`, `areaServed`, `email`, `knowsAbout`; NAP al peu (mateix disseny fosc de v2, bloc `<address>`); títol i descripció de la home amb Lleida; servei d'agents d'IA orientat a «agència IA a Lleida» i «WhatsApp IA per a empreses» amb FAQ; `llms.txt` amb adreça i servei en castellà; enllaç contextual article → servei i `x-default` als articles. **No** s'han portat els canvis estructurals de la branca antiga (3 serveis, peu clar, textos legals): v2 manté els seus 4 serveis, el seu peu i els seus legals. Els **H1 no canvien**: «Lleida» va a `title`, descripció, intro, FAQ i schema |
| 2 | Domini canònic `www` | `SITE_URL` per defecte `https://www.skytopdigital.com`: canònics, hreflang, sitemap, `robots` i OG. **No s'ha tocat DNS.** Cal que `NEXT_PUBLIC_SITE_URL` a Vercel estigui **sense definir o igual a `www`** (si estigués a l'apex, ho sobreescriuria) |
| 3 | 10 enllaços 404 del selector d'idioma | El selector renderitzat al servidor tradueix ara el *slug* (mapa servei/article generat al *layout*); abans només ho corregia JavaScript |
| 4 | `robots.txt` en producció | Verificat: amb `SITE_LIVE=true` al build, `User-Agent: *` → `Allow: /` (només es tanquen `/admin`, `/api/`, àrea de client, propostes i accés) i `Sitemap: https://www…/sitemap.xml`. Prova automàtica (`src/app/robots.test.ts`): producció permet indexar i Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User i PerplexityBot no queden bloquejats; fora de producció és `Disallow: /`. **Es manté el risc de build**: `SITE_LIVE=true` ha d'existir **en el build de Vercel** de producció |

Dades legals: l'adreça i el correu públics (Av. de les Garrigues, 21, local 1, 25001 Lleida · hola@skytopdigital.com) vénen de la web actual i de la branca `claude/seo-ia-lleida`; la raó social, el NIF i les dades registrals continuen com a marcadors `[...]` (o `LEGAL_OWNER_NAME`/`LEGAL_OWNER_NIF`). **Cal que la propietat confirmi l'adreça** abans de publicar.

Pendent (no P0): els P1–P3 següents, incloent la pàgina local `agencia-ia-lleida`.

## 1. Escala de classificació

| Impacte | Significat | Prioritat | Quan |
|---|---|---|---|
| Alt | Afecta indexació, enllaços trencats o la clau «agència IA a Lleida» | **P0** | Abans de publicar |
| Alt/Mitjà | Rànquing o conversió en consultes objectiu | **P1** | Primer mes |
| Mitjà | Qualitat i autoritat | **P2** | Primer trimestre |
| Baix | Polit | **P3** | Quan hi hagi temps |

## 2. Resum executiu

La base tècnica és bona: SSR complet, hreflang i canònics correctes, `noindex` automàtic en previsualitzacions i a projectes pendents, capçaleres de seguretat, Lighthouse accessibilitat 100 i *best practices* 100.
El **gran risc** és de continguts: la branca v2 **no té** els senyals locals de Lleida que sí té la web actual (títol, adreça, `areaServed`). Si v2 substitueix la web actual tal com està, es perd el posicionament per «agència IA a Lleida».

## 3. Troballes tècniques

### P0 · Abans de publicar

| # | Troballa | Evidència | Proposta | Esforç |
|---|---|---|---|---|
| 1 | **v2 no té senyals locals de Lleida.** La web actual té títol «Agència digital i d'IA a Lleida», `PostalAddress` (Lleida, 25001), `areaServed` Lleida/Catalunya/Espanya, `email` i `knowsAbout`. v2 només té `areaServed: ["ES"]`, sense adreça, i cap missatge de la UI conté «Lleida». | JSON-LD de v2 vs web actual; `grep -ri lleida src messages` = 0 resultats | Portar el commit existent `89d2ff3` (`claude/seo-ia-lleida`: NAP al peu, schema local, H1/FAQ answer-first, llms.txt) i adaptar-lo a v2. **Contingut, no disseny**, però cal aprovació perquè toca el peu | S |
| 2 | **Domini canònic: apex vs `www`.** v2 genera canònics, hreflang, sitemap i OG cap a `https://skytopdigital.com`, però l'apex fa **308 → `www`** a la web actual. Tot apuntaria a una URL que redirigeix. | `SITE_URL` per defecte a `src/i18n/urls.ts`; `curl -I skytopdigital.com` → 308 | Decidir domini final amb la propietat; el mateix commit `89d2ff3` fixa `www`. **No es toca DNS** sense autorització | XS |
| 3 | **10 enllaços interns 404** al selector d'idioma: a pàgines amb slugs traduïts (serveis, insights) l'HTML inicial enllaça `/ca/serveis/agentes-ia` (slug castellà sota `/ca`). L'idioma correcte només es corregeix amb JS (`SetAlternates` a `useEffect`). Rastrejadors i usuaris sense JS veuen 404. | `broken_internal_links` del rastreig: 10 URL (`/ca/serveis/*`, `/ca/insights/*`, `/es/serveis…`) | Resoldre les alternatives en servidor (passar-les al `Header` des de la pàgina o a `generateMetadata`) en comptes d'un efecte de client. Sense canvi visual | S |
| 4 | **`robots.txt` depèn del build.** Ruta estàtica: s'avalua `SITE_LIVE` en construir. Una build sense `SITE_LIVE=true` genera `Disallow: /` encara que es defineixi després a l'entorn d'execució (ho hem reproduït). | `robots.txt` de 27 bytes en la primera build | Fer-la dinàmica (`export const dynamic = 'force-dynamic'`) o documentar que `SITE_LIVE` s'ha de definir al build de Vercel. Afegir-ho a la llista de llançament | XS |

### P1 · Primer mes

| # | Troballa | Proposta | Esforç |
|---|---|---|---|
| 5 | `Organization`/`ProfessionalService` sense `sameAs`, `telephone` ni `openingHours`; sense `LocalBusiness`-nivell si hi ha oficina atesa al públic. | Només dades **reals** (NAP de `src/content/legal.ts`); `sameAs` amb perfils verificats (GBP, LinkedIn). Validar amb `seo-schema` | S |
| 6 | `lastmod` del sitemap = hora de la build per a totes les pàgines estàtiques (2026-12-17T15:02…); Google l'ignora si sempre canvia. | Usar la data real de modificació del contingut o ometre `lastmod` | S |
| 7 | El sitemap llista només la URL catalana amb alternatives; les URL castellanes no tenen entrada pròpia (excepte insights). | Una `<url>` per idioma amb el seu `xhtml:link` (bona pràctica per hreflang) | XS |
| 8 | Només **2 articles** a Insights per idioma (4 pàgines). Zero contingut que respongui consultes de Lleida. | Pla de continguts (§7) | M |
| 9 | Pàgines de servei amb 200–530 paraules; `automatitzacions` 215 i `agents-ia` 316. Suficient per a transaccional, curt per a autoritat temàtica. | Ampliar amb casos d'ús, procés, preguntes reals de clients (sense inventar-ne), enllaços interns al configurador | M |
| 10 | Falta verificació de propietat (Search Console, Bing) i **IndexNow**: cap `google-site-verification`, `msvalidate.01` ni clau IndexNow. | Afegir verificació per DNS/meta amb valors del propietari (variables d'entorn) i IndexNow per Bing/Copilot/ChatGPT Search | S |
| 11 | `label-content-name-mismatch` (Lighthouse, WCAG 2.5.3): el selector d'idioma mostra «CA»/«ES» però l'`aria-label` és «Llegir en català». | Que l'etiqueta accessible comenci pel text visible («CA — llegir en català») | XS |

### P2 · Primer trimestre

| # | Troballa | Proposta |
|---|---|---|
| 12 | Home: LCP 3,3 s i TBT 230 ms (mòbil simulat, build local); Lighthouse rendiment 88 a la home i 93–94 a serveis. Compleix l'objectiu >90 a serveis, no a la home (3D/moviment). | Mesurar amb CrUX i PageSpeed reals un cop desplegat; si persisteix, diferir l'escena 3D fora del camí crític **sense canviar-ne el disseny**; CLS home 0,073 (bo, vigilar) |
| 13 | Cap imatge `<img>` detectada (0 a totes les pàgines): contingut visual és 3D/CSS/SVG. No hi ha SEO d'imatges. | Si s'afegeixen fotos reals de l'equip/oficina, amb `alt` i dimensions; no n'hi ha cap d'obligatòria |
| 14 | `Service` + `FAQPage` a totes les pàgines de servei. `FAQPage` ja no dona *rich result* a Google però serveix per a llegibilitat per IA. | Mantenir; afegir `Offer`/`priceSpecification` coherent amb `computeQuote` (mai preus escrits a mà) |
| 15 | Enllaços interns d'ES→CA passen per `/ca/…` (307) abans d'arribar a l'URL sense prefix. | Enllaçar directament a l'URL canònica |

### P3 · Polit

- Duplicats de títol/descripció pels paràmetres `?p=` i `?c=`: ja tenen canònic correcte; només soroll al rastreig. Valorar `noindex, follow` a les variants o treure l'enllaç rastrejable.
- Descripcions curtes a pàgines legals (10–25 caràcters) i `Host:` a `robots.txt` (directiva només de Yandex, innòcua).
- Desar l'informe de rastreig com a base de comparació (`seo-drift`) abans de cada llançament gran.

### Ja correcte (no tocar)

SSR i contingut sense JS · `robots.txt` i sitemap accessibles · canònics, hreflang i `x-default` recíprocs en CA/ES · títol, descripció i OG/Twitter a totes les pàgines · un sol `<h1>` per pàgina · capçaleres HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `nosniff` · `noindex` en previsualitzacions, àrea de client, propostes i projectes pendents · `llms.txt` amb serveis i preus · accessibilitat 100 / *best practices* 100 · 404 correcte (`http-404` passa).

## 4. SEO local · «agència IA a Lleida»

Estat: **la web actual** ho cobreix parcialment (títol, adreça, `areaServed`); **v2 no**. Pla:

1. **Perfil de Google Business** (categoria principal «Agència de màrqueting digital» o «Empresa de programari»; comprovar categories actuals a GBP): verificar, completar serveis, àrea de servei, fotos reals. Producte propi: el servei «SEO local» ja existeix a 49 €/mes, aplicar-lo a casa.
2. **NAP idèntic** al peu, JSON-LD, GBP, Bing Places i directoris (una sola font: `src/content/legal.ts`).
3. **Pàgina d'aterratge local real** `/ca/agencia-ia-lleida` (i `/es/agencia-ia-lleida`) amb contingut útil, no un clon per ciutat: com treballem a Lleida, sectors locals que *realment* atenem, FAQ, mapa, CTA al configurador. Només si hi ha servei real al territori.
4. **Ressenyes**: demanar-les als clients reals; **mai** publicar-ne ni agregar valoracions sense una font verificable (`AggregateRating` prohibit sense dades reals).
5. **Bing Places** i Apple Business Connect (gratuïts): importen des de GBP.
6. Cites i enllaços locals legítims: cambra de comerç, associacions i directoris d'empresa de Lleida on l'empresa ja sigui membre; sense compra d'enllaços.

## 5. Google, Bing i cercadors d'IA

| Àmbit | Estat v2 | Acció |
|---|---|---|
| Google | Indexable un cop `SITE_LIVE=true`; sitemap vàlid | Search Console (propietat de domini per DNS), enviar sitemap, vigilar *Pages* i *Core Web Vitals* |
| Bing / Copilot | Sense verificació ni IndexNow | Bing Webmaster Tools + `msvalidate.01` + IndexNow (P1 #10); importar des de GSC |
| ChatGPT Search / Perplexity / Gemini | Llegeixen la web: no estan bloquejats `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot` ni `Googlebot` | Mantenir; fer contingut citable (resposta directa a les primeres 40–60 paraules, dades amb font, dates, autoria) |
| Bots d'entrenament | `GPTBot`, `ClaudeBot`, `anthropic-ai`, `CCBot`, `Google-Extended`, `Applebot-Extended`, `Bytespider`, `meta-externalagent` **bloquejats** | Decisió de negoci de la propietat: bloquejar l'entrenament no impedeix aparèixer a respostes amb cerca, però redueix presència al coneixement base dels models. No s'ha canviat |
| `llms.txt` | Present, amb serveis i preus, només en català | Afegir secció en castellà i ubicació/contacte (el commit `89d2ff3` ho fa) |
| `agentic_check` | 5 passen (SSR, robots, grups IA, llms.txt, 404); informatius: `Content-Signal`, versió Markdown | Opcional: `Content-Signal: search=yes, ai-input=yes, ai-train=no` a `robots.txt` |

Proves manuals recomanades (cost zero): cada mes, 10 preguntes («millor agència IA a Lleida», «automatitzar WhatsApp per a una empresa»…) a ChatGPT, Gemini, Perplexity i Copilot, registrant si SkyTopDigital surt citada, amb quina URL i quins competidors. Desar a `docs/seo-visibilitat-ia/AAAA-MM.md`.

## 6. Estratègia de paraules clau

Cap volum ni dificultat és real: **validar** amb Google Keyword Planner (gratuït amb compte de Google Ads, sense campanya), Search Console i Bing Webmaster abans de decidir inversió. Intents: T = transaccional, C = comercial, I = informatiu.

| Clúster | Termes objectiu (ca / es) | Intent | Pàgina | Estat |
|---|---|---|---|---|
| **Local IA (principal)** | agència IA Lleida · agència d'intel·ligència artificial Lleida / agencia IA Lleida | T | Home + `/agencia-ia-lleida` (nova) | Falta a v2 |
| Agents IA | agent IA per a empresa · chatbot WhatsApp per a empreses · agents IA WhatsApp / agente IA WhatsApp empresas | T | `/serveis/agents-ia` | Existeix |
| Automatització | automatització empresarial · automatitzar processos amb IA · automatización de procesos empresas | T | `/serveis/automatitzacions` | Existeix |
| Web | disseny web Lleida · web per subscripció · pàgina web para empresas por suscripción | T/C | `/serveis/webs-premium`, `/plans` | Existeix; afegir variant local |
| CRM / software | CRM a mida · software a mida Lleida · desarrollo de software a medida | T | `/serveis/crm-i-software-a-mida` | Existeix |
| Informatiu | què pot fer un agent IA a WhatsApp · web per subscripció o pagament únic · quant costa automatitzar | I | `/insights/*` | 2 articles |

Estructura: un sol clúster per intenció, una URL per terme (sense canibalitzar), enllaços interns cap al configurador. Paritat CA/ES: cada pàgina i terme als dos idiomes amb el seu propi slug (ja ho fa v2).

## 7. Estratègia de continguts (12 setmanes, proposta)

Principis: respostes directes, dades amb font, casos **reals** només amb permís del client (els projectes de v2 estan `pending` i `noindex`), cap estadística inventada, publicar en CA i ES alhora.

| Setmana | Peça | Clúster | Format |
|---|---|---|---|
| 1–2 | Pàgina local `agencia-ia-lleida` (CA/ES) | Local IA | Pàgina de servei |
| 2–3 | «Què pot fer un agent IA per a la teva empresa a Lleida» | Agents IA | Guia |
| 4 | «Automatitzar la facturació i el seguiment de clients: 5 fluxos que sí funcionen» | Automatització | Guia amb exemples propis |
| 5–6 | «Quant costa una web per subscripció» (amb `computeQuote`, no xifres escrites) | Web | Comparativa |
| 7 | Cas d'èxit **real** si un client ho autoritza | Tots | Cas |
| 8–9 | «Pla d'IA per a pimes: per on començar» | Agents IA | Guia + lead magnet (`lead-magnets`) |
| 10 | «CRM a mida o CRM de mercat» | CRM | Comparativa |
| 11–12 | Revisió de rendiment (GSC) i refresc de 4 peces | Tots | Actualització |

Cada peça: `seo-content-brief` abans d'escriure, `copywriting` + `copy-editing` després, `schema` (Article), enllaç intern al servei i CTA al configurador.

## 8. Ordre d'execució recomanat

1. **Aprovar** domini final (`www` o apex) i el port de `89d2ff3` (P0 #1–2).
2. Corregir enllaços 404 del selector d'idioma i fer `robots` dinàmic (P0 #3–4). Cap canvi visual.
3. Verificar GSC + Bing + IndexNow; enviar sitemap (P1 #10).
4. Pàgina `agencia-ia-lleida`, GBP i primers articles (§4, §7).
5. Mesurar a 4 i 8 setmanes amb GSC i proves d'IA; re-rastrejar amb `seo-drift` contra aquesta base.

Els P0 de §0 estan aplicats i esperen revisió; la resta no s'aplica sense aprovació. Cap pas contracta serveis de pagament.
