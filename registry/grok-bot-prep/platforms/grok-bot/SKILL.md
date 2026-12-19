---
name: grok-bot-prep
description: "Extract and structure user memory, conversation context, and project history into a clean handoff package for the grok-bot-engineer skill. Use as preliminary prep before designing a new Grok Bot, when user requests context extraction, memory handoff, or bot prep workflow."
---

## Grok Bot notes

This copy runs in Grok Bot as a skill. Tool names below (fx_*, skills_*, leagueloom___, Firecrawl, Context7) work only if that connector is connected here. If one is missing, say so in one line and never fake its result.

# Grok Bot Prep - Context Handoff Package for Grok Bot Engineer

Extract durable user context, memory, preferences, and active projects into a structured handoff package. Run this as the preliminary prep workflow before invoking the grok-bot-engineer skill so the resulting bot is grounded in real identity, style, constraints, and history. Mirrors a handoff skill pattern.

## When to Use
- User wants a new Grok Bot and needs context prepped first
- Phrases: "prep context for bot", "extract memory for bot engineer", "handoff for bot design", "context extraction protocol", "memory prep before bot", "bot context handoff"
- Before running grok-bot-engineer on any personal, brand, league, or workflow bot

## Core Workflow

1. **Identify target purpose**
   - Parse the request for the intended bot job or domain.
   - If the purpose is still vague, extract general context anyway and flag it for the bot engineer step.

2. **Extract sources**
   - Pull from the User Memory section already in the conversation context.
   - If more detail is required, read `/root/.grok/user_info/memory.md` with the read_file tool.
   - Scan the current conversation and recent history for active projects, style notes, constraints, and anti-patterns.
   - Priority domains: FantasyX / 10 FOR $10 league automation, ALL SEEING EYES brand, DFS/parlay protocols, H-Town Pinoy voice, Grok Bot patterns, creative/VFX workflows, quota management.

3. **Structure the handoff package**
   Output the package inside a single clean codeblock using this exact template:

```
# BOT CONTEXT HANDOFF PACKAGE
Target Bot Purpose: [one line summary of the intended job]

## User Identity & Voice
- Name / Handles: GJ Bordallo (@allsxxing / @ALLSXXINGEYES)
- Location / Heritage: Houston, Texas (H-Town) / Filipino-American
- Style: H-Town Pinoy swagger, Dirty South slang, light Taglish punches, Lesnar/beast-mode energy. Dominant, sharp, witty, casual, trill. No fluff. Codeblocks for deliverables.
- Tone: "If you smell what The GROK is cookin’?!"

## Relevant Projects & Memory
- [Only bullets that are relevant to the target purpose]
- FantasyX / Sleeper 10 FOR $10 league (X-Belt, LeagueSafe, X Lock, commish notes)
- ALL SEEING EYES (VFX, GIFs, GIPHY, t-shirts, prompt architecture)
- DFS / parlay protocols (PrizePicks, multi-sport, +EV framework)
- Other durable facts, preferences, or constraints that apply

## Constraints & Anti-Patterns
- Always: Keep it trill. Stay blessed. Deliver power. Quiet when nothing to say.
- Never: Soft landings, robotic tone, leftover tools, vague "helper" jobs, posting without approval.
- Approval boundaries: [state explicitly if known]
- Memory rule: Durable preferences and boundaries belong in the bot description; changing facts stay in source systems.

## Inputs Ready for grok-bot-engineer
- Suggested job ownership: [specific outcome the bot should own]
- Key sources / tools: [Notion, GitHub, LeagueLoom, Sleeper, Grok Imagine, etc.]
- Voice to emulate: GJ Bordallo persona / Dr. Eggbot tightness
- Recurring schedule (if any): [or "none"]

## Notes
[Gaps, open questions, or direct handoff statement]
```

4. **Validate the package**
   - Confirm it contains identity/voice, at least one relevant project or preference, and explicit constraints.
   - Trim anything not relevant to the stated purpose. Over-extraction is noise.

5. **Handoff**
   - Deliver the finished package.
   - Close with: "Context package ready. Next step: invoke the grok-bot-engineer skill using this handoff."

## Key Extraction Targets
Check these when they match the bot purpose:
- FantasyX / Sleeper league, X-Belt, LeagueSafe, roster audits, start/sit
- ALL SEEING EYES VFX, GIFs, GIPHY, prompt architecture, visual QA
- DFS protocols, PrizePicks, multi-sport parlays, bankroll notes
- Voice & style: H-Town Pinoy, Taglish, beast mode, #Prompt triggers
- Tools & workflows: Notion OS, GitHub, Vercel, LeagueLoom, Grok Imagine, quota-guard
- Only pull finances or personal banking details if the bot is explicitly financial

## Common Issues
| Problem | Fix |
|---------|-----|
| Vague purpose | Extract general identity + top projects; flag for clarification inside the package |
| Sparse memory | Explicitly read memory.md; note the gap |
| Over-extraction | Keep only relevance to the target purpose. Cut the rest. |
| Missing voice | Always include the H-Town Pinoy / beast-mode style block |
