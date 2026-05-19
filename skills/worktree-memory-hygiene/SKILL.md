---
name: worktree-memory-hygiene
version: 0.1.0
description: Don't pollute global per-project memory with worktree-specific state (branch assignments, dev ports, in-flight WIP). Worktree-scoped notes belong in worktree-local files. Hygiene test: if a different worktree reads this, is it still true?
triggers:
  - "save this to memory"
  - "write to memory"
  - "remember this"
  - "save to brain"
  - "this conversation is on track"
  - "worktree memory"
  - "project memory"
---

# worktree-memory-hygiene

Don't pollute global per-project memory with worktree-specific state (branch assignments, dev ports, in-flight WIP). Worktree-scoped notes belong in worktree-local files. Hygiene test: if a different worktree reads this, is it still true?

## The rule

When a project uses parallel git worktrees (Track-2, Track-3, Track-4, etc.), don't pollute global per-project memory with worktree-specific state.

### Worktree-scoped (KEEP LOCAL — never write to global memory)

- Branch / worktree assignment for the current conversation ("this conversation is on Track-N")
- Per-worktree dev port assignments (3002, 3003, 3004) when only one Track uses them
- In-flight branch state, half-merged conflicts, work-in-progress files
- Anything that contradicts another track's reality

### Why

Global per-project memory is shared across every conversation operating in that project, INCLUDING ones running in other worktrees. A note that says "this conversation is on Track-2" reads as confusing or wrong from a Track-3 conversation's perspective. Memory is project-keyed, not conversation-keyed — the "this conversation" framing breaks at the directory boundary.

### Where worktree-scoped notes belong instead

- A worktree-local file (e.g., `.crispy/sessions/<session>/notes.md` inside the specific worktree)
- The conversation context itself — the system prompt already shows the working directory and branch name
- The user's explicit instruction at session start ("you're on Track-2 today")

### What IS appropriate for global per-project memory

- Cross-worktree facts (Supabase project ref, deploy branch name, prod URL)
- Patterns that apply regardless of which track is active (auth model, schema conventions, "main is the deploy branch")
- Persistent feedback that should survive across all conversations on this project

## How to apply

Before saving any memory entry, run the hygiene test: **"If a Claude session starts in a different worktree of this same repo and reads this memory, will it be true and useful?"** If no, don't save it globally — record it in the worktree instead.

The deterministic helper at `scripts/worktree-memory-hygiene.mjs` exposes `isWorktreeScoped(text)` returning true for content that contains worktree-local markers (track names, port numbers, "this conversation" framing), and `getHygieneChecklist()` returning the keep-local-vs-global rules as structured data.

## Phase 3: Cross-modal eval (informational)

Once the SKILL.md body and `scripts/worktree-memory-hygiene.mjs` are real, run the cross-modal
eval gate against the SKILL.md output before locking behavior in tests:

```bash
gbrain eval cross-modal \
  --task "What this skill is supposed to accomplish" \
  --output skills/worktree-memory-hygiene/SKILL.md
```

Three frontier models (different providers) score the output on 5 dimensions.
Pass criteria: every dim mean >=7 AND no model scored any dim <5. Receipts
land at `~/.gbrain/.gbrain/eval-receipts/<slug>-<sha8>.json` (sha-8 of SKILL.md
content). `gbrain skillify check` surfaces the receipt status as informational.
See `skills/skillify/SKILL.md` Phase 3 for the full 11-item checklist.
