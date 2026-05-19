/**
 * Tests for skills/worktree-memory-hygiene/scripts/worktree-memory-hygiene.mjs
 *
 * Regression case (the failure that triggered this rule): saving "this
 * conversation is on Track-2" into global per-project memory, then a
 * Track-3 session reading the memory and getting confused by the
 * directory-keyed reality.
 */

import { describe, expect, it } from 'bun:test';
import {
  isWorktreeScoped,
  getHygieneChecklist,
} from '../skills/worktree-memory-hygiene/scripts/worktree-memory-hygiene.mjs';

describe('worktree-memory-hygiene: isWorktreeScoped', () => {
  it('flags "this conversation is on Track-N" phrasing', () => {
    expect(isWorktreeScoped('this conversation is on Track-2')).toBe(true);
    expect(isWorktreeScoped('This session is on track-3')).toBe(true);
    expect(isWorktreeScoped('this conversation is on branch foo')).toBe(true);
  });

  it('flags dev port assignments (4-5 digit port numbers)', () => {
    expect(isWorktreeScoped('Track-2 dev server runs on port 3002')).toBe(true);
    expect(isWorktreeScoped('use port 5173 for Vite')).toBe(true);
  });

  it('flags work-in-progress markers', () => {
    expect(isWorktreeScoped('half-merged conflict in this WIP branch')).toBe(true);
    expect(isWorktreeScoped('in-flight work on the migration')).toBe(true);
    expect(isWorktreeScoped('work in progress: refactor')).toBe(true);
  });

  it('does NOT flag cross-worktree facts that belong in global memory', () => {
    expect(isWorktreeScoped('Supabase project ref: abc-xyz')).toBe(false);
    expect(isWorktreeScoped('main is the deploy branch')).toBe(false);
    expect(isWorktreeScoped('auth uses Postmark magic links')).toBe(false);
    expect(isWorktreeScoped('production URL: example.com')).toBe(false);
  });

  it('returns false for non-string input (defensive)', () => {
    expect(isWorktreeScoped(null)).toBe(false);
    expect(isWorktreeScoped(undefined)).toBe(false);
    expect(isWorktreeScoped(42)).toBe(false);
    expect(isWorktreeScoped({ text: 'on track-2' })).toBe(false);
  });
});

describe('worktree-memory-hygiene: getHygieneChecklist', () => {
  it('returns keepLocal, saveGlobal, and the hygiene test phrasing', () => {
    const checklist = getHygieneChecklist();
    expect(Array.isArray(checklist.keepLocal)).toBe(true);
    expect(checklist.keepLocal.length).toBeGreaterThanOrEqual(3);
    expect(Array.isArray(checklist.saveGlobal)).toBe(true);
    expect(checklist.saveGlobal.length).toBeGreaterThanOrEqual(3);
    expect(typeof checklist.hygieneTest).toBe('string');
    expect(checklist.hygieneTest).toContain('different worktree');
  });
});
