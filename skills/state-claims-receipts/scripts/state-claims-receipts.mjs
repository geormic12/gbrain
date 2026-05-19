#!/usr/bin/env bun
// state-claims-receipts — operational guard for state claims
// Every state claim must include verifying command output in the SAME response.
// See ../SKILL.md for the full procedure.

export function getChecklist() {
  return [
    {
      claim: 'sync / catch-up with main',
      verify: 'fresh `git fetch origin` + `git rev-parse HEAD` + `git rev-parse origin/<upstream>` — show all SHAs',
    },
    {
      claim: 'merge / push',
      verify: 'post-action `git rev-parse origin/<branch>` (the SHA after, not before)',
    },
    {
      claim: 'build / test pass',
      verify: 'exit code or "X passed" tail (verbatim, not paraphrased)',
    },
    {
      claim: 'deploy / run',
      verify: '`curl -I <url>` showing 200/3xx OR port-listening check',
    },
    {
      claim: 'delete',
      verify: '`ls` / `git status` / `git log -- <path>` showing absence',
    },
    {
      claim: 'test pass with mocks',
      verify: 'at least one integration or E2E test against the real binary or service',
    },
  ];
}

export function receiptFor(claimType) {
  if (typeof claimType !== 'string') return null;
  const needle = claimType.toLowerCase();
  const item = getChecklist().find(c => c.claim.toLowerCase().includes(needle));
  return item ? item.verify : null;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.log(JSON.stringify({ checklist: getChecklist() }, null, 2));
  } else {
    const claim = args.join(' ');
    console.log(JSON.stringify({ claim, verify: receiptFor(claim) }, null, 2));
  }
}
