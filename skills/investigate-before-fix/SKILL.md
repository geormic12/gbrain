---
name: investigate-before-fix
version: 0.1.0
description: Investigate before changing. Read the code AND the code it calls. Cross every system boundary by reading the schema. Distinguish success/failure/indeterminate. Validate against real contracts not just mocks. Trace the full call path before declaring solid.
triggers:
  - "fix this bug"
  - "debug this"
  - "what's broken"
  - "why is this failing"
  - "the error says"
  - "troubleshoot this"
  - "this is broken"
---

# investigate-before-fix

Investigate before changing. Read the code AND the code it calls. Cross every system boundary by reading the schema. Distinguish success/failure/indeterminate. Validate against real contracts not just mocks. Trace the full call path before declaring solid.

## The rule

The default habit is: propose a fix, then investigate whether it's correct. **Do NOT do that.** The correct habit: **investigate first, then decide whether a fix is even needed.**

### Understand before changing

- Read the code you're modifying AND the code it calls. Follow imports.
- If existing code looks intentional (empty catch blocks, ignored returns, commented patterns), assume the original author had a reason. Check `git blame` before changing it.
- Ask: "what would break if this pattern weren't here?"

### Cross every system boundary

- When calling any API, RPC, or external interface: read the schema/contract/type definition and list every required parameter BEFORE writing the call.
- Read the server-side handler (or receiving end) for every remote call you make. Understand what it actually does, not just what you hope it does.
- Distinguish three outcomes: **success**, **failure**, and **indeterminate** (timeout). Timeout does NOT mean failure — it means you don't know.

### Validate against real contracts, not just mocks

- Passing tests prove your code runs. They do NOT prove the other side accepts it.
- After writing any cross-boundary call, cross-reference your params against the actual schema/types. A missing required field = silent rejection = dead code.
- If your "fix" would be silently rejected by the system it's calling, it's not a fix.
- **Mock-vs-reality drift is the canonical "tests pass, prod breaks" pattern.** When the mock's output shape diverges from the real binary's output shape, unit tests stay green while production crashes on first call (see SessionBridge `sourceLocalPath` incident, 2026-05-18). Always exercise the real external surface in at least one integration or E2E test.

### Before declaring anything "solid"

- Trace the full call path: caller → your code → callee → response → caller.
- Check all callers of the function you changed — does your change affect them?
- Check for existing recovery mechanisms (retries, sweepers, listeners) before adding new ones. Your fix might duplicate or conflict with what's already there.
- Pre-mortem: "This shipped and caused an incident. What went wrong?"

## How to apply

When the user says "fix this bug" or similar:
1. Read the broken file.
2. Read every file imported by that file.
3. Read every file that imports that file (callers).
4. If the bug crosses an external boundary (API, DB, CLI subprocess): read the schema/contract/handler on the other side.
5. Only AFTER tracing the full path, decide whether a fix is needed and what it should be.

The deterministic helper at `scripts/investigate-before-fix.mjs` exposes `getInvestigationChecklist()` returning the 4-phase procedure as structured data.

## Phase 3: Cross-modal eval (informational)

Once the SKILL.md body and `scripts/investigate-before-fix.mjs` are real, run the cross-modal
eval gate against the SKILL.md output before locking behavior in tests:

```bash
gbrain eval cross-modal \
  --task "What this skill is supposed to accomplish" \
  --output skills/investigate-before-fix/SKILL.md
```

Three frontier models (different providers) score the output on 5 dimensions.
Pass criteria: every dim mean >=7 AND no model scored any dim <5. Receipts
land at `~/.gbrain/.gbrain/eval-receipts/<slug>-<sha8>.json` (sha-8 of SKILL.md
content). `gbrain skillify check` surfaces the receipt status as informational.
See `skills/skillify/SKILL.md` Phase 3 for the full 11-item checklist.
