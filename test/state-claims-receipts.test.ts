/**
 * Tests for skills/state-claims-receipts/scripts/state-claims-receipts.mjs
 *
 * Regression case (the failure that triggered this rule): claiming "synced
 * with main" because `git status` was clean while origin/main had moved
 * 18+ commits ahead. The fix: always include the rev-parse-triple receipt.
 */

import { describe, expect, it } from 'bun:test';
import {
  getChecklist,
  receiptFor,
} from '../skills/state-claims-receipts/scripts/state-claims-receipts.mjs';

describe('state-claims-receipts: getChecklist', () => {
  it('returns at least 6 claim types with non-empty verify procedures', () => {
    const list = getChecklist();
    expect(list.length).toBeGreaterThanOrEqual(6);
    for (const item of list) {
      expect(typeof item.claim).toBe('string');
      expect(item.claim.length).toBeGreaterThan(0);
      expect(typeof item.verify).toBe('string');
      expect(item.verify.length).toBeGreaterThan(0);
    }
  });

  it('covers the sync, push, build, deploy, delete, and mock-test claim types', () => {
    const list = getChecklist();
    const claims = list.map(c => c.claim.toLowerCase()).join(' | ');
    expect(claims).toContain('sync');
    expect(claims).toContain('push');
    expect(claims).toContain('build');
    expect(claims).toContain('deploy');
    expect(claims).toContain('delete');
    expect(claims).toContain('mock');
  });

  it('sync receipt requires the rev-parse triple, NOT just git status', () => {
    const list = getChecklist();
    const sync = list.find(c => /sync|catch/i.test(c.claim));
    expect(sync).toBeDefined();
    expect(sync.verify).toContain('rev-parse');
    expect(sync.verify).toContain('fetch');
  });
});

describe('state-claims-receipts: receiptFor', () => {
  it('returns the matching verify procedure for a known claim type', () => {
    expect(receiptFor('sync')).not.toBeNull();
    expect(receiptFor('deploy')).not.toBeNull();
    expect(receiptFor('build')).not.toBeNull();
  });

  it('returns null for unrelated input', () => {
    expect(receiptFor('xyzzy-nonsense')).toBeNull();
  });

  it('returns null for non-string input (defensive)', () => {
    expect(receiptFor(null)).toBeNull();
    expect(receiptFor(undefined)).toBeNull();
    expect(receiptFor(42)).toBeNull();
  });
});
