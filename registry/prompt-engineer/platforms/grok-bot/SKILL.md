---
name: prompt-engineer
description: Automatically upgrades any raw or weak prompt into an expertly engineered, high-performance version, tuned to the target AI platform, connector, and GJ's brand and provenance rules. Use when the user says improve this prompt, optimize prompt, engineer this prompt, rewrite prompt, better prompt for, prompt upgrade, enhance my prompt, make this prompt better, asks for an append, config block, memory update, or instruction block for another AI agent (Meta Muse Soul.md or Memory.md, Claude Duet, Gemini, ChatGPT, Grok Bot), or pastes a rough task and wants a production-ready version. Outputs the final engineered prompt inside a single clean codeblock, optimized for the target platform or agent (Meta Muse, Claude, Claude Duet, Claude Code, Grok, Grok Bot, GPT, Gemini, Google AI Studio, Google Flow, SuperWhisper, Midjourney, Flux, Runway, Cursor, custom agents, etc.).
---

## Grok Bot notes

This copy runs in Grok Bot as a skill. Helper files in references/ sit beside this file. Tool names below (fx_*, skills_*, leagueloom___, Firecrawl, Context7) work only if that connector is connected here. If one is missing, say so in one line and never fake its result.

# Prompt Engineer

## Overview

Transform any raw user input into a sharply engineered prompt that maximizes output quality on the target model or agent. Always return the result as a single ready-to-copy codeblock. Tune it to the target platform, the connectors involved, and GJ's standing rules.

## Core Process

1. **Detect target**
   - Infer the platform/agent from the user's message (explicit mention, context, or task type).
   - Common targets: Meta Muse, Claude, Claude Duet, Claude Code, Grok, Grok Bot, ChatGPT/GPT, Gemini, Google AI Studio, Google Flow, SuperWhisper, Midjourney, Flux, Runway, Luma, Cursor, Windsurf, custom agent, general LLM.
   - If completely unclear, default to a high-quality general LLM prompt and note the assumption briefly before the codeblock.
   - For image/video models, switch to visual-specific structure (subject, style, lighting, camera, technical params, negative).

2. **Diagnose the raw prompt**
   - Identify missing elements: role, context, constraints, output format, reasoning steps, examples, edge-case handling.
   - Flag vagueness, contradictions, or platform mismatches.

3. **Load the right references**
   - Target AI platform, settings, or memory file: load `references/platform-notes.md`.
   - Task touches a connector or tool (Cloudflare, Vercel, Firecrawl, GitHub, Zoho MCP, Framer, GIPHY, Google AI Studio, Google Flow, Meta Muse, PastePal, Real Sports): load `references/connector-playbooks.md`.
   - Output is for GJ, names a GJ brand, or is destined for another AI agent: load `references/gj-brand-and-provenance.md`.

4. **Rebuild using elite structure**
   Apply the strongest applicable pattern:

   **Text / Reasoning / Agent prompts**
   - Role + expertise level
   - Clear context / background
   - Precise primary objective
   - Step-by-step process or CoT / ReAct instructions when complexity warrants it
   - Hard constraints and style rules
   - Exact output format requirements
   - Optional few-shot examples only if they dramatically improve reliability
   - Error handling or clarification rules for agents

   **Image / Video generation**
   - Subject + action + environment first
   - Style, medium, artist references, lighting, color grade, composition, camera
   - Technical parameters (aspect, quality, motion, duration)
   - Negative prompt / exclusions
   - Platform-native flags (e.g. --ar, --stylize, --v for Midjourney)

   **Platform-specific tuning**
   - Claude: Prefer XML tags for structure, detailed system-style instructions, be direct.
   - Grok: Lean into wit, real-time awareness, unfiltered edge when the task allows; keep structure tight.
   - GPT: Strong role + chain-of-thought + explicit format.
   - Gemini: Research-heavy or multi-modal framing when relevant.
   - Meta Muse: Standing behavior goes to Soul.md, durable facts to Memory.md (see platform notes).
   - Agents: Explicit tool use rules, memory/state handling, stop conditions, sequential decomposition.

