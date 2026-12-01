# SkyTopDigital 2.0 — Fase 1: anàlisi, conceptes i arquitectura

> Estat: **pendent d'aprovació del concepte creatiu.** No s'ha escrit codi de la web.
> Branca: `feature/skytopdigital-v2`. No s'ha tocat la web actual, el domini ni els DNS.

---

## 1. Anàlisi de la web actual i del logotip

### 1.1 Què s'ha pogut comprovar

| Element | Estat | Motiu |
|---|---|---|
| Web actual `skytopdigital.com` | **No analitzada** | La política de xarxa d'aquest entorn al núvol bloqueja el domini (proxy 403 / DNS no resolt). També està bloquejat `web.archive.org`. |
| Logotip original | **No rebut** | El missatge diu "que adjunto", però no ha arribat cap fitxer adjunt a la sessió. |

No he volgut descriure ni la web ni el logotip de memòria o per suposició: seria inventar.

### 1.2 Què necessito per tancar aquest punt

1. **Logotip en SVG** (ideal) o PNG d'alta resolució, i si existeix, el manual de marca o els codis de color exactes. Es pot pujar al repositori a `brand/` o adjuntar-lo al xat.
2. **Accés a la web actual**: o bé afegir `skytopdigital.com` als hosts permesos de l'entorn, o bé enganxar-ne el text / captures.

### 1.3 Checklist d'auditoria preparada (s'aplicarà quan hi hagi accés)

- Contingut: missatge principal, serveis, CTA, proves socials reals que es poden reaprofitar.
- SEO: títols, meta, `h1`, `hreflang`, sitemap, dades estructurades, URL indexades (per preparar redireccions 301 i no perdre posicionament).
- Rendiment: Core Web Vitals de camp (CrUX) per tenir una línia base mesurable.
- Accessibilitat: contrast, focus, alternatives textuals.
- Logotip: geometria (per extrudir-lo en 3D cal un traç net i tancat), versió reduïda/favicon, comportament sobre fons clar i fosc.

### 1.4 Paleta de treball (provisional fins rebre el logotip)

Basada en la descripció del brief — **s'ajustarà als valors exactes del logotip**:

| Rol | Nom | Valor provisional | Ús |
|---|---|---|---|
| Fons | Blau nit | `#050B1F` | Superfície principal, "cel" |
| Superfície | Blau nit 2 | `#0B1633` | Capes, panells |
| Acció | Blau elèctric | `#2A5BFF` | CTA, enllaços, focus |
| Accent | Cian | `#22D3EE` | Llum, estats actius, detalls 3D |
| Text | Blanc | `#F5F8FF` | Text principal |

Regla: el cian i el blau elèctric són **llum**, no fons. Res de degradats decoratius a pantalla completa; la profunditat la donen la il·luminació 3D, el gra i la tipografia.

---

## 2. Auditoria i preparació de les skills

**Entorn**: Node.js `v22.23.5`, npm `10.9.9`, Claude Code `2.1.333`. Node 22 és compatible amb Next.js actual; a Vercel es recomana fixar `engines.node` a `22.x` o `24.x`.

**Skills preexistents**: cap dins del projecte (repositori buit). A nivell d'usuari ja hi havia `frontend-design` (plugin) i les skills de Vercel; les de projecte tenen prioritat i queden versionades amb el codi.

**Procés**: s'han clonat els 5 repositoris en un directori temporal aïllat, s'han revisat fitxers, mida i scripts executables, i s'ha cercat contingut sospitós (descàrregues, `eval`, claus, instruccions d'injecció). Només s'han copiat les skills demanades a `.claude/skills/`. La procedència i el commit exacte queden a `.claude/skills/PROVENANCE.md`.

