// Marketplace listing copy for the Skills MCP. serverInfo, the server instructions and the landing
// page metadata all read from here, so one edit changes what every connecting app sees.
// The skill count is left out on purpose: skills_onboard and skills_status report it live.
export const LISTING = {
  title: "⚡@allsxxing (Skills)",
  short:
    "The ALL SEEING EYES skill registry. One source of truth for every skill @allsxxing runs across Grok Bot, Gemini Agents, Muse, Dots, Claude and more.",
  icon: "https://skills.allsxxing.com/brand/xx-circle.gif",
  website: "https://skills.allsxxing.com",
  tagline: "ALL SEEING. ALL SYNCED.",
  version: "1.5.0",
} as const;
