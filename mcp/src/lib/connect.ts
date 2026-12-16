// How each of GJ's agents connects to the Skills MCP, which key tier unlocks what, and GJ's referral
// links. One source for the Connect window on the landing page, /llms.txt and the server card, so
// the three never disagree. Menu paths are listed only where the repo or the app's own help docs
// confirm them; anything else says to look for Connectors, Apps or MCP in the app's settings.
// Never put a real key in this file: <key> is a placeholder, and keys are issued only by GJ.
import { LISTING } from "@/lib/listing";

const BASE = LISTING.website;
const MCP = `${BASE}/api/mcp`;

/** Where people and agents ask GJ for a key. */
export const KEY_EMAIL = "connect@allsxxing.com";
/** The key-in-path address. Works in every app, including ones with no header field. */
export const KEYED_URL = `${MCP}/k/<key>`;
export const KEY_HEADER = "Authorization: Bearer <key>";

export interface Referral {
  /** Avatar art id, drawn in Desktop.tsx. Original pixel art, not the company's logo. */
  avatar: "grok-bot" | "muse";
  agent: string;
  href: string;
  cta: string;
  code?: string;
  /** Second link, such as a share page. */
  extra?: { href: string; label: string };
}

export const REFERRALS: Record<"grok-bot" | "muse", Referral> = {
  "grok-bot": {
    avatar: "grok-bot",
    agent: "Grok Bot",
    href: "https://grok.com/refer/bot?code=2N7SYMD39QWC",
    cta: "Join Grok Bot with GJ's invite",
  },
  muse: {
    avatar: "muse",
    agent: "Muse",
    href: "https://muse.ai/join",
    cta: "Join Muse",
    code: "STIOS2",
    extra: { href: "https://muse.ai/share/m/MW5oHia1ld3m", label: "Open GJ's Muse share link" },
  },
};

/** GJ's Grok Bot directory profile: the bots he has published for Grok Bot. */
export const GROKBOTS_URL = "https://grok-bot.directory/u/ALLSXXING";

export interface AgentConnect {
  id: string;
  label: string;
  steps: readonly string[];
  /** Address to paste with no key (read tools). */
  url: string;
  /** Address to paste with a key. */
  keyedUrl: string;
  /** How to add a key in this app. */
  key: string;
  note?: string;
  referral?: Referral;
  /** Listed under the AI+ tab instead of as its own top tab. */
  group?: "ai-plus";
}

const GENERIC = (name: string) =>
  [
    `Open ${name}'s settings and find Connectors, Apps or MCP.`,
    "Add a remote MCP server. If it asks for a transport, pick Streamable HTTP.",
    "Name it allsxxing Skills and paste the address below.",
    "No sign-in. Save it.",
  ] as const;

const PATH_KEY = "No header field? Paste the key-in-path address instead of the plain one.";

export const AGENTS: readonly AgentConnect[] = [
  {
    id: "claude",
    label: "Claude",
    steps: [
      "Open Settings, then Connectors.",
      "Choose Add custom connector.",
      "Name it allsxxing Skills and paste the address below. Leave Authentication on no sign-in.",
      "Save, then turn the connector on in a chat.",
    ],
    url: MCP,
    keyedUrl: KEYED_URL,
    key: "Paste the key-in-path address instead of the plain one.",
  },
  {
    id: "grok",
    label: "Grok",
    steps: [
      "Open Settings, then Connect Apps.",
      "Choose Add MCP Server.",
      "Name it allsxxing Skills and paste the address below into Server URL.",
      "Choose Add MCP.",
    ],
    url: MCP,
    keyedUrl: KEYED_URL,
    key: `Add the header ${KEY_HEADER} under Headers, or paste the key-in-path address.`,
    note: "Grok and Grok Bot share this one connector. Do not add a second one for Grok Bot.",
  },
  {
    id: "gemini",
    label: "Gemini",
    steps: GENERIC("Gemini"),
    url: MCP,
    keyedUrl: KEYED_URL,
    key: PATH_KEY,
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    steps: [
      "On the web, open Plugins.",
      "Choose the + button, then Add custom MCP server.",
      "Name it allsxxing Skills and paste the address below under Connection.",
      "Set Authentication to no sign-in. Never OAuth: this server has none.",
      "Confirm the warning, choose Create as a plugin, then install it. Type @ in a new chat to use it.",
    ],
    url: `${BASE}/api/chatgpt`,
    keyedUrl: `${KEYED_URL}?platform=chatgpt`,
    key: "Paste the key-in-path address instead. It has every skills tool; ChatGPT's search and fetch tools stay on the plain address.",
  },
  {
    id: "muse",
    label: "Muse",
    steps: GENERIC("Muse"),
    url: `${MCP}?platform=muse`,
    keyedUrl: `${KEYED_URL}?platform=muse`,
    key: PATH_KEY,
    note: "Keep ?platform=muse on the end so skills come adapted to Muse.",
    referral: REFERRALS.muse,
  },
  {
    id: "duet",
    label: "Duet",
    group: "ai-plus",
    steps: [
      "In Claude Duet, open Settings, then Plugins (some versions say Connections).",
      "Choose Add custom connector at the bottom.",
      "Name it allsxxing Skills and paste the address below. No sign-in.",
      "On a work account, an owner may need to add it, in the Mac app or on the web.",
    ],
    url: MCP,
    keyedUrl: KEYED_URL,
    key: "Paste the key-in-path address instead of the plain one.",
  },
  {
    id: "grok-bot",
    label: "Grok Bot",
    group: "ai-plus",
    steps: [
      "Grok Bot uses the Grok connector. Add it once on the Grok tab: Settings, then Connect Apps, then Add MCP Server.",
      "Do not add a second connector for Grok Bot.",
      "In Grok Bot, ask it to run skills_whoami to confirm it sees the registry.",
    ],
    url: MCP,
    keyedUrl: KEYED_URL,
    key: `Same key as Grok: the header ${KEY_HEADER}, or the key-in-path address.`,
    referral: REFERRALS["grok-bot"],
  },
  {
    id: "dots",
    label: "Dots",
    group: "ai-plus",
    steps: GENERIC("Dots"),
    url: `${MCP}?platform=dots`,
    keyedUrl: `${KEYED_URL}?platform=dots`,
    key: PATH_KEY,
    note: "Keep ?platform=dots on the end so skills come adapted to Dots.",
  },
  {
    id: "perplexity",
    label: "Perplexity",
    group: "ai-plus",
    steps: [
      "Open Plugins in the sidebar (or Customize, then Connectors).",
      "Choose Add custom, then Connector, then Add MCP connector, then Remote.",
      "Name it allsxxing Skills and paste the address below as MCP Server URL.",
      "Authentication: None. Transport: Streamable HTTP. Then Add.",
    ],
    url: MCP,
    keyedUrl: KEYED_URL,
    key: "Paste the key-in-path address and keep Authentication on None.",
  },
];

/** Registry skills that only work with a key, and the tier each one needs. */
export const KEYED_SKILLS = [
  { name: "handoff-push", tier: "handoff", does: "Leaves a handoff in GJ's private super brain for another agent." },
  { name: "handoff-fetch", tier: "handoff", does: "Pulls today's handoffs from the super brain." },
  { name: "skill-sync", tier: "write", does: "Saves a new or updated skill back to the registry. Reading and status work with no key." },
] as const;

