/**
 * E2E conformance test for skills/credential-management.
 *
 * Validates the rule's contract: credentials live in .env.local at project
 * root, .env.local is gitignored, never in source / CLAUDE.md / memory.
 * The "never in" prohibition list must appear in the procedure body — it's
 * the load-bearing part of the contract.
 */

import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const SKILL_NAME = 'credential-management';
const SKILL_DIR = join(import.meta.dir, '..', '..', 'skills', SKILL_NAME);
const RESOLVER_PATH = join(import.meta.dir, '..', '..', 'skills', 'RESOLVER.md');

describe(`e2e: ${SKILL_NAME} skill conformance`, () => {
  const skillMd = readFileSync(join(SKILL_DIR, 'SKILL.md'), 'utf-8');

  test('SKILL.md has frontmatter with name + description + triggers', () => {
    const fmMatch = skillMd.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    expect(fmMatch).not.toBeNull();
    const fm = fmMatch![1];
    expect(fm).toContain(`name: ${SKILL_NAME}`);
    expect(fm).toMatch(/description:/);
    expect(fm).toMatch(/triggers:/);
  });

  test('triggers cover the credential / secret domain', () => {
    const fmMatch = skillMd.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const fm = fmMatch![1];
    const triggersMatch = fm.match(/^triggers:\s*\n((?:\s+-\s+.+\n?)*)/m);
    expect(triggersMatch).not.toBeNull();
    const triggers = triggersMatch![1]
      .split('\n')
      .map(l => l.replace(/^\s+-\s+/, '').replace(/^["']|["']$/g, '').trim())
      .filter(Boolean);
    expect(triggers.length).toBeGreaterThanOrEqual(3);
    const joined = triggers.join(' | ').toLowerCase();
    expect(joined).toMatch(/credential|secret|api key|env|token/);
  });

  test('procedure body names the .env.local + gitignore + prohibition rules', () => {
    expect(skillMd).toMatch(/\.env\.local/);
    expect(skillMd.toLowerCase()).toMatch(/gitignore/);
    // The prohibition list — must name at least source code + CLAUDE.md
    expect(skillMd.toLowerCase()).toMatch(/never.*source|source.*never|in source code/);
    expect(skillMd).toMatch(/CLAUDE\.md/);
  });

  test('routing-eval.jsonl has >=4 entries targeting this skill', () => {
    const evalPath = join(SKILL_DIR, 'routing-eval.jsonl');
    expect(existsSync(evalPath)).toBe(true);
    const lines = readFileSync(evalPath, 'utf-8')
      .split('\n')
      .filter(l => l.trim() && !l.trim().startsWith('//'));
    expect(lines.length).toBeGreaterThanOrEqual(4);
    for (const line of lines) {
      const entry = JSON.parse(line);
      expect(entry.expected_skill).toBe(SKILL_NAME);
      expect(typeof entry.intent).toBe('string');
    }
  });

  test('RESOLVER.md references the skill', () => {
    const resolver = readFileSync(RESOLVER_PATH, 'utf-8');
    expect(resolver).toContain(`skills/${SKILL_NAME}`);
  });
});
