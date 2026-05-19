#!/usr/bin/env bun
// investigate-before-fix — investigation discipline guard
// Read first, write second. Trace the full call path. Validate real contracts.
// See ../SKILL.md for the full procedure.

export function getInvestigationChecklist() {
  return {
    phase1_understand: [
      'Read the file you intend to modify',
      'Read every file imported by that file',
      'Read every file that imports that file (callers)',
      'Check git blame on any pattern that looks intentional but odd',
    ],
    phase2_cross_boundaries: [
      'For every API / RPC / CLI call: read the schema or type definition first',
      'Read the server-side handler / receiving end',
      'Distinguish success / failure / indeterminate (timeout means you do NOT know)',
    ],
    phase3_validate_contracts: [
      'Tests passing != contract honored',
      'Cross-reference params against the real schema, not the mock',
      'Run at least one integration or E2E test against the real external surface',
    ],
    phase4_pre_declare_solid: [
      'Trace caller -> your code -> callee -> response -> caller',
      'Check all callers of any function you changed',
      'Check for existing recovery mechanisms before adding new ones',
      'Pre-mortem: "what would have gone wrong if this shipped broken?"',
    ],
  };
}

const TRIGGER_PATTERNS = [
  /\bfix\s+this\b/i,
  /\bfix\s+the\s+bug\b/i,
  /\bdebug\s+this\b/i,
  /\bwhy\s+is\s+this\s+(failing|broken|not\s+working)\b/i,
  /\bthis\s+is\s+broken\b/i,
  /\bthe\s+error\s+says\b/i,
  /\btroubleshoot\b/i,
];

export function shouldInvestigateFirst(userMessage) {
  if (typeof userMessage !== 'string') return false;
  return TRIGGER_PATTERNS.some(p => p.test(userMessage));
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.log(JSON.stringify(getInvestigationChecklist(), null, 2));
  } else {
    const msg = args.join(' ');
    console.log(
      JSON.stringify({ message: msg, shouldInvestigateFirst: shouldInvestigateFirst(msg) }, null, 2),
    );
  }
}
