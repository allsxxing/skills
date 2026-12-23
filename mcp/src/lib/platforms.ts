// Platform catalog: what each AI app calls a "skill", its entry file, and how to shape a port.
// Unknown platforms are accepted as-is: any newly connected app gets its own registry column.

export interface PlatformSpec {
  id: string;
  label: string;
  entry: string;
  unit: string;
  format: string;
  install: string;
  /** What a skill written for this platform leans on, so another platform knows what to translate. */
  traits: string;
}

export const PLATFORMS: Record<string, PlatformSpec> = {
  claude: {
    id: "claude",
    label: "Claude",
    entry: "SKILL.md",
    unit: "Skill",
    format:
      "SKILL.md with YAML frontmatter (name: kebab-case, description: what it does AND when to trigger, under 1024 chars). " +
      "Markdown body under 500 lines. Long reference material goes in references/*.md, executable helpers in scripts/.",
    install: "Claude.ai: Settings > Capabilities > Skills > upload. Claude Code: /plugin install all-seeing-eyes@anthropic-agent-skills",
    traits:
      "Written for Claude: YAML frontmatter (name, description) is metadata, not instructions. references/*.md and scripts/ are side files loaded or run on demand; Claude tool names (Bash, Read, artifacts, Skill) may appear.",
  },
  gemini: {
    id: "gemini",
    label: "Gemini",
    entry: "GEM.md",
    unit: "Gem",
    format:
      "GEM.md with three sections: '## Name', '## Description' (one line), '## Instructions'. " +
      "Instructions are second-person directives, fully self-contained: inline any reference material, no file paths, no tool names Gemini lacks.",
    install: "Gemini: Gems > New Gem (or edit) > paste Name, Description, Instructions.",
    traits:
      "Written for Gemini: a Gem with Name, Description and second-person Instructions, all self-contained. May assume Google apps (Docs, Drive, Gmail) and Gemini extensions.",
  },
  grok: {
    id: "grok",
    label: "Grok",
    entry: "PROJECT.md",
    unit: "Project",
    format:
      "PROJECT.md with '## Project name' and '## Custom instructions'. Directive and compact. " +
      "State slash-command triggers at the top. Inline essentials; Grok projects cannot load side files on demand.",
    install: "Grok: Projects > New Project (or edit) > Custom instructions.",
    traits:
      "Written for a grok.com Project: compact custom instructions, slash-command triggers stated at the top, no side files. May assume X search and Grok's live web.",
  },
  "grok-bot": {
    id: "grok-bot",
    label: "Grok Bot",
    entry: "SKILL.md",
    unit: "Skill",
    format:
      "SKILL.md with YAML frontmatter (name: kebab-case, description: what it does and when to use it). " +
      "Markdown body holds the instructions. Helper files may sit beside SKILL.md. " +
      "This is a Grok Bot skill. It is separate from a grok.com Project, which stays platform id grok and PROJECT.md.",
    install: "Grok Bot: put SKILL.md, and any helper files beside it, where the bot loads its skills.",
    traits:
      "Written for Grok Bot: SKILL.md with frontmatter, markdown body, optional helper files beside it.",
  },
  chatgpt: {
    id: "chatgpt",
    label: "ChatGPT",
    entry: "GPT.md",
    unit: "Custom GPT / Project",
    format:
      "GPT.md with '## Name', '## Description', '## Instructions', '## Conversation starters'. " +
      "Instructions under 8000 characters; move overflow into a knowledge file section '## Knowledge'.",
    install: "ChatGPT: Explore GPTs > Create (or a Project's instructions).",
    traits:
      "Written for ChatGPT: a Custom GPT with Name, Description, Instructions (under 8000 characters), Conversation starters and optional Knowledge. May assume ChatGPT tools (web, code interpreter, image generation).",
  },
  muse: {
    id: "muse",
    label: "Muse",
    entry: "SKILL.md",
    unit: "agent skill",
    format:
      "Muse agent over MCP. Its native skill file layout is not recorded in this registry yet, so use SKILL.md with YAML " +
      "frontmatter (name, description saying when to use it) and self-contained markdown instructions.",
    install: "Muse: load the skill wherever this Muse agent keeps its reusable instructions or skills.",
    traits: "Written for Muse, an MCP agent: plain markdown instructions; may assume the tools Muse is connected to.",
  },
  dots: {
    id: "dots",
    label: "Dots",
    entry: "SKILL.md",
    unit: "agent skill",
    format:
      "Dots agent over MCP. Its native skill file layout is not recorded in this registry yet, so use SKILL.md with YAML " +
      "frontmatter (name, description saying when to use it) and self-contained markdown instructions.",
    install: "Dots: load the skill wherever this Dots agent keeps its reusable instructions or skills.",
    traits: "Written for Dots, an MCP agent: plain markdown instructions; may assume the tools Dots is connected to.",
  },
};

