# Platform-Specific Prompt Notes

Docs last verified 2026-12-19 CT. Re-verify UI paths with official docs before relying on them (see Live Docs Verification Rule in SKILL.md).

## Meta Muse (Meta AI)

Where things live (per Meta Help, "How to manage your Muse data"):
- **Soul.md**: who Muse is, including core truths, boundaries, and personality. Edit: Assistant icon > Identity > Soul. Put standing behavior rules, tone, and decision rules here, appended at the bottom so Meta's starter core truths stay intact.
- **Memory.md**: memories Muse saves to personalize responses. Edit: Assistant icon > Identity > Memory. Put durable facts about GJ (timezone, devices, stack, routing) here, not style rules.
- **Identity.md**: Muse's name, creature, vibe, tagline. Edit: Assistant icon > Identity > Edit. Do not put rules here.
- **Skills**: built-in and developed by Meta; nothing to install or paste. They trigger automatically; skill runs are visible in Muse's Activity log.
- **Mac app Settings** (Command + comma): Computer use > Blocked apps; file system access per app; Permissions approval gate.
- Alternative: Muse can also save preferences when told in chat ("Save these to my personality and memories"). Prefer direct file edits when GJ wants exact placement.

Prompting notes:
- Write append blocks as short markdown lists under a clear heading, stamped with the provenance header.
- Tell the destination to append, not replace, and to keep the existing text.
- Muse is designed to ask before important actions; keep approval gates for sends, deletes, and purchases.

Official docs:
- Manage your Muse data (Soul.md, Memory.md, Identity.md): https://www.meta.com/help/superintelligence/2225571704857152/
- Customize Muse's personality and memories: https://www.meta.com/help/superintelligence/995796179982326/
- How Muse works with skills: https://www.meta.com/help/superintelligence/2797651547267109/
- How Muse works with your Mac: https://www.meta.com/help/superintelligence/1126304576638594/

## Claude (chat and Projects)

- Excels with XML-tagged sections: <role>, <task>, <constraints>, <output_format>.
- Prefers detailed, explicit instructions and long coherent context.
- Strong at following complex multi-step and constraint rules.
- Project instructions apply to every chat in that project.
- Docs: https://support.claude.com/en/articles/9517075-what-are-projects

## Claude Duet

- Messaging-style proactive agent inside Claude; shares Claude's memory, skills, and connectors. Separate channels can be started for topics and share the same memory.
- GJ's usage: AI_agents group with a Muse channel (#Muse) and a Grok channel (#Grok). Address the channel by name and state which agent should act.
- Asks before important actions such as sending email or paying. Supports reminders and routines.
- Prompts for Duet: goal, connected apps to use, what to draft vs. what needs approval, and the reply format.
- Handoffs between agents go through the allsxxing Skills MCP handoff store (handoff_push / handoff_fetch).
- Docs: https://support.claude.com/en/articles/17631495-get-started-with-claude-duet

## Claude Code

- CLAUDE.md files give persistent instructions (project, user ~/.claude/CLAUDE.md, or org scope); AGENTS.md can be read in place of CLAUDE.md. They are context, not enforced configuration.
- Settings live in settings.json (user ~/.claude/settings.json, project .claude/settings.json, local .claude/settings.local.json) with documented precedence.
- MCP servers connect via the documented MCP setup.
- GJ rule: do not use Claude Code by default; only when GJ names it or asks for code work.
- Docs: https://code.claude.com/docs/en/memory , https://code.claude.com/docs/en/settings , https://code.claude.com/docs/en/mcp

## Grok

- Strong real-time and X awareness when relevant.
- Responds well to direct, high-agency, witty, or irreverent framing.
- Use clear structure; Grok handles long context well.
- For creative/meme/DFS tasks, lean into swagger and precision.
- API best practices: https://docs.x.ai/developers/model-capabilities/text/best-practices

## Grok Bot

- Each bot has an agent profile (name, description), skills, memory, and routines (scheduled or event-driven).
- Cloud agents handle repo/PR work; GJ's standing rule is to merge PRs once checks are green.
- Shared skills come from the allsxxing Skills MCP (skills_get, skills_submit, skills_list); handoffs via handoff_push / handoff_fetch.
- Prompts for Grok Bot: name the outcome, the allowed tools, the stop conditions (sends, deletes, purchases need approval), and the report format (one or two lines with verification source).

## Gemini and Google AI Studio

- Benefits from research-oriented framing and multi-modal awareness.
- Good with long context and factual grounding instructions.
- Google AI Studio: web workspace to test prompts and models in the Playground, set system instructions and run settings, build apps in Build mode, and manage Gemini API keys.
- Docs: https://aistudio.google.com/docs/ai-studio

## Google Flow (Veo)

- Video from text, frames (start/end frame), ingredients (reference images or video), and characters referenced with @name; the Flow Agent can be turned on in the prompt box.
- Be specific about subject, action, environment, lighting, and style. Put dialogue in quotes for spoken lines with audio.
- Use clean references on plain backgrounds; keep the text prompt consistent with the visual inputs.
- Select aspect ratio, outputs, model, and length before Generate.
- Docs: https://support.google.com/flow/answer/16353334 , Veo prompt guide: https://deepmind.google/models/veo/prompt-guide/ , https://flow.google.com/

## GPT / ChatGPT

- Classic role + task + steps + format works extremely well.
- Explicit structured reasoning still helps on harder tasks.
- JSON mode or clear schema instructions when structured output is needed.
- Custom instructions: Settings > Personalization > Custom instructions. Memory is separate and saved over time.
- Docs: https://help.openai.com/en/articles/8096356-chatgpt-custom-instructions

## Midjourney / Flux / Image models

- Front-load subject and key visual descriptors.
- Separate style, lighting, composition, camera.
- Always consider negatives / what to avoid.
- Use platform parameters natively (--ar, --stylize, --v, --q, etc.).

## SuperWhisper

- Modes process dictation with AI; the Custom preset runs your own instructions from its Custom instructions field.
- Reference dictated content by name in mode instructions: `User Message`, `Application Context`, `Selected Text`, `Clipboard Context`.
- Context awareness checkboxes (Application, Copied text, Selected text) need Pro.
- Voice briefs are often dictated, so prompts that clean up dictation should preserve intent and brand names (ALL SEEING EYES, DOS MÁS, MRCHMRKT).
- Docs: https://superwhisper.com/docs/modes/custom

## Agentic systems (Cursor, custom agents, ReAct)

- Define available tools and when to use them.
- Require explicit reasoning before action.
- Include stop conditions and clarification rules.
- Maintain state / memory instructions if multi-turn.