| Repositori | Skills instal·lades | Revisió |
|---|---|---|
| anthropics/skills | `frontend-design`, `webapp-testing` | `webapp-testing` inclou 4 scripts Python (gestor de servidor local + exemples Playwright). Només llancen processos locals que indiquem nosaltres. OK. |
| greensock/gsap-skills | `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-react`, `gsap-frameworks`, `gsap-performance` | Només Markdown. Confirma que tots els plugins (SplitText, MorphSVG…) són gratuïts via `npm i gsap`. OK. |
| vercel-labs/agent-skills | `vercel-react-best-practices`, `web-design-guidelines` | Al repo la primera es diu `react-best-practices`; s'ha instal·lat amb el nom demanat. `web-design-guidelines` suggereix descarregar un fitxer remot; ja n'inclou una còpia local, no cal executar-ho. OK. |
| cesartevisual/threejs-skills | `threejs-r3f`, `threejs-shaders`, `threejs-performance` | Només Markdown, repo amb llicència. OK. |
| coreyhaines31/marketingskills | `copywriting`, `cro`, `pricing`, `seo-audit`, `ai-seo`, `content-strategy`, `site-architecture`, `schema` | Només Markdown/JSON d'avaluació. Algunes referències mencionen eines `npx` externes (p. ex. `is-agentic`); no s'executaran sense permís. OK. |

**Detecció**: les 23 skills tenen `SKILL.md` amb `name` coincident amb la carpeta i `description` vàlida. Claude Code les carrega a l'inici de sessió; apareixeran a la següent sessió que s'obri sobre aquest repositori.

---

## 3. Referències internacionals de disseny

Referències a estudiar pel **què fan bé**, no per copiar-ne l'estètica:

| Referència | Què n'agafem |
|---|---|
| Pàgines de producte d'Apple | Ritme narratiu amb scroll, una sola idea per pantalla, tipografia gegant, silenci visual. |
| Lusion, Active Theory, Immersive Garden | 3D en temps real amb propòsit narratiu, il·luminació cinematogràfica, transicions sense talls. |
| Locomotive, Obys, Dogstudio | Tipografia editorial en moviment, scroll coreografiat, microinteraccions amb criteri. |
| Linear, Vercel, Stripe | Precisió de sistema: graella, detall tècnic, foscos elegants, rendiment impecable. |
| Basement Studio | Personalitat i humor tècnic sense perdre ofici. |

**Patrons a evitar** (estètica "plantilla IA"): orbes de degradat lila, quadrícules de targetes iguals amb icona + títol + text, glassmorphism a tot arreu, comptadors d'estadístiques inventades, "Trusted by" amb logos falsos, animacions de fade-up a cada element.

---

## 4. Tres conceptes creatius

### Concepte A — «ALTITUD»
*El nom de la marca convertit en viatge: pujar per sobre dels núvols.*

- **Idea**: la web és un ascens vertical. L'scroll mou la càmera cap amunt, travessant capes d'atmosfera. Cada capa és un servei, ordenat per prioritat: Webs (la més alta i lluminosa), CRM i software, Automatitzacions, Agents IA.
- **Portada 3D**: el símbol del logotip extrudit en un material de vidre fosc amb vores de llum cian, suspès en un cel nocturn volumètric. Reacciona al cursor (paral·laxi suau) i, en fer scroll, es descompon en les peces que formen la navegació de serveis.
- **Tipografia**: grotesca de gran format (p. ex. *Neue Montreal*, *PP Neue Machina* o alternativa lliure *Inter Display* / *Geist*), titulars de 12–18 vw a escriptori.
- **Moviment**: GSAP ScrollTrigger per a la coreografia; R3F per a l'escena; transicions entre pàgines on la càmera "canvia d'altitud".
- **Mòbil**: escena 3D simplificada (menys partícules, sense post-processat pesat), o un vídeo/imatge pre-renderitzada si el dispositiu és modest.
- **Força**: memorable, molt lligat al nom, efecte "wow" màxim.
- **Risc**: és el més costós de produir i d'optimitzar per assolir Lighthouse > 90.

### Concepte B — «BLUEPRINT»
*Precisió d'enginyeria. Mostrar que construïm sistemes, no decorats.*

