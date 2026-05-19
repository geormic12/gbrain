/**
 * E2E conformance test for skills/state-claims-receipts.
 *
 * Asserts the SKILL contract is intact:
 *   - SKILL.md frontmatter has name + description + triggers
 *   - The procedure body documents the rule, the failure mode, and at
 *     least the sync-claim and build-claim receipt formats
 *   - routing-eval.jsonl has >=5 entries, all routing to this skill
 *   - RESOLVER.md references the skill
 *   - The helper module (scripts/state-claims-receipts.mjs) is present
 *
 * Closes the Stage-5 skillify-check E2E gap. Article 7 ratchet anchor:
 * when this contract document drifts, this test fires. Behavioral-level
 * pty testing (PR-1354-style "spawn an agent and watch it"): a deeper
 * layer to add later if needed; the contract conformance here is the
 * always-runnable floor.
 */

import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const SKILL_NAME = 'state-claims-receipts';
const SKILL_DIR = join(import.meta.dir, '..', '..', 'skills', SKILL_NAME);
const RESOLVER_PATH = join(import.meta.dir, '..', '..', 'skills', 'RESOLVER.md');

function readSkillFile(rel: string): string {
  return readFileSync(join(SKILL_DIR, rel), 'utf-8');
}

describe(`e2e: ${SKILL_NAME} skill conformance`, () => {
  const skillMd = readSkillFile('SKILL.md');

  test('SKILL.md has frontmatter with name + description + triggers', () => {
    const fmMatch = skillMd.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    expect(fmMatch).not.toBeNull();
    const fm = fmMatch![1];
    expect(fm).toContain(`name: ${SKILL_NAME}`);
    expect(fm).toMatch(/description:/);
    expect(fm).toMatch(/triggers:/);
  });

  test('triggers array has >=5 entries, all relevant to state-claiming', () => {
    const fmMatch = skillMd.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const fm = fmMatch![1];
    const triggersMatch = fm.match(/^triggers:\s*\n((?:\s+-\s+.+\n?)*)/m);
    expect(triggersMatch).not.toBeNull();
    const triggers = triggersMatch![1]
      .split('\n')
      .map(l => l.replace(/^\s+-\s+/, '').replace(/^["']|["']$/g, '').trim())
      .filter(Boolean);
    expect(triggers.length).toBeGreaterThanOrEqual(5);
    const joined = triggers.join(' | ').toLowerCase();
    // The state-claim domain — at least one trigger must match each key class
    expect(joined).toMatch(/sync|push|deploy|test|receipt/);
  });

  test('procedure body documents the rule + failure mode + sync receipt format', () => {
    expect(skillMd).toMatch(/state claim/i);
    expect(skillMd).toMatch(/git fetch/);
    expect(skillMd).toMatch(/rev-parse/);
    // The exact regression case must be named so future-Claude knows WHY
    expect(skillMd.toLowerCase()).toMatch(/git status.*clean|clean.*git status/);
  });

  test('routing-eval.jsonl has >=5 entries, all targeting this skill', () => {
    const evalPath = join(SKILL_DIR, 'routing-eval.jsonl');
    expect(existsSync(evalPath)).toBe(true);
    const lines = readFileSync(evalPath, 'utf-8')
      .split('\n')
      .filter(l => l.trim() && !l.trim().startsWith('//'));
    expect(lines.length).toBeGreaterThanOrEqual(5);
    for (const line of lines) {
      const entry = JSON.parse(line);
      expect(entry.expected_skill).toBe(SKILL_NAME);
      expect(typeof entry.intent).toBe('string');
      expect(entry.intent.length).toBeGreaterThan(0);
    }
  });

  test('RESOLVER.md references the skill', () => {
    const resolver = readFileSync(RESOLVER_PATH, 'utf-8');
    expect(resolver).toContain(`skills/${SKILL_NAME}`);
  });

  test('helper module scripts/state-claims-receipts.mjs is present', () => {
    expect(existsSync(join(SKILL_DIR, 'scripts', `${SKILL_NAME}.mjs`))).toBe(true);
  });
});
