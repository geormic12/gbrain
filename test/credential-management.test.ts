/**
 * Tests for skills/credential-management/scripts/credential-management.mjs
 *
 * Regression case (the failure mode this rule prevents): a credential
 * lands in source code or a CLAUDE.md commit, gets pushed to a public
 * repo, and rotation becomes mandatory. Detection-via-scanning is a
 * recovery path, not a prevention.
 */

import { describe, expect, it, beforeEach, afterEach } from 'bun:test';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  looksLikeCredential,
  isGitignored,
  getRules,
} from '../skills/credential-management/scripts/credential-management.mjs';

describe('credential-management: looksLikeCredential', () => {
  it('detects OpenAI/Anthropic-style sk- prefixed keys', () => {
    expect(looksLikeCredential('OPENAI_API_KEY=sk-proj-abcdef1234567890ABCDEF12345')).toBe(true);
  });

  it('detects GitHub personal access tokens', () => {
    expect(looksLikeCredential('GH_TOKEN=ghp_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')).toBe(true);
    expect(looksLikeCredential('export TOKEN=ghs_bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb')).toBe(true);
  });

  it('detects AWS access key IDs', () => {
    expect(looksLikeCredential('AKIAIOSFODNN7EXAMPLE')).toBe(true);
  });

  it('detects Slack tokens', () => {
    expect(looksLikeCredential('SLACK_BOT_TOKEN=xoxb-abcdef-123456')).toBe(true);
  });

  it('detects JWTs', () => {
    expect(looksLikeCredential('Authorization: Bearer eyJhbGc.eyJzdWI.SflKxw')).toBe(true);
  });

  it('does NOT flag normal prose or code without secrets', () => {
    expect(looksLikeCredential('this is just a regular sentence about API keys in the abstract')).toBe(false);
    expect(looksLikeCredential('const greeting = "hello world"')).toBe(false);
    expect(looksLikeCredential('')).toBe(false);
  });

  it('returns false for non-string input (defensive)', () => {
    expect(looksLikeCredential(null)).toBe(false);
    expect(looksLikeCredential(undefined)).toBe(false);
    expect(looksLikeCredential(42)).toBe(false);
  });
});

describe('credential-management: isGitignored', () => {
  let repoDir;

  beforeEach(() => {
    repoDir = mkdtempSync(join(tmpdir(), 'creds-test-'));
  });

  afterEach(() => {
    rmSync(repoDir, { recursive: true, force: true });
  });

  it('returns true when .env.local is explicitly listed', () => {
    writeFileSync(join(repoDir, '.gitignore'), 'node_modules\n.env.local\ndist\n');
    expect(isGitignored(repoDir)).toBe(true);
  });

  it('returns true when *.local catch-all is listed', () => {
    writeFileSync(join(repoDir, '.gitignore'), '*.local\n');
    expect(isGitignored(repoDir)).toBe(true);
  });

  it('returns true when .env* is listed', () => {
    writeFileSync(join(repoDir, '.gitignore'), '.env*\n');
    expect(isGitignored(repoDir)).toBe(true);
  });

  it('returns false when .gitignore does not cover .env.local', () => {
    writeFileSync(join(repoDir, '.gitignore'), 'node_modules\n');
    expect(isGitignored(repoDir)).toBe(false);
  });

  it('returns false when .gitignore is missing entirely', () => {
    expect(isGitignored(repoDir)).toBe(false);
  });

  it('returns false for non-string repoRoot (defensive)', () => {
    expect(isGitignored(null)).toBe(false);
    expect(isGitignored(undefined)).toBe(false);
  });
});

describe('credential-management: getRules', () => {
  it('returns the 4-step procedure as an array of non-empty strings', () => {
    const rules = getRules();
    expect(Array.isArray(rules)).toBe(true);
    expect(rules.length).toBe(4);
    for (const r of rules) {
      expect(typeof r).toBe('string');
      expect(r.length).toBeGreaterThan(20);
    }
  });

  it('mentions .env.local and .gitignore', () => {
    const joined = getRules().join(' ');
    expect(joined).toContain('.env.local');
    expect(joined).toContain('.gitignore');
  });
});