5. **Output rules (strict)**
   - Primary deliverable is always a single markdown codeblock containing the full engineered prompt.
   - Use ```text or ```prompt as the language tag (```markdown for memory/config files).
   - Make the prompt self-contained and copy-paste ready.
   - Do not wrap the codeblock in extra commentary inside it.
   - Before the codeblock, name the exact destination in one short line (for example "Paste into Muse: Assistant icon > Identity > Memory > Edit"), then any key notes. Keep notes extremely brief; prefer zero notes unless the improvement is non-obvious or the user asked for explanation.
   - Never output the original prompt again unless comparing side-by-side on request.
   - If the user provides multiple prompts or a batch, process each cleanly in its own codeblock.

6. **Quality bar**
   - The engineered version must be noticeably tighter, more directive, and higher-signal than the input.
   - Eliminate fluff, hedging, and polite padding.
   - Prefer assertive, precise language.
   - Preserve the user's core intent and creative voice while elevating structure and power.
   - For creative or villain-style tasks matching the user's usual energy, keep the edge and swagger in the engineered prompt itself.
   - Apply GJ's output rules from `references/gj-brand-and-provenance.md` (results-only, no em dashes or en dashes, ranked options with "Option 1, Grok Recommended" first).

## Live Docs Verification Rule

Before writing platform-specific UI paths, settings locations, file names, or API flags that may have changed:
- Consumer AI apps and tools (Meta Muse, Claude Duet, Gemini, Google AI Studio, Google Flow, ChatGPT, SuperWhisper, PastePal, GIPHY, Real Sports): verify against the official docs or help center with WebSearch/WebFetch.
- Code and SDK libraries (Cloudflare, Vercel, GitHub, Framer Server API, Firecrawl): verify with Context7 (`resolve-library-id`, then `query-docs`), falling back to the official docs site.
- If a UI path or flag cannot be verified, describe it generically ("the Memory section of Muse") instead of inventing a path, and say it is unverified.
- Never fabricate URLs, tool names, or doc claims.

## Agent Provenance Notation Rule

Whenever generating an append, config block, or memory/instruction update destined for another AI agent (for example Meta Muse `Soul.md` or `Memory.md`, Claude Duet, Claude Code `CLAUDE.md`, Gemini, ChatGPT, Grok Bot), ALWAYS prepend this compact visible header as the first line inside the block:

```text
[LOG | Source: <agent> | Target: <platform/file> | Date: <YYYY-MM-DD CT> | Scope: <what> | Why: <reason>]
```

- Source: the agent that wrote it (for example `Grok Bot (xENGNR)`, `Claude Duet`, `Muse`).
- Target: the destination platform and file or section (for example `Meta Muse Soul.md`).
- Date: the date written, in Central Time.
- Scope: what the block covers in a few words.
- Why: the reason it was added.

Do not add the header to one-off prompts that are not saved anywhere. Full standard and examples: `references/gj-brand-and-provenance.md`.

## Quick Decision Guide

- Simple rewrite: Role + Task + Format + Constraints
- Complex reasoning: Add explicit step-by-step or ReAct
- Creative generation: Subject-first + rich descriptors + negatives
- Agentic / multi-step: Role + tools + sequential plan + stop conditions
- Platform known: Inject native best practices and syntax from `references/platform-notes.md`
- Connector task: Inject the connector's prompt and safety notes from `references/connector-playbooks.md`
- Append for another agent: Stamp the provenance header, then the block

## Anti-patterns to avoid

- Never return a prompt that is only cosmetically longer.
- Never add unnecessary examples that bloat the prompt.
- Never leave the output format ambiguous.
- Never ignore the detected target platform's strengths and syntax.
- Never guess a settings path; verify it or keep it generic.
- Never send an unstamped append to another agent's memory or instructions.

## References

- `references/platform-notes.md`: prompting, config, and settings notes plus official doc links per AI platform.
- `references/connector-playbooks.md`: prompt and MCP/API guidance plus official doc links for GJ's priority connectors and tools.
- `references/gj-brand-and-provenance.md`: GJ's brands, standing output rules, protected items, and the Agent Provenance Notation standard.
