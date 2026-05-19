/**
 * E2E conformance test for skills/investigate-before-fix.
 *
 * Validates the rule's contract: investigation precedes mutation. Read the
 * code AND the code it calls; cross every system boundary by reading the
 * schema; distinguish success / failure / indeterminate; validate against
 * real contracts not mocks; trace the full call path before declaring solid.
 *
 * The full call-path requirement is the load-bearing part — mock-only
 * validation was the canonical failure mode the rule was forged to prevent.
 */

import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const SKILL_NAME = 'investigate-before-fix';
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

  test('triggers cover the debug / investigation domain', () => {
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
    expect(joined).toMatch(/fix|debug|investigate|broken|root cause/);
  });

  test('procedure body names the call-path / schema / mock-vs-real principles', () => {
    expect(skillMd.toLowerCase()).toMatch(/call path|callee|the code it calls/);
    expect(skillMd.toLowerCase()).toMatch(/schema|boundary|contract/);
    // The mock-vs-real failure mode that triggered the rule must be present
    expect(skillMd.toLowerCase()).toMatch(/mock|real|integration/);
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
