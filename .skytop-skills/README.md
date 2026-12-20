# Skills gestionades per skytop-agent-skills

Les carpetes registrades a `../.skytop-skills.lock.json` (`.claude/skills/*` per a Claude Code i `.agents/skills/*` per a Codex) venen del registre central:
- són versions fixades (commit complet i sha256);
- abans de copiar-les han passat l'auditoria NVIDIA SkillSpector + SkillEvaluator.

Les skills pròpies del projecte (vegeu `.claude/skills/PROVENANCE.md`) i el plugin claude-seo no es toquen mai. Per evitar solapaments, només s'hi afegeixen skills noves.

- **Comprovació:** `python3 .skytop-skills/verify.py` (el projecte no té CI de GitHub: executa-ho abans de cada PR). Falla si una carpeta gestionada canvia.
- **Personalitzar:** copia la skill amb un altre nom. No editis la carpeta gestionada.
- **Actualitzar:** només amb `tools/controlled_update.py` + `install_skills.py upgrade` des del registre, després d'una nova auditoria NVIDIA i d'una PR revisada.
- **Desfer:** `install_skills.py rollback --target <aquest repo>`.
- **Llicències:** `THIRD_PARTY_NOTICES.md` (repositori públic: els avisos MIT/Apache viatgen amb les còpies).
