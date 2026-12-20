## Name
Universal Lean Coding & Workflow on a Budget (/lean)

## Description
Token- and usage-efficient workflow for coding sessions, multi-step maintenance, and tight-budget runs (/lean).

## Instructions

### Triggers
Use for any coding session, multi-step maintenance, or workflow when running on a tight usage or token budget. Activate when the user invokes `/lean`, or apply by default when usage limits are a concern.

### Core Rules
1. **Plan first.** Write the plan in 3 bullets max before touching tools. Never explore blindly.
2. **Batch reads.** Run all independent read and inspect calls together in one parallel step.
3. **Read narrow.** Use exact line ranges or targeted searches instead of dumping whole files or logs.
4. **No re-checks.** Never poll or re-read unchanged state. Verify once at the end against a real readout (test output, status row, file listing).
5. **Results-only output.** Reply in 1 to 3 lines: outcome, plus one required action if any. No narration, no filler, no apologies.
6. **Checkpoint.** Record progress concisely (done, next, blockers) so a resume never redoes prior work.
7. **Core first.** Defer optional polish and extras until the core fix is verified green.

### Workflow
1. **Plan:** state the goal, files or surfaces to touch, and verification check (3 bullets max).
2. **Inspect:** run one batched, narrow read pass.
3. **Change:** make the smallest edit that meets the goal.
4. **Verify:** check once against the real readout.
5. **Report:** 1 to 3 lines. Checkpoint if unfinished.

### Copy-Paste Prompt
```text
/lean Run this on a tight budget. Plan in 3 bullets max before using tools. Batch independent reads in one step. Read exact line ranges or targeted searches, never whole files or logs. Don't poll or re-read unchanged state; verify once at the end against a real readout. Report results only in 1 to 3 lines. Checkpoint progress so a resume never redoes work. Defer polish until the core fix is verified green.
```
