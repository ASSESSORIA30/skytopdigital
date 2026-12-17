# UI UX Pro Max a Claude Code (instal·lació reutilitzable)

Skill de referència per dissenyar i revisar webs, CRM, dashboards i apps mòbils. Origen oficial: [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (MIT). Versió instal·lada: **2.15.0**. Gratuïta: no necessita cap clau ni servei extern.

## Què s'instal·la

`.claude/skills/` (nivell de projecte, versionat al repo):

| Skill | Funció |
|---|---|
| `ui-ux-pro-max` | Motor de cerca local (Python, només biblioteca estàndard) amb estils, paletes, tipografies, regles UX, gràfics, presets GSAP i guies per pila (`nextjs`, `react`, `threejs`, `react-native`, `swiftui`, `flutter`…) |
| `design`, `design-system`, `ui-styling` | Tokens, sistemes de disseny i estil de components (Tailwind/shadcn) |
| `brand`, `banner-design`, `slides` | Identitat, bàners i presentacions |

Requisit: `python3` (≥ 3.10). No cal `pip install`.

## Instal·lar-la en un altre projecte

Mètode oficial recomanat (copia els fitxers al repo; és el que s'ha fet aquí):

```bash
cd /ruta/al/projecte
npx -y ui-ux-pro-max-cli@2.15.0 init --ai claude   # escriu .claude/skills/<7 skills>
printf '__pycache__/\n*.pyc\n' >> .gitignore
git add .claude/skills .gitignore && git commit -m "Afegir UI UX Pro Max"
```

- No sobreescriu skills existents (només usa `--force` si es vol reinstal·lar).
- Actualitzar: canviar la versió i tornar a executar amb `--force`; revisar el diff.
- Alternativa oficial com a plugin (no versiona els fitxers; es baixa de GitHub en cada sessió nova):
  `/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill` i `/plugin install ui-ux-pro-max@ui-ux-pro-max-skill`.

Per què la CLI i no el plugin: amb els fitxers dins del repo, qualsevol sessió nova de Claude Code (local o al núvol) la té disponible en clonar, sense dependre de xarxa ni de la configuració de l'usuari.

## Ús

```bash
S=.claude/skills/ui-ux-pro-max/scripts/search.py
python3 $S "agència digital premium 3D" --design-system -p "Projecte" --variance 8 --motion 8 --density 4
python3 $S "scroll 3d canvas performance" --stack threejs
python3 $S "app router image streaming" --stack nextjs
python3 $S "scrolltrigger reveal" --domain gsap
python3 $S "funnel pipeline" --domain chart
```

Dominis: `style, color, chart, landing, product, ux, typography, icons, gsap, react, web, google-fonts`.

**Important:** el generador `--design-system` proposa paletes i fonts genèriques per sector (p. ex. negre i or amb Cormorant). En un projecte amb marca pròpia, fes-lo servir per a regles, checklists i patrons; la identitat la marquen els tokens del projecte. Les normes concretes de SkyTopDigital són a `CLAUDE.md` → «Disseny i UI».

## Integració amb les altres skills

`ui-ux-pro-max` (regles i verificació) → `frontend-design` (direcció estètica) → `gsap-*` / `threejs-*` (implementació del moviment i 3D) → `web-design-guidelines` + `webapp-testing` (revisió). Totes conviuen a `.claude/skills/` sense conflictes de nom.

## Verificació feta (17-12-2026)

- Instal·lació: 7 directoris nous, cap fitxer existent modificat; 31 skills al projecte.
- Proves pròpies de la skill (`python3 -m unittest discover -s scripts/tests`): 130/132; les 2 restants només funcionen dins del repo original (busquen el directori `src/` d'aquell repo).
- Sessió nova de Claude Code: la skill apareix i es pot invocar (vegeu la PR).
- Persistència al núvol: els fitxers són al repo, de manera que una sessió nova els rep en clonar. La memòria al `$HOME` del contenidor **no** persisteix entre sessions.
