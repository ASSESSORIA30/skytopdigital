# SkyTopDigital 2.0 — regles del projecte

- No inventar clients, testimonis, resultats ni estadístiques.
- No modificar la web actual, el domini ni els DNS sense autorització explícita.
- No publicar a producció fins que el resultat s'aprovi. Treballar a `feature/skytopdigital-v2`.
- Cap clau d'API ni credencial al codi o al client; només variables d'entorn al servidor.
- Català i castellà amb paritat completa de contingut i SEO.
- Respectar `prefers-reduced-motion` i WCAG 2.2 AA. Objectiu Lighthouse > 90.
- El preu del configurador es recalcula sempre al servidor.

## Disseny i UI — eina de referència: UI UX Pro Max

Skill `ui-ux-pro-max` (i les seves companyes `design`, `design-system`, `ui-styling`, `brand`, `banner-design`, `slides`) a `.claude/skills/`, instal·lada amb la CLI oficial. Detall: [`docs/ui-ux-pro-max.md`](docs/ui-ux-pro-max.md).

Fes-la servir **sempre** abans de dissenyar, revisar o refer UI: web pública, CRM/admin, dashboards, àrea de clients i vistes mòbils.

1. **La marca mana.** Els tokens «ALTITUD» de `src/styles/globals.css` (blaus nit, elèctric/cian només com a llum, Archivo variable) i `brand/` tenen prioritat. Les paletes, fonts i estils que proposi el generador (`--design-system`) són referència, mai un substitut de la identitat.
2. **Flux:** `ui-ux-pro-max` (regles UX, accessibilitat, checklist, `--stack nextjs|react|threejs`, `--domain gsap|ux|chart`) → `frontend-design` (direcció estètica pròpia) → skills `gsap-*` i `threejs-*` (sota demanda, índex `web-motion`) per implementar el moviment i el 3D → `web-design-guidelines` i `webapp-testing` per revisar.
   ```bash
   python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<consulta>" --stack nextjs
   python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<consulta>" --domain gsap
   python3 .claude/skills/ui-ux-pro-max/scripts/search.py "crm dashboard saas" --design-system --variance 6 --motion 4 --density 8 -p "SkyTop CRM"
   ```
3. **Premium i original, mai genèric.** Prohibit l'aspecte «fet per IA»: gradients lila/rosa per defecte, targetes idèntiques en graella de tres, emojis com a icones, glassmorphism sense motiu, textos de farciment, hero amb «Unlock the power of…». Cada secció ha de tenir una idea visual pròpia (tipografia d'amplada variable com a moviment, composició asimètrica, profunditat 3D amb sentit).
4. **Moviment immersiu amb disciplina:** GSAP (`@gsap/react`, ScrollTrigger) i R3F amb `prefers-reduced-motion` (estat final llegible), sense animar `width/height`, pausa fora de pantalla, `dpr` limitat i fallback estàtic al mòbil.
5. **Responsiu i accessible:** proves a 375, 768, 1024 i 1440 px; contrast ≥ 4.5:1, focus visible, objectius tàctils ≥ 44 px. CRM i dashboards: densitat alta però llegible, taules i gràfics segons `--domain chart`.
6. **Auditar no és modificar:** una auditoria visual només proposa canvis (document a `docs/`); el disseny no es toca sense aprovació.

## Vendes — Marketing Skills i `sales-copilot`

Skills de [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) a `.claude/skills/`, subagent `.claude/agents/sales-copilot.md`, playbook a `src/lib/sales/playbook/` i context per marca a `.agents/brands/<marca>/product-marketing.md`. Detall: [`docs/marketing-skills.md`](docs/marketing-skills.md).

- Els missatges comercials són esborranys per a revisió humana: mai activar enviaments ni tocar `automation_settings` sense autorització explícita.
- Correu i WhatsApp comercials només amb consentiment (o client actual i servei similar) i sempre amb baixa; la baixa mana sobre tot.
- Primer contacte només a partir de senyals observats amb font; cap xifra, client ni preu inventat (els imports surten de `computeQuote`).
- Escriure en l’idioma del client (català o castellà) i passar `lintMessage` abans de lliurar un esborrany.

## SEO — Claude SEO (plugin de projecte)

Plugin [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo) fixat a `v3.0.0` a `.claude/settings.json`; skills amb espai de noms `claude-seo:*`, sense substituir `seo-audit`, `ai-seo`, `schema`, `ui-ux-pro-max` ni cap altra. Detall i duplicitats: [`docs/claude-seo.md`](docs/claude-seo.md). Última auditoria: [`docs/seo-auditoria-2026-12.md`](docs/seo-auditoria-2026-12.md).

- Auditar és només lectura: les propostes van a `docs/`; el disseny, el domini i els DNS no es toquen sense aprovació.
- Cap volum de cerca, ressenya, client ni posició inventats; sense GSC/Bing, es diu que no hi ha dades.
- Les fonts de pagament (DataForSEO, etc.) i les claus d'API queden apagades; només variables d'entorn de servidor.
- Audit local: `SITE_LIVE=true npm run build` (robots és estàtic) i `CLAUDE_SEO_LOCAL_TARGETS=localhost:<port>`.

## Agents especialitzats — wshobson/agents (12)

Agents `wsh-*` a `.claude/agents/` (arquitectura, IA i automatització, depuració, proves, ciberseguretat, Supabase/BD, CI/CD), generats amb `scripts/sync-wshobson-agents.mjs` des de [wshobson/agents](https://github.com/wshobson/agents) (MIT, commit a `agents-lock.json`). Detall, selecció i descartats: [`docs/agents-especialitzats.md`](docs/agents-especialitzats.md).

- Assessoren per defecte: mai desplegar, fusionar, fer push a `main`, executar SQL contra una base remota, contractar serveis ni tocar secrets.
- No dupliquen Superpowers (mètode) ni Context7 (documentació) ni `sales-copilot`, `claude-seo:*` o `ui-ux-pro-max`. No editar els `wsh-*` a mà: es regeneren amb l'script.
