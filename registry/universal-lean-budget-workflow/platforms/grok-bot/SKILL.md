---
name: universal-lean-budget-workflow
description: Universal Lean Coding & Workflow on a Budget. Use for any coding session, multi-step maintenance, or workflow when running on a tight usage/token budget (/lean). Works in Grok Bot, Claude Code, Codex, Cursor, Gemini, and other coding agents.
---

[LOG | Source: xENGNR <code> | Target: allsxxing Skills MCP + Google Drive | Date: 2026-12-19 CT | Scope: Universal Lean Coding & Workflow on a Budget Skill | Why: Reusable token/usage-efficient workflow for coding sessions and multi-step maintenance]

## Grok Bot notes

This copy runs in Grok Bot as a skill. Tool names below (fx_*, skills_*, leagueloom___, Firecrawl, Context7) work only if that connector is connected here. If one is missing, say so in one line and never fake its result.

# Universal Lean Coding & Workflow on a Budget (/lean)

## When to use
Any coding session, multi-step maintenance, or workflow when running on a tight usage or token budget. Invoke with `/lean`, or apply by default when usage limits are a concern.

## Core rules
1. **Plan first.** Write the plan in 3 bullets max before touching tools. Never explore blindly.
2. **Batch reads.** Run all independent read/inspect calls together in one parallel step.
3. **Read narrow.** Use exact line ranges or targeted searches instead of dumping whole files or logs.
4. **No re-checks.** Never poll or re-read unchanged state. Verify once at the end against a real readout (test output, status row, file listing).
5. **Results-only output.** 1 to 3 lines: outcome, plus one required action if any. No narration, no filler, no apologies.
6. **Checkpoint.** Record progress concisely (done / next / blockers) so a resume never redoes prior work.
7. **Core first.** Defer optional polish and extras until the core fix is verified green.

## Workflow
1. Plan: goal, files/surfaces to touch, verification check (3 bullets max).
2. Inspect: one batched, narrow read pass.
3. Change: smallest edit that meets the goal.
4. Verify: once, against the real readout.
5. Report: 1 to 3 lines. Checkpoint if unfinished.

## Copy-paste prompt
```
/lean Run this on a tight budget. Plan in 3 bullets max before using tools. Batch independent reads in one step. Read exact line ranges or targeted searches, never whole files or logs. Don't poll or re-read unchanged state; verify once at the end against a real readout. Report results only in 1 to 3 lines. Checkpoint progress so a resume never redoes work. Defer polish until the core fix is verified green.
```
