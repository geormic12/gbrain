/**
 * Tests for skills/investigate-before-fix/scripts/investigate-before-fix.mjs
 *
 * Regression case (the failure mode this rule prevents): proposing a fix
 * before reading the call path, then "fixing" something that wasn't broken
 * because the original pattern was load-bearing for reasons elsewhere in
 * the code. Or: a "fix" silently rejected by the schema on the other side.
 */

import { describe, expect, it } from 'bun:test';
import {
  getInvestigationChecklist,
  shouldInvestigateFirst,
} from '../skills/investigate-before-fix/scripts/investigate-before-fix.mjs';

describe('investigate-before-fix: getInvestigationChecklist', () => {
  it('returns all 4 investigation phases as non-empty arrays', () => {
    const c = getInvestigationChecklist();
    expect(Array.isArray(c.phase1_understand)).toBe(true);
    expect(Array.isArray(c.phase2_cross_boundaries)).toBe(true);
    expect(Array.isArray(c.phase3_validate_contracts)).toBe(true);
    expect(Array.isArray(c.phase4_pre_declare_solid)).toBe(true);
    expect(c.phase1_understand.length).toBeGreaterThanOrEqual(3);
    expect(c.phase2_cross_boundaries.length).toBeGreaterThanOrEqual(2);
    expect(c.phase3_validate_contracts.length).toBeGreaterThanOrEqual(2);
    expect(c.phase4_pre_declare_solid.length).toBeGreaterThanOrEqual(3);
  });

  it('phase 1 covers reading callers and callees', () => {
    const phase1 = getInvestigationChecklist().phase1_understand.join(' ').toLowerCase();
    expect(phase1).toContain('import');
    expect(phase1).toMatch(/caller|callee/);
  });

  it('phase 3 explicitly calls out the mock-vs-reality drift hazard', () => {
    const phase3 = getInvestigationChecklist().phase3_validate_contracts.join(' ').toLowerCase();
    expect(phase3).toMatch(/mock|integration|e2e/);
  });
});

describe('investigate-before-fix: shouldInvestigateFirst', () => {
  it('fires on "fix this bug"', () => {
    expect(shouldInvestigateFirst('fix this bug please')).toBe(true);
  });

  it('fires on "debug this"', () => {
    expect(shouldInvestigateFirst('can you debug this for me?')).toBe(true);
  });

  it('fires on "why is this failing/broken/not working"', () => {
    expect(shouldInvestigateFirst('why is this failing?')).toBe(true);
    expect(shouldInvestigateFirst('why is this broken?')).toBe(true);
    expect(shouldInvestigateFirst('why is this not working')).toBe(true);
  });

  it('fires on "this is broken" and "the error says"', () => {
    expect(shouldInvestigateFirst('this is broken')).toBe(true);
    expect(shouldInvestigateFirst('the error says EACCES')).toBe(true);
  });

  it('fires on "troubleshoot"', () => {
    expect(shouldInvestigateFirst('troubleshoot the deploy pipeline')).toBe(true);
  });

  it('does NOT fire on unrelated messages', () => {
    expect(shouldInvestigateFirst('add a new feature')).toBe(false);
    expect(shouldInvestigateFirst('refactor this module')).toBe(false);
    expect(shouldInvestigateFirst('write a unit test')).toBe(false);
  });

  it('returns false for non-string input (defensive)', () => {
    expect(shouldInvestigateFirst(null)).toBe(false);
    expect(shouldInvestigateFirst(undefined)).toBe(false);
    expect(shouldInvestigateFirst(42)).toBe(false);
  });
});
