# SkyTopDigital 2.0 — Fase 2: lliurament

Branca `feature/skytopdigital-v2`. Previsualització a Vercel (`skytopdigital.vercel.app`, protegida amb Vercel Authentication i no indexable). No s'ha tocat el domini definitiu ni la web actual.

## Què hi ha fet

### 1. Web pública: concepte ALTITUD + BLUEPRINT
- **Logotip**: redibuix vectorial fidel del símbol (`public/brand/symbol.svg`), wordmark en Montserrat convertit a traços, versions per a fons clar i fosc (`npm run brand:build`).
- **Portada**: el símbol en 3D (tres capes extrudides: cim, cinta i base), que s'acoblen en carregar la pàgina. Hi ha un mar de núvols nocturn fet amb shader i estrelles. La càmera puja amb l'scroll. Titular "Més amunt." amb l'eix d'amplada de la tipografia animat. Té un botó per aturar l'animació.
- **Quan no es carrega el 3D**: en mòbil, sense GPU real, amb estalvi de dades o amb *reduced motion* es mostra el símbol en SVG amb un moviment suau. Així es protegeix el rendiment.
- **Pàgines**: serveis (índex + 4 fitxes), plans, projectes (6 casos), Insights (blog per categories), nosaltres, contacte, legals (4) i 404. Totes en català i castellà, amb rutes localitzades.
- **SEO**: metadades per idioma, canonical i `hreflang` recíprocs (també als slugs traduïts), JSON-LD (ProfessionalService, Service, Offer, FAQPage, Article, BreadcrumbList), sitemap amb alternates, robots, `llms.txt` i imatges OG dinàmiques.

### 2. Configurador intel·ligent i captació
- 5 passos: negoci, processos, serveis, pressupost i proposta.
- Recomanació per regles transparents i detecció d'oportunitats d'automatització.
- Anàlisi de la web del client amb consentiment i protecció SSRF.
- Assessor comercial amb IA. Només pot donar imports a través del motor de preus.
- Quota en temps real, validada sempre al servidor.
- Suggeriment de Business 360 només quan cobreix realment les quantitats triades.
- Registre del lead amb els consentiments, petició de reunió (franges o enllaç de calendari) i proposta en PDF descarregable.
- Pàgina pública de proposta amb acceptació digital: es guarden evidències amb l'IP en hash.

### 3. CRM i automatitzacions (`/admin`)
- **Comercial**: dashboard, pipeline amb els 8 estats + perdut, fitxa de lead, propostes, comunicacions, tasques i estadístiques. Les estadístiques es calculen només amb dades reals.
- **Clients**: clients actius, contractes, projectes amb notes internes separades, i sol·licituds i incidències.
- **Ingressos**: subscripcions, facturació, ingressos i despeses.
- **Configuració i contingut**: tarifes editables (preus, límits, IVA, descomptes autoritzats), automatitzacions i CMS d'Insights amb IA.
- **Interruptors de les automatitzacions**: 11, cadascun amb dos interruptors (activar / enviaments externs). Tots els enviaments estan desactivats. Sense consentiment, credencials i interruptors, el missatge es registra com a "blocked" i no s'envia.

### 4. Àrea de clients (`/area-client`, `/es/area-cliente`)
- Serveis i quota, estat del projecte, factures i contractes, sol·licituds de canvi i incidències, missatges, documents i contractació de serveis addicionals.

### 5. Stripe (només mode de proves)
- Checkout de subscripcions amb preus calculats al servidor, portal del client, canvis de pla amb prorrateig i cancel·lació a final de període.
- El webhook és idempotent i rebutja els esdeveniments *livemode*. Les claus `sk_live_` es rebutgen.

### 6. Base de dades (Supabase)
- Esquema complet amb RLS forçat a totes les taules, rols admin/staff/client i separació estricta per client (també als fitxers de Storage).
- Registre d'activitat per triggers. Cap usuari pot escalar el seu propi rol. Un article no es pot publicar sense revisor humà.

## Proves executades
| Prova | Resultat |
|---|---|
| TypeScript estricte | Sense errors |
| Unitàries (Vitest): preus, recomanacions, SSRF, consentiments, PDF… | 110/110 |
| RLS a Postgres en memòria (PGlite) | Superades |
| Paritat de traduccions ca/es | Correcta |
| E2E + axe WCAG 2.2 AA a escriptori, tauleta i mòbil (Playwright) | 71/71 |
| Lighthouse mòbil (simulat) | Rendiment 84–93 · Accessibilitat 100 · Bones pràctiques 100 |

El SEO de Lighthouse surt baix només perquè la previsualització és `noindex` a propòsit.

## Pendent de decisió o de dades del propietari
1. **Supabase**: crear un projecte nou i independent, aplicar les migracions i configurar les variables d'entorn. Fins aleshores, el CRM i l'àrea de clients mostren dades fictícies.
2. **Claus**: AI Gateway, Resend, WhatsApp Cloud API i Stripe (test), a les variables d'entorn de Vercel. Mai al repositori.
3. **Portafolis**: estat real (publicat / en desenvolupament), textos i captures aprovades de cada projecte. Ara mateix es mostren com a "cas en preparació", amb `noindex`.
4. **Textos legals**: dades de l'empresa (marcades en groc) i revisió jurídica.
5. **Rendibilitat**: revisar els límits per pla al panell de tarifes. Webs a 39 €/mes × 24 mesos = 936 € per projecte.
6. **Llançament**: connectar el domini, configurar `NEXT_PUBLIC_SITE_URL` i `SITE_LIVE=true`, i fer el mapa de redireccions 301 de la web antiga.
