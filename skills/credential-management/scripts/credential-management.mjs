#!/usr/bin/env bun
// credential-management — secrets-handling guard
// Credentials go in .env.local + .gitignore. Never in source/CLAUDE.md/memory.
// See ../SKILL.md for the full procedure.

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const CREDENTIAL_PATTERNS = [
  /\bsk-[a-zA-Z0-9_-]{20,}\b/,                          // OpenAI / Anthropic-style
  /\bgh[ps]_[a-zA-Z0-9]{36,}\b/,                        // GitHub personal/server token
  /\bAKIA[0-9A-Z]{16}\b/,                                // AWS access key id
  /\bxox[bpsra]-[a-zA-Z0-9-]{10,}\b/,                    // Slack token
  /\beyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\b/, // JWT
];

export function looksLikeCredential(text) {
  if (typeof text !== 'string') return false;
  return CREDENTIAL_PATTERNS.some(re => re.test(text));
}

export function isGitignored(repoRoot, fileName = '.env.local') {
  if (typeof repoRoot !== 'string') return false;
  const gitignorePath = join(repoRoot, '.gitignore');
  if (!existsSync(gitignorePath)) return false;
  const content = readFileSync(gitignorePath, 'utf-8');
  const lines = content.split(/\r?\n/).map(l => l.trim());
  return lines.includes(fileName)
      || lines.includes('*.local')
      || lines.includes('.env*')
      || lines.includes('.env.*');
}

export function getRules() {
  return [
    'Save credentials to .env.local at the project root (create if missing).',
    'Ensure .env.local is in .gitignore (add it if missing).',
    'Use descriptive variable names with service + environment context (e.g., CLOUDFLARE_API_TOKEN_SDI, not TOKEN).',
    'Never store credentials in source code, CLAUDE.md, memory files, or agent transcripts.',
  ];
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (cmd === 'check' && args[1]) {
    const path = args[1];
    if (!existsSync(path)) {
      console.error(`File not found: ${path}`);
      process.exit(1);
    }
    const content = readFileSync(path, 'utf-8');
    const hit = looksLikeCredential(content);
    console.log(JSON.stringify({ path, hasCredentials: hit }));
    process.exit(hit ? 1 : 0);
  } else {
    console.log(JSON.stringify({ rules: getRules() }, null, 2));
  }
}