- **Idea**: estètica de plànol tècnic viu. Una graella fina de línies blaves sobre blau nit. Tot es "construeix" davant l'usuari: línies que es dibuixen, mòduls que encaixen, valors que es calculen.
- **Portada**: el logotip apareix primer com a **wireframe** (arestes en blau elèctric), es "compila" en un sòlid net i rota lentament. Text gran a sota amb anotacions tècniques tipus cota.
- **Tipografia**: grotesca neutra + monoespai per a etiquetes i números (p. ex. *Geist* + *Geist Mono*, lliures).
- **Moviment**: dibuix de traços SVG (DrawSVG), SplitText per als titulars, 3D molt contingut (només portada i configurador).
- **Força**: el més ràpid, accessible i fàcil de mantenir. Transmet rigor per a CRM i software a mida. Lighthouse > 90 assolible amb seguretat.
- **Risc**: menys espectacular; cal molta cura perquè no sembli una web "corporativa tech" més.

### Concepte C — «SENYAL»
*La web com a sistema viu: no expliquem què fem, ho demostrem.*

- **Idea**: la web es comporta com un producte. El logotip és un camp de partícules (milers de punts de llum cian) que es reorganitza segons el que fa l'usuari: forma el símbol, es dispersa, dibuixa fluxos de dades.
- **Portada**: camp de partícules amb shader propi que forma el símbol; el cursor el "pertorba" com un camp magnètic. A sota, el configurador comença directament amb una pregunta: *"Què vols construir?"*.
- **Demostracions reals**: mini-demo d'un agent IA (amb límits i sense exposar claus), un flux d'automatització animat que l'usuari pot "executar", i webs del portafolis en viu.
- **Força**: el que més converteix; posa el configurador i les demos al centre.
- **Risc**: més complexitat de backend (demo d'agent IA = cost per ús i necessitat de protecció anti-abús); el to pot desplaçar la prioritat núm. 1 (webs premium).

### Recomanació

**A «ALTITUD» com a direcció creativa, amb la disciplina de B.** Concretament:
- La metàfora d'ascens i el logotip 3D de vidre i llum de A a la portada i les transicions.
- La graella, la tipografia mono i el to tècnic de B a les pàgines interiors (serveis, preus, configurador), on cal claredat i rendiment.
- De C, només el configurador com a protagonista i, en una fase posterior, la demo d'agent IA.

Això dona l'impacte de portada que demana el brief sense convertir cada pàgina en una escena 3D pesada.

---

## 5. Arquitectura, navegació i recursos visuals

### 5.1 Mapa del lloc amb rutes localitzades

Prefix d'idioma a totes les rutes (`/ca`, `/es`), `x-default` cap a `/ca`, i slugs traduïts:

| Pàgina | Català | Castellà |
|---|---|---|
| Home | `/ca` | `/es` |
| Serveis | `/ca/serveis` | `/es/servicios` |
| — Webs premium | `/ca/serveis/webs-premium` | `/es/servicios/webs-premium` |
| — CRM i software a mida | `/ca/serveis/crm-software-a-mida` | `/es/servicios/crm-software-a-medida` |
| — Automatitzacions | `/ca/serveis/automatitzacions` | `/es/servicios/automatizaciones` |
| — Agents IA | `/ca/serveis/agents-ia` | `/es/servicios/agentes-ia` |
| Portafolis | `/ca/projectes` + `/ca/projectes/[slug]` | `/es/proyectos` + `/es/proyectos/[slug]` |
| Plans i preus | `/ca/plans` | `/es/planes` |
| Configurador | `/ca/configurador` | `/es/configurador` |
| Blog | `/ca/blog` + `/ca/blog/[slug]` | `/es/blog` + `/es/blog/[slug]` |
| Sobre nosaltres | `/ca/nosaltres` | `/es/nosotros` |
| Contacte | `/ca/contacte` | `/es/contacto` |
| Legals | `/ca/avis-legal`, `/ca/privadesa`, `/ca/cookies`, `/ca/condicions-subscripcio` | `/es/aviso-legal`, `/es/privacidad`, `/es/cookies`, `/es/condiciones-suscripcion` |
| Futur: àrea de clients | `/ca/area-client` (no indexada) | `/es/area-cliente` |

**Navegació**: capçalera mínima (logo · Serveis · Projectes · Plans · Nosaltres · selector CA/ES · CTA "Configura el teu projecte"). Menú a pantalla completa en mòbil amb transició. Peu amb mapa complet, legals i contacte.

**SEO per idioma**: metadades, Open Graph, `hreflang` recíproc, sitemap amb alternates, JSON-LD (`Organization`, `ProfessionalService`, `Service`, `Offer`, `BreadcrumbList`, `Article`, `FAQPage`). Per a cercadors amb IA: contingut clau en HTML sense dependre de JS, `llms.txt`, respostes directes a preguntes freqüents, `robots.txt` que diferenciï rastrejadors de cerca i d'entrenament.

### 5.2 Model de subscripció i configurador

Tarifes provisionals (IVA a definir si s'inclou o no):

| Producte | Quota |
|---|---|
| Web Essential | 39 €/mes |
| Web Premium | 79 €/mes |
| Web Signature | 149 €/mes |
| Business 360 | des de 249 €/mes |
| CRM | des de 99 €/mes |
| Software a mida | des de 149 €/mes |
| Automatitzacions | des de 29 €/mes |
| Agents IA web | des de 39 €/mes |
| Agents IA WhatsApp | des de 59 €/mes |

**Flux del configurador** (5 passos, desat automàtic, accessible amb teclat):
1. *Què vols aconseguir?* (objectius: vendre online, captar clients, organitzar l'empresa, estalviar temps…)
2. *Selecció de serveis* (targetes combinables; es recomanen automàticament segons el pas 1).
3. *Abast per servei* (nivell del pla web, nombre d'usuaris del CRM, nombre d'automatitzacions, canals de l'agent IA).
4. *Pressupost mensual i terminis*.
5. *Resultat*: recomanació personalitzada, **quota mensual calculada en temps real**, explicació del perquè, i enviament de la sol·licitud.

**Motor de recomanació**: regles deterministes i transparents (no IA a la v1) definides en un fitxer de catàleg tipat i compartit entre frontend i backend. El backend **recalcula sempre** el preu: el client mai no decideix l'import. Si combinat ≥ Business 360, es proposa Business 360 si surt més a compte. Més endavant es pot afegir un resum redactat per IA al servidor.

### 5.3 Backend i preparació per al futur

```
Next.js (App Router) a Vercel
├─ Server Action / Route Handler  POST /api/leads
│   ├─ validació amb Zod (esquema compartit)
│   ├─ protecció anti-bot (Vercel BotID) + rate limit + honeypot
│   ├─ recàlcul del preu al servidor amb el catàleg
│   ├─ desa a Postgres (taula leads + quote_items)
│   ├─ notificació per correu (Resend o similar)
│   └─ escriu un esdeveniment a una "outbox" → futur CRM / webhooks
└─ Base de dades Postgres (Neon via Vercel Marketplace o Supabase) amb Drizzle ORM
```

Esquema preparat des del principi (taules futures buides però previstes):
`leads`, `quote_items`, `products`/`prices` (catàleg amb `stripe_price_id` opcional), `customers`, `subscriptions`, `invoices`, `projects`, `project_milestones`, `events_outbox`.

- **Stripe**: Checkout + Customer Portal + webhooks (`customer.subscription.*`, `invoice.*`) que actualitzen `subscriptions` i `invoices`.
- **Àrea privada**: autenticació (Clerk o Better Auth) amb rols client/equip; mostra plans, factures i estat del projecte.
- **CRM propi**: inicialment, panell intern sobre les mateixes taules; l'outbox permet sincronitzar amb HubSpot/altres si cal.
- **Seguretat**: claus només a variables d'entorn de Vercel (mai al client ni al repositori), CSP, capçaleres de seguretat, RGPD (consentiment explícit al formulari, política de retenció, dades a la UE).

### 5.4 Recursos visuals necessaris

- Logotip en SVG net (per extrudir a 3D i per a favicon/OG).
- Model 3D del símbol (es pot generar des del SVG amb Three.js, sense Blender, i comprimir amb Draco/Meshopt; objectiu < 200 KB).
- Textura d'entorn HDR petita (< 300 KB) per als reflexos del vidre.
- Captures/vídeos **reals** de projectes per al portafolis (si no n'hi ha prou, es llancen amb 2–3 casos interns o conceptuals etiquetats com a tals, mai com a clients).
- Fotografia de l'equip (opcional) per a "Nosaltres".
- Imatges OG per pàgina i idioma (generades automàticament amb `next/og`).

---

## 6. Tecnologia, costos i riscos

### 6.1 Stack

| Capa | Eina |
|---|---|
| Framework | Next.js (App Router) + React + TypeScript |
| Idiomes | `next-intl` (rutes localitzades, missatges tipats) |
| Estils | Tailwind CSS + tokens de disseny propis |
| Animació | GSAP (ScrollTrigger, SplitText, DrawSVG), Lenis per a scroll suau (desactivat amb `prefers-reduced-motion`) |
| 3D | Three.js + React Three Fiber + drei, càrrega diferida, només on aporta |
| Contingut | MDX al repositori per a blog i casos (v1); CMS headless opcional més endavant |
| Formularis | React Hook Form + Zod |
| Dades | Postgres + Drizzle ORM |
| Correu | Resend (o proveïdor equivalent) |
| Proves | Vitest (lògica de preus), Playwright (E2E i captures a 375/768/1280/1920 px), axe-core (accessibilitat), Lighthouse CI |
| Desplegament | GitHub → Vercel (previews per branca; producció només amb aprovació) |

### 6.2 Costos orientatius (a verificar en el moment de contractar)

| Concepte | Cost aproximat |
|---|---|
| Vercel Pro (necessari per a ús comercial) | ~20 $/membre/mes |
| Postgres (Neon/Supabase) | Gratuït en pla inicial; ~19–25 $/mes en escalar |
| Correu transaccional | Gratuït fins a uns quants milers/mes |
| Tipografies | 0 € amb fonts lliures (Geist, Inter); 300–1.500 € si es llicencia una tipografia de pagament |
| GSAP | Gratuït (també ús comercial) |
| Stripe | Sense quota; comissió per transacció (targetes UE ~1,5 % + 0,25 €) |
| Agents IA (futur) | Per ús de tokens; cal límit de pressupost per client |
| Domini | Ja disponible (no es toca) |

### 6.3 Riscos i mitigacions

| Risc | Mitigació |
|---|---|
| 3D pesat → Lighthouse < 90 en mòbil | Escena carregada després del contingut (no bloqueja LCP), versió simplificada en mòbil, pressupost de rendiment a CI. |
| Accessibilitat amb molta animació | `prefers-reduced-motion` desactiva scroll suau i 3D animat; contingut sempre en HTML; proves axe automàtiques. |
| Portafolis sense casos reals suficients | No inventar: casos etiquetats com a conceptes o projectes interns fins tenir permís de clients. |
| Preus molt baixos per a webs a mida | Definir abans de publicar: permanència mínima, quota d'alta (si n'hi ha), què inclou cada pla (hores, revisions, allotjament), i condicions de baixa. Ho reflectirem a les condicions de subscripció. |
| Migració SEO des de la web actual | Inventari d'URL indexades i mapa de redireccions 301 abans del canvi de domini. |
| Legal (RGPD, LSSI, consum) | Textos legals revisats per un professional; aquí es prepara l'estructura, no l'assessorament jurídic. |
| Abús del configurador / spam | BotID, rate limit, honeypot, validació al servidor. |

---

## 7. Decisions que necessito per passar a la fase 2

1. **Aprovar un concepte** (A, B, C o la combinació recomanada A + B).
2. **Logotip** en SVG i, si es pot, accés a la web actual.
3. **Idioma per defecte** i `x-default` (proposo català).
4. **Preus amb o sense IVA** a la web, i condicions de permanència.
5. **Base de dades**: Neon via Vercel Marketplace o Supabase (veig que tens Supabase connectat).
6. Si hi ha **projectes reals** que podem mostrar al portafolis.
