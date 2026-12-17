import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const settings = JSON.parse(readFileSync(path.join(root, '.claude/settings.json'), 'utf8'));

describe('Claude SEO (plugin de projecte)', () => {
  it('declara el marketplace fixat a una etiqueta, no a una branca', () => {
    const src = settings.extraKnownMarketplaces['agricidaniel-claude-seo'].source;
    expect(src.repo).toBe('AgriciDaniel/claude-seo');
    expect(src.ref).toMatch(/^v\d+\.\d+\.\d+$/);
  });

  it('activa el plugin', () => {
    expect(settings.enabledPlugins['claude-seo@agricidaniel-claude-seo']).toBe(true);
  });

  it('no desa credencials ni variables a la configuració del projecte', () => {
    expect(settings.env).toBeUndefined();
    expect(JSON.stringify(settings)).not.toMatch(/api[_-]?key|token|secret|password/i);
  });

  it('conserva les skills existents (sense duplicar-les dins .claude/skills)', () => {
    for (const name of ['ui-ux-pro-max', 'frontend-design', 'design', 'design-system', 'ui-styling', 'brand', 'seo-audit', 'ai-seo', 'schema', 'content-strategy', 'web-design-guidelines', 'webapp-testing']) {
      expect(existsSync(path.join(root, '.claude/skills', name, 'SKILL.md')), name).toBe(true);
    }
    expect(existsSync(path.join(root, '.claude/skills/seo')), 'claude-seo no ha d\'estar vendoritzat').toBe(false);
    expect(existsSync(path.join(root, '.claude/agents/sales-copilot.md'))).toBe(true);
  });
});
