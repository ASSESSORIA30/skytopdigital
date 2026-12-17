# Auditoria visual de SkyTopDigital 2.0 — desembre 2026

**Abast:** web pública (inici, serveis, projectes, plans, configurador, contacte, nosaltres), àrea de client i CRM (`/admin`), en mode demostració. Branca `feature/skytopdigital-v2`, commit `01bf67b`.
**Mètode:** build de producció (`next build` + `next start`), captures amb Playwright a 1440×900 (escriptori) i 390×844 (mòbil), mesures al DOM (contrast, objectius tàctils, desbordament horitzontal, errors de consola) i contrast amb les regles de la skill `ui-ux-pro-max` (`--domain landing|ux|chart|gsap`, `--stack nextjs|threejs`).
**Aquesta auditoria no modifica el disseny.** Totes les propostes queden pendents d'aprovació.

## Resum

La base és sòlida i té personalitat. Té un sistema de tokens propi («ALTITUD»), l'Archivo variable té paper protagonista i el fons blau nit és coherent. A més, no hi ha cap desbordament horitzontal ni cap error de consola a les 18 combinacions provades, i el text revisat compleix el contrast AA. Els punts febles són sobretot de **contingut visual i jerarquia**, més que no pas de tècnica. On més es nota l'aspecte genèric és a la secció de projectes.

| Prioritat | Àrea | Problema | Proposta |
|---|---|---|---|
| Alta | Projectes (inici i `/projectes`) | Sis targetes amb només tres il·lustracions abstractes que es repeteixen (ones, barres, el·lipses). Totes diuen «Cas en preparació». Sembla un *placeholder* i resta credibilitat. | Una direcció d'art per projecte: captures reals o vídeos curts (en bucle i silenciats) de les demos que ja existeixen a `src/components/work/demos.tsx`, amb el color de cada marca. Si un cas no està llest, millor mostrar-ne menys però amb material real (sense inventar resultats, d'acord amb `CLAUDE.md`). |
| Alta | Hero (escriptori) | El «t.» de «Més amunt.» trepitja el símbol. Si és volgut, cal que la superposició es llegeixi com a intencionada. | Dues opcions: a) desplaçar el símbol perquè el titular acabi tocant-lo; b) fer el solapament explícit amb el text per sobre i una màscara o ombra que el separi. Cal validar-ho també amb l'escena 3D activa (vegeu les limitacions). |
| Alta | Hero (mòbil) | El símbol queda darrere de «amunt.» i redueix la llegibilitat del titular. | Al mòbil, posar el símbol sota el titular o reduir-ne l'opacitat i la mida. Ja es fa servir la versió estàtica, cosa que és correcta per al rendiment. |
| Mitjana | Plans (mòbil) | La pàgina fa uns 10.000 px. Les tres targetes s'apilen amb les llistes completes i costa comparar-les. | Selector enganxós de pla (Essential / Premium / Signature) amb pestanyes, o llistes plegables a partir del 5è element amb «Veure-ho tot». Afegir una taula comparativa compacta al final. |
| Mitjana | Serveis (inici) | Les paraules gegants («Webs», «CRM»…) surten de la quadrícula (x≈30 px enfront de 56 px) i a la columna esquerra hi queda molt espai buit sota el subtítol. | Si la sortida és volguda, fer-la més evident (que arribi a la vora o a mitja lletra). Fer la columna esquerra *sticky* mentre es llegeix la dreta, o afegir-hi un petit visual o demo per servei. |
| Mitjana | CRM / dashboard | La jerarquia és invertida: els enllaços «Obre el pipeline» (~17 px, subratllats) pesen més que els títols de les targetes (~14 px). Els KPI no tenen tendència. | Enllaços secundaris en mida petita i amb icona, i títols de targeta més forts. Afegir minigràfiques o una variació respecte del mes anterior als KPI. Per al pipeline, la skill recomana embut o Sankey amb noms i valors visibles i sense dependre només del color (el vermell de «Perdut» ha d'anar acompanyat de text o icona). |
| Mitjana | Ritme general | Moltes seccions comparteixen el mateix patró: titular gran a l'esquerra i text a la dreta. | Alternar composicions: una secció a pantalla completa amb moviment (per exemple, la «quota mensual» com una pujada animada amb ScrollTrigger), una de demo interactiva i una d'editorial. |
| Baixa | Objectius tàctils | El commutador «ES» fa 35×28 px i els botons secundaris, 42 px d'alçada. Compleixen WCAG 2.2 AA (≥ 24 px), però queden per sota dels 44 px recomanats per a pantalles tàctils. | Ampliar l'àrea clicable a 44 px amb farciment, sense canviar-ne l'aspecte. |
| Baixa | «Desplaça't per pujar» | Indicador petit i de baix contrast relatiu, lluny del contingut. | Integrar-lo a l'animació del símbol o amagar-lo després del primer desplaçament. |

## Què ja funciona bé (cal conservar-ho)

- Tokens de color i tipografia documentats a `src/styles/globals.css`, amb el color d'acció ajustat a 4,8:1.
- Titular amb lletres animades i text accessible duplicat a `sr-only`.
- Escena 3D carregada de forma diferida i només quan hi ha WebGL real, sense estalvi de dades i a partir de 768 px, amb símbol estàtic com a alternativa.
- `gsap.matchMedia('(prefers-reduced-motion: no-preference)')` per a les animacions del hero.
- Cap desbordament horitzontal i cap error de consola en cap pàgina ni mida.

## Limitacions de l'auditoria

- **No s'ha vist l'escena 3D.** El navegador de proves fa servir renderitzat per programari, i el codi ho detecta i mostra el símbol estàtic. L'escena s'ha de revisar en un dispositiu amb GPU (escriptori i iPhone).
- Mode demostració: sense dades reals de Supabase ni continguts definitius.
- No s'han mesurat Core Web Vitals ni Lighthouse en aquesta auditoria.

## Pròxims passos proposats

1. Aprovar o descartar cada proposta de la taula.
2. Per a les aprovades, prototipar-les en una branca nova seguint el flux de `CLAUDE.md` → «Disseny i UI» (`ui-ux-pro-max` → `frontend-design` → `gsap-*` / `threejs-*`).
3. Repetir les captures i les proves E2E i d'accessibilitat (`npm run test:e2e`) abans de fusionar.
