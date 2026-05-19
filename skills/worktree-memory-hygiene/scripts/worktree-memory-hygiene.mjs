#!/usr/bin/env bun
// worktree-memory-hygiene — hygiene guard for per-project memory writes
// Before saving a memory entry, check whether the content is worktree-scoped.
// See ../SKILL.md for the full procedure.

const TRACK_CONVERSATION_PATTERN = /\bthis (conversation|session) is on (track|branch)\b/i;
const PORT_PATTERN = /\bport\s+\d{4,5}\b/i;
const WORKTREE_TRACK_PATTERN = /\btrack-?[2-9]\b|\btrack-?1[0-9]\b/i;
const WIP_PATTERN = /\b(work[-\s]?in[-\s]?progress|wip|half[-\s]?merged|in[-\s]?flight)\b/i;

export function isWorktreeScoped(text) {
  if (typeof text !== 'string') return false;
  return TRACK_CONVERSATION_PATTERN.test(text)
      || PORT_PATTERN.test(text)
      || WORKTREE_TRACK_PATTERN.test(text)
      || WIP_PATTERN.test(text);
}

export function getHygieneChecklist() {
  return {
    keepLocal: [
      'Branch / worktree assignment for the current conversation',
      'Per-worktree dev port assignments (e.g., 3002, 3003)',
      'In-flight branch state, half-merged conflicts, work-in-progress files',
      "Anything that contradicts another track's reality",
    ],
    saveGlobal: [
      'Cross-worktree facts (Supabase project ref, deploy branch, prod URL)',
      'Patterns that apply regardless of active track (auth model, schema conventions)',
      'Persistent feedback that should survive across all conversations on this project',
    ],
    hygieneTest:
      'If a Claude session starts in a different worktree of this same repo and reads this memory, will it be true and useful?',
  };
}

if (import.meta.main) {
  const text = process.argv.slice(2).join(' ');
  if (!text) {
    console.log(JSON.stringify(getHygieneChecklist(), null, 2));
  } else {
    console.log(
      JSON.stringify({ text, isWorktreeScoped: isWorktreeScoped(text) }, null, 2),
    );
  }
}
