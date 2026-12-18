# Claude SEO al projecte

Configuració reutilitzable per a **SkyTopDigital, ModularDom, Assessoria 3.0** i futures webs de clients.
Font: [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo) (MIT), etiqueta **`v3.0.0`**.

> No contracta cap servei de pagament, no envia res i no toca el disseny. Les fonts de dades de pagament
> (DataForSEO i similars) són opcionals i queden **apagades**: sense claus, no s'hi pot gastar res.

## 1. Com està instal·lat

Com a **plugin a nivell de projecte**, declarat a [`.claude/settings.json`](../.claude/settings.json) (versionat):

```json
{
  "extraKnownMarketplaces": {
    "agricidaniel-claude-seo": {
      "source": { "source": "github", "repo": "AgriciDaniel/claude-seo", "ref": "v3.0.0" }
    }
  },
  "enabledPlugins": { "claude-seo@agricidaniel-claude-seo": true }
}
```

Per què plugin i no còpia dins `.claude/skills/`:

| Opció | Resultat |
|---|---|
| Còpia a `.claude/skills/` (`install.sh` fa servir `~/.claude`) | Xoca amb `seo-audit` de Marketing Skills (mateix nom) i duplica 30 skills i 20 agents al repo |
| **Plugin de projecte (triat)** | Les skills van amb espai de noms (`/claude-seo:seo-audit`…), **sense col·lisions**; versió fixada; res de 4 MB vendoritzat; les sessions noves el carreguen soles |

Les skills existents **no s'han tocat**: `ui-ux-pro-max`, `design`, `design-system`, `ui-styling`, `brand`,
`banner-design`, `slides`, `frontend-design`, `gsap-*`, `threejs-*`, `web-design-guidelines`, `webapp-testing`,
les Marketing Skills (`seo-audit`, `ai-seo`, `schema`, `site-architecture`, `content-strategy`, `copywriting`, `cro`…)
i `sales-copilot`. Una prova (`src/lib/claude-seo-config.test.ts`) ho vigila.

### Duplicitats i quina fer servir

| Necessitat | Skill local (Marketing Skills) | Claude SEO (plugin) | Criteri |
|---|---|---|---|
| Auditoria tècnica d'un lloc | `seo-audit` (guia de criteri) | `/claude-seo:seo-audit` (rastrejador, puntuació, informe) | **Claude SEO** per executar; `seo-audit` per interpretar |
| Schema.org | `schema` | `seo-schema` | Claude SEO genera/valida; `schema` decideix quin tipus |
| Cerca amb IA (GEO/AEO) | `ai-seo` | `seo-geo`, `seo-agentic` | Claude SEO mesura; `ai-seo` dona la tàctica |
| Estratègia de contingut | `content-strategy` | `seo-cluster`, `seo-content-brief`, `seo-plan` | `seo-cluster` per als clústers; `content-strategy` per al calendari |
| Estructura web | `site-architecture` | `seo-sitemap`, `seo-hreflang` | Complementàries |
| Còpia i conversió | `copywriting`, `cro`, `copy-editing` | — | Només les locals |
| Disseny i UI | `ui-ux-pro-max`, `frontend-design` | — | Només les locals; **Claude SEO mai redissenya** |

## 2. Requisits i primera execució

- Python 3.11–3.14 (al núvol hi ha 3.13). Node ja hi és.
- Cada contenidor nou necessita una vegada: `"$CLAUDE_PLUGIN_ROOT/scripts/claude-seo" setup`
  (crea un entorn gestionat a `~/.local/share/claude-seo`, ~20 s, només paquets de PyPI).
- `"$CLAUDE_PLUGIN_ROOT/scripts/claude-seo" doctor --json` → `"ready": true` vol dir que el nucli funciona.
- **Chromium**: `setup` intenta baixar-lo de `cdn.playwright.dev`, que l'entorn cloud actual **bloqueja**.
  El nucli (fetch, rastreig, comprovacions de pàgina, schema, sitemap, agentic) funciona sense navegador;
  només falten les funcions de renderitzat JS. El Chromium del contenidor és a `/opt/pw-browsers/chromium`.
- Auditar un servidor local: `CLAUDE_SEO_LOCAL_TARGETS=localhost:3100` (llista blanca opt-in; per defecte es bloqueja loopback).
- Reproduir el rastreig: `SITE_LIVE=true npm run build && SITE_LIVE=true npx next start -p 3100`, després
  `claude-seo run crawl_site.py http://localhost:3100/ --max-pages 200 --json`.
  **Cal construir amb `SITE_LIVE=true`**: `robots.txt` és estàtic i s'avalua en temps de build.

## 3. Verificar en una sessió nova al núvol

1. Obrir sessió nova sobre la branca. Claude Code demana confiar en el plugin del projecte (és l'única acció manual).
2. `claude plugin list` ha de mostrar `claude-seo@agricidaniel-claude-seo  Version: 3.0.0  Scope: project  √ enabled`.
3. Les skills apareixen com `claude-seo:seo`, `claude-seo:seo-audit`, `claude-seo:seo-local`, `claude-seo:seo-geo`…
4. Executar `doctor` (§2). Si `ready` és `false`, executar `setup`.

Verificat en aquesta sessió: instal·lació neta en un directori buit amb només aquest `settings.json` → plugin
`3.0.0`, abast `project`, activat; la `ref` queda fixada.

## 4. Seguretat i límits

- El plugin registra *hooks* `PreToolUse` (`hooks/pretool-guard.py`) que **només restringeixen**: bloquegen
  lectura/escriptura dels magatzems de credencials de Claude SEO, limiten consultes de PostHog a lectura i
  demanen confirmació abans de gastar a DataForSEO. Requereixen `node` i Python 3.11+.
- Les fonts de dades opcionals (Google Search Console/GA4, Bing Webmaster, DataForSEO, Firecrawl, PostHog…) **no estan
  configurades**. Activar-les és una decisió a part; les claus mai van al repo (només variables d'entorn de servidor).
- Actualitzar de versió: canviar `ref` a `settings.json`, llegir el *changelog* i repetir §3. No seguir `main`.
- Per desinstal·lar: eliminar les dues claus de `.claude/settings.json`.

## 5. Com reutilitzar-ho en una altra web (ModularDom, Assessoria 3.0, clients)

1. Copiar `.claude/settings.json` (o fusionar les dues claus si ja en té).
2. Afegir la secció SEO a `CLAUDE.md` (vegeu aquest repo).
3. Crear `.agents/brands/<marca>/product-marketing.md` amb `product-marketing` (ICP, idioma, ubicació, NAP **reals**).
4. Primera passada, en aquest ordre:
   1. `/claude-seo:seo-audit <url>` (o rastreig local) → informe a `docs/`.
   2. `/claude-seo:seo-local` si hi ha negoci físic o àrea de servei.
   3. `/claude-seo:seo-geo` + `agentic_check.py` per a visibilitat en IA.
   4. `/claude-seo:seo-cluster` → mapa de continguts.
5. Classificar cada millora amb la mateixa escala (vegeu `docs/seo-auditoria-2026-12.md` §1) i obrir PR; **cap canvi de disseny sense aprovació**.
6. Plantilla de comprovacions que no depenen de cap eina: un sol `<h1>`, `canonical` i `hreflang` reciprocs,
   `robots.txt` i `sitemap.xml` coherents amb el domini final, JSON-LD amb dades reals, cap enllaç intern 404.

Regles heretades de `CLAUDE.md`: res d'inventat (clients, ressenyes, xifres, volums de cerca), català i castellà amb paritat,
i auditar no és modificar.
