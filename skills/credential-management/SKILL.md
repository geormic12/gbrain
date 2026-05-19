---
name: credential-management
version: 0.1.0
description: Credentials go in .env.local at project root with descriptive variable names; ensure .env.local is in .gitignore. Never in source code, CLAUDE.md, or memory files.
triggers:
  - "API key"
  - "where should I put the token"
  - "store this credential"
  - "save the secret"
  - ".env file"
  - "environment variable"
  - "API token"
---

# credential-management

Credentials go in .env.local at project root with descriptive variable names; ensure .env.local is in .gitignore. Never in source code, CLAUDE.md, or memory files.

## The rule

When the user provides any credential (API token, secret, key, password):

1. **Save to `.env.local`** in the project root. Create the file if it doesn't exist.
2. **Ensure `.env.local` is in `.gitignore`.** Add the entry if missing.
3. **Use descriptive variable names with context.** `CLOUDFLARE_API_TOKEN_SDI`, not `TOKEN`. The name should say which service AND which environment/project so future-you can find it.
4. **Never store credentials in source code, CLAUDE.md, memory files, agent transcripts, or any committed file.** No exceptions.

### Failure mode this prevents

Credentials leaked into repo history. Even if you `git rm` later, the secret is in the history forever and must be rotated. Detection-via-secret-scanning is a recovery path, not a prevention.

### Edge cases

- **Multiple services need the same kind of key:** still use distinct env var names. `STRIPE_SECRET_KEY` and `STRIPE_SECRET_KEY_TEST` are different vars, not a single var with comments.
- **Local-only dev key vs production key:** local goes in `.env.local`, production goes in the platform's secret manager (Fly secrets, Render env vars, GitHub Actions secrets, etc.). Don't write production keys to any file on disk.
- **User pastes a key in chat:** treat the message as containing a credential. Save to `.env.local` per the rule, then in your reply use a placeholder (`$CLOUDFLARE_API_TOKEN_SDI`), not the raw key. Don't echo it back.

## How to apply

Before any file write that might contain a credential, run the deterministic helper:

```bash
bun scripts/credential-management.mjs check <file-path>
```

The script at `scripts/credential-management.mjs` exposes `looksLikeCredential(text)` (heuristic match against common token patterns), `isGitignored(repoRoot, ".env.local")`, and `getRules()` returning the 4-step procedure as structured data.

## Phase 3: Cross-modal eval (informational)

Once the SKILL.md body and `scripts/credential-management.mjs` are real, run the cross-modal
eval gate against the SKILL.md output before locking behavior in tests:

```bash
gbrain eval cross-modal \
  --task "What this skill is supposed to accomplish" \
  --output skills/credential-management/SKILL.md
```

Three frontier models (different providers) score the output on 5 dimensions.
Pass criteria: every dim mean >=7 AND no model scored any dim <5. Receipts
land at `~/.gbrain/.gbrain/eval-receipts/<slug>-<sha8>.json` (sha-8 of SKILL.md
content). `gbrain skillify check` surfaces the receipt status as informational.
See `skills/skillify/SKILL.md` Phase 3 for the full 11-item checklist.
