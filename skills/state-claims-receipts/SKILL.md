---
name: state-claims-receipts
version: 0.1.0
description: Every state claim ('synced', 'pushed', 'deployed', 'tests pass', 'deleted') must include the verifying command output in the SAME response. Fresh git fetch before sync claims; show post-action SHAs; show exit codes for builds; show URLs/port checks for deployments.
triggers:
  - "synced with main"
  - "pushed"
  - "deployed"
  - "tests pass"
  - "build passes"
  - "show me the receipts"
  - "did you push that"
  - "is it deployed"
---

# state-claims-receipts

Every state claim ('synced', 'pushed', 'deployed', 'tests pass', 'deleted') must include the verifying command output in the SAME response. Fresh git fetch before sync claims; show post-action SHAs; show exit codes for builds; show URLs/port checks for deployments.

## The rule

**YOU MUST include verifying command output in the same response as any state claim.** A "state claim" is anything that asserts the world is in a particular condition: "synced", "pushed", "merged", "deployed", "build passes", "tests pass", "caught up with main", "deleted", "running on port X". No state claim ships without the receipt that proves it.

### Sync / catch-up claims (the failure mode that triggered this rule)

1. Run a **fresh** `git fetch origin` immediately before the claim. NEVER reuse a fetch from earlier in the conversation — remote state drifts continuously while you work.
2. Show `git rev-parse HEAD`, `git rev-parse origin/<upstream>`, and (if you pushed) `git rev-parse origin/<your-branch>` in the response. All relevant SHAs must match for "synced."
3. If SHAs differ, do not claim sync — ff-merge and re-verify, or describe the divergence honestly.
4. **`git status` clean ≠ synced with main.** `git status` only compares your working tree to your branch's own tracking ref. It says NOTHING about whether you're caught up with the upstream you actually care about. Never substitute it for the rev-parse triple.

### Other state claims

- **Merge / push:** show the post-action SHA, not the pre-action one.
- **Build / test pass:** show the exit code or the "X passed" tail. Don't paraphrase.
- **Deploy / run:** show the URL responding or the process actually listening (`curl -I` / port check).
- **Test pass with mocks:** if the test mock asserts a contract against an external binary or service, run at least one integration or E2E test against the real thing too. Mock-vs-reality drift is the canonical "tests pass, prod breaks" failure mode (see SessionBridge `sourceLocalPath` incident, 2026-05-18).

### Failure mode this prevents

Claiming "synced with main" because `git status` was clean and a stale earlier fetch suggested no drift — while main had moved 18+ commits ahead in the interim. If Michael has to ask "did you actually check?", the answer is no, you didn't.

## How to apply

Before issuing any state-like claim:
1. Identify the claim type (sync / push / merge / deploy / build / test / delete / port).
2. Pick the verification command for that type (see lists above).
3. Run it. Include the output verbatim in the same response.

The deterministic helper at `scripts/state-claims-receipts.mjs` exposes `getChecklist()` returning the receipt-types-per-claim table as structured data.

## Phase 3: Cross-modal eval (informational)

Once the SKILL.md body and `scripts/state-claims-receipts.mjs` are real, run the cross-modal
eval gate against the SKILL.md output before locking behavior in tests:

```bash
gbrain eval cross-modal \
  --task "What this skill is supposed to accomplish" \
  --output skills/state-claims-receipts/SKILL.md
```

Three frontier models (different providers) score the output on 5 dimensions.
Pass criteria: every dim mean >=7 AND no model scored any dim <5. Receipts
land at `~/.gbrain/.gbrain/eval-receipts/<slug>-<sha8>.json` (sha-8 of SKILL.md
content). `gbrain skillify check` surfaces the receipt status as informational.
See `skills/skillify/SKILL.md` Phase 3 for the full 11-item checklist.
