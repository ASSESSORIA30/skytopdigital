import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const dir = path.join(root, '.claude/agents');
const lock = JSON.parse(readFileSync(path.join(root, 'agents-lock.json'), 'utf8'));
const files = readdirSync(dir).filter((f) => f.startsWith('wsh-') && f.endsWith('.md'));

function parse(file: string) {
  const text = readFileSync(path.join(dir, file), 'utf8');
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  expect(m, `${file}: frontmatter`).not.toBeNull();
  const fm = Object.fromEntries(m![1]!.split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
  return { text, fm };
}

describe('agents especialitzats (wshobson/agents)', () => {
  it('són exactament els 12 triats i coincideixen amb el lock', () => {
    expect(files.map((f) => f.replace(/\.md$/, '')).sort()).toEqual(Object.keys(lock.agents).sort());
    expect(files).toHaveLength(12);
    expect(lock.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(lock.license).toBe('MIT');
  });

  it.each(files)('%s: frontmatter, eines i límits', (file) => {
    const { text, fm } = parse(file);
    expect(fm.name).toBe(file.replace(/\.md$/, ''));
    expect(fm.description!.length).toBeGreaterThan(40);
    expect(fm.model).toBe('inherit');
    const tools = fm.tools!.split(',').map((t) => t.trim());
    expect(tools).toEqual(expect.arrayContaining(['Read', 'Grep', 'Glob']));
    expect(tools).not.toContain('WebFetch');
    expect(tools).not.toContain('Agent');
    expect(text).toContain('<!-- skytop:begin');
    expect(text).toContain('mai desplegar, fusionar ni fer push a `main`');
    expect(text).not.toMatch(/PROACTIVELY/i);
    expect(text).not.toMatch(/^hooks:|^mcpServers:/m);
  });

  it('els agents d’assessorament i revisió són de només lectura', () => {
    for (const n of ['backend-architect', 'architect-review', 'error-detective', 'security-auditor', 'database-architect', 'database-optimizer']) {
      expect(parse(`wsh-${n}.md`).fm.tools, n).not.toMatch(/Edit|Write/);
    }
  });

  it('el fitxer no s’ha editat a mà (hash del lock)', () => {
    for (const f of files) {
      const sha = createHash('sha256').update(readFileSync(path.join(dir, f), 'utf8')).digest('hex');
      expect(sha, f).toBe(lock.agents[f.replace(/\.md$/, '')].sha256);
    }
  });

  it('no dupliquen cap agent ni skill existent', () => {
    const others = readdirSync(dir).filter((f) => !f.startsWith('wsh-')).map((f) => f.replace(/\.md$/, ''));
    const skills = readdirSync(path.join(root, '.claude/skills')).filter((n) => existsSync(path.join(root, '.claude/skills', n, 'SKILL.md')));
    for (const f of files) {
      const stripped = f.replace(/^wsh-|\.md$/g, '');
      expect(others).not.toContain(stripped);
      expect(skills).not.toContain(stripped);
    }
    expect(others).toContain('sales-copilot');
  });
});