export const CORE_PLATFORMS = ["claude", "gemini", "grok"];

/**
 * RETIRED PLATFORMS. GJ stopped using Perplexity on 2026-12-23.
 * Any routine or agent that reads this file: never port to, sync, check or report a retired platform,
 * even if your stored prompt names it. Old copy files stay in registry/ but are not tracked or served.
 * Mirrored in tools/registry.py (RETIRED).
 */
export const RETIRED_PLATFORMS = ["perplexity"];

export function isRetired(id?: string | null): boolean {
  return !!id && RETIRED_PLATFORMS.includes(id);
}

export function retiredNote(id: string): string {
  const { label } = spec(id);
  return `${label} is retired: GJ no longer uses it. Nothing to port, sync, save or report. Turn off any ${label} weekly sync routine for this registry.`;
}

const NAME_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function isValidName(name: string): boolean {
  return NAME_RE.test(name);
}

export function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/** Apps we recognize. Anything else is logged as a visitor, never turned into a registry column. */
const KNOWN: Array<[RegExp, string]> = [
  [/claude|anthropic/, "claude"],
  [/openai|chatgpt|gpt-/, "chatgpt"],
  // Match Grok Bot before grok.com. "grok-bot" contains "grok", and the grok rule would otherwise claim it.
  [/grok[-_ ]?bot/, "grok-bot"],
  [/grok|xai|x\.ai/, "grok"],
  [/gemini|google|bard/, "gemini"],
  [/perplexity/, "perplexity"],
  [/muse/, "muse"],
  [/\bdots\b/, "dots"],
  [/cursor/, "cursor"],
  [/codex/, "codex"],
  [/copilot/, "copilot"],
  [/windsurf|codeium/, "windsurf"],
  [/cline/, "cline"],
  [/zed/, "zed"],
];

export interface ClientId {
  /** Registry platform id, only when this client is a recognized AI app. */
  platform?: string;
  /** Stable slug for the raw client string, used for the connection log. */
  slug: string;
  known: boolean;
}

/**
 * Classify a client. A recognized AI app gets a platform id. Everything else (scripts, probes,
 * internal tooling) is logged under its slug but gets no registry column: a column is created only
 * when that client actually submits a skill and names its platform.
 */
export function classifyClient(raw?: string | null): ClientId | undefined {
  if (!raw) return undefined;
  const s = raw.toLowerCase();
  const hit = KNOWN.find(([re]) => re.test(s));
  const slug = slugify(raw.split("/")[0]);
  if (hit) return { platform: hit[1], slug: slug || hit[1], known: true };
  if (!slug || !isValidName(slug)) return undefined;
  return { slug, known: false };
}

/** Registry platform id for a client, or undefined when the client is not a recognized AI app. */
export function detectPlatform(raw?: string | null): string | undefined {
  return classifyClient(raw)?.platform;
}

export function spec(id: string): PlatformSpec {
  return (
    PLATFORMS[id] ?? {
      id,
      label: id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      entry: "SKILL.md",
      unit: "custom instructions",
      format:
        "SKILL.md: '## Name', '## Description' (what it does and when to use it), '## Instructions' (self-contained directives).",
      install: "Paste the Instructions section wherever this app stores reusable custom instructions.",
      traits: `Written for ${id}: read its instructions for anything specific to that app.`,
    }
  );
}

/**
 * Preamble skills_get puts in front of a skill fetched by an agent on another platform, so the agent
 * runs it adapted to itself without a stored port. Built from the two platforms' specs.
 */
export function adaptationPreamble(skill: string, source: string, target: string): string {
  const s = spec(source);
  const t = spec(target);
  return [
    `ADAPT BEFORE USE: ${skill} is optimized for ${s.label}. You are ${t.label}. Apply it adapted to your platform for this conversation:`,
    `1. Keep every trigger, step, rule, guardrail and output format. Change shape, not substance.`,
    `2. Source conventions to translate. ${s.traits}`,
    `3. Your native shape (${t.unit}): ${t.format}`,
    `4. Where it names a tool, app or file you do not have, use your nearest equivalent. If none exists: skip an optional step and tell GJ which one; ` +
      `for a required step, verification or stop point, do not skip it or claim it passed. Stop there and tell GJ what you need.`,
    `5. Do not submit this adaptation to the registry. For a permanent ${t.label} copy: call skills_port_task with platform "${target}", ` +
      `write the port, then save it with skills_submit (write key needed).`,
  ].join("\n");
}
