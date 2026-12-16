<div align="center">

<img src="https://skills.allsxxing.com/brand/xx-circle.gif" alt="ALL SEEING EYES XX logo" width="180" />

# ⚡@allsxxing (Skills)

**ALL SEEING EYES skill registry**

One registry for every skill, on every AI app.

[![MCP](https://img.shields.io/badge/MCP-skills.allsxxing.com-000000?style=for-the-badge&logo=modelcontextprotocol&logoColor=white)](https://skills.allsxxing.com/api/mcp)
[![Skills](https://img.shields.io/badge/skills-33-FFD500?style=for-the-badge&logoColor=black)](./registry/STATUS.md)
[![Health](https://img.shields.io/badge/server-health-00C853?style=for-the-badge&logoColor=white)](https://skills.allsxxing.com/api/health)
[![ALL SEEING](https://img.shields.io/badge/ALL_SEEING-ALL_SYNCED-FF2E88?style=for-the-badge&logoColor=white)](https://skills.allsxxing.com/)

[Live registry](https://skills.allsxxing.com/) ·
[Connect an app](#connect) ·
[Tools](#tools) ·
[Skill categories](#skill-categories) ·
[Live status](./registry/STATUS.md)

</div>

---

## What this is

⚡@allsxxing (Skills) is the skill registry behind **ALL SEEING EYES** ([@allsxxingeyes](https://instagram.com/allsxxingeyes)), the creative studio of GJ Bordallo ([@allsxxing](https://instagram.com/allsxxing)).

One source of truth for every skill, protocol, Gem, Project, GPT, and Space GJ runs across Claude, Grok, Gemini, ChatGPT, Perplexity, Muse, Dots, and any MCP client. Every agent runs the same playbook, in its own native format.

| | |
| --- | --- |
| **Live site** | [skills.allsxxing.com](https://skills.allsxxing.com/) |
| **MCP endpoint** | `https://skills.allsxxing.com/api/mcp` |
| **ChatGPT endpoint** | `https://skills.allsxxing.com/api/chatgpt` |
| **Server health** | [skills.allsxxing.com/api/health](https://skills.allsxxing.com/api/health) |
| **Registry** | [`registry/`](./registry) |
| **Live status** | [`registry/STATUS.md`](./registry/STATUS.md) |
| **How it works** | [`registry/README.md`](./registry/README.md) |

> **ALL SEEING. ALL SYNCED.**

## Why it exists

Personal agents multiply fast. Skills do not stay in sync on their own.

This registry fixes that:

- **Self-onboarding:** each connected agent learns what it is, what the registry holds, and what it is missing
- **Weekly auto-sync:** every agent schedules its own check-in and pulls what changed
- **Drift dashboard:** see which agents are current and which are behind
- **Skill porting:** rewrite any skill in the connecting app's native format
- **Private by design:** personal and retired skills are redacted and never served

```mermaid
flowchart LR
    A["registry/<br/>canonical skills"] --> B["skills.allsxxing.com<br/>MCP server"]
    B --> C["Claude"]
    B --> D["Grok / Grok Bot"]
    B --> E["Gemini"]
    B --> F["ChatGPT"]
    B --> G["Perplexity"]
    B --> H["Muse / Dots"]
    C -. "check-in + sync" .-> B
    D -. "check-in + sync" .-> B
    E -. "check-in + sync" .-> B
```

## Connect

Add a custom connector, sometimes called an MCP server, in your AI app and paste the endpoint for that app.

| App | Endpoint | Notes |
| --- | --- | --- |
| Claude, Grok, Gemini, Perplexity, Muse, Dots | `https://skills.allsxxing.com/api/mcp` | Streamable HTTP, no sign-in for reading |
| ChatGPT | `https://skills.allsxxing.com/api/chatgpt` | Uses ChatGPT `search` and `fetch` tools |
| App does not identify itself | add `?platform=grok` | Replace `grok` with the platform name |

<details>
<summary><strong>Where the setting lives, app by app</strong></summary>

- **Claude:** Settings, Connectors, Add custom connector. Name it `allsxxing Skills`, leave Authentication on **No sign-in**, transport Streamable HTTP.
- **Grok:** Settings, Connect Apps, Add MCP Server. Paste the MCP endpoint as the Server URL.
- **Gemini, Perplexity, ChatGPT, Muse, Dots:** look for Connectors, Apps, or MCP in settings. Choose Streamable HTTP if asked.

If an app refuses to connect, open the [health endpoint](https://skills.allsxxing.com/api/health) first. If it answers, the server is fine and the problem is the app's connector form.

</details>

<details>
<summary><strong>Authentication and saving skills</strong></summary>

Reading is open. Saving needs a write key and handoffs need a handoff or write key. GJ issues both; see [mcp/KEYS.md](mcp/KEYS.md).

Preferred: send the key as an `Authorization: Bearer <key>` request header. `X-Skills-Key: <key>` and `X-API-Key: <key>` also work for connector UIs that reserve the Authorization field.

Never put a real write key in a public README, issue, screenshot, or shared connector URL.

OAuth is not implemented, so clients correctly detect **No sign-in** for read access.

</details>

### For AI agents

Give an agent only `https://skills.allsxxing.com/` and it can find everything:

| URL | What it returns |
| --- | --- |
| [`/llms.txt`](https://skills.allsxxing.com/llms.txt) | Plain-text connect guide, tool tiers and key instructions |
| [`/.well-known/mcp.json`](https://skills.allsxxing.com/.well-known/mcp.json) | MCP server card (JSON). Also at `/.well-known/mcp` and `/.well-known/mcp/server-card.json` |
| `GET /api/mcp` | The same guide when opened without `Accept: text/event-stream` (JSON with `?format=json`) |
| `/` | A hidden "For AI agents" block plus the card as `<script id="mcp-server-card">`, and `Link: rel="describedby"` headers |

Keys: reading needs none. A handoff key unlocks `handoff_*`; a write key also unlocks `skills_submit`, `skills_sync_platform` and `skills_manage`. Only GJ issues keys. Agents ask him, or email connect@allsxxing.com. Issuing and revoking: [mcp/KEYS.md](mcp/KEYS.md).

### First run

Most apps read the server instructions and start onboarding themselves. If yours does not, ask it to:

1. Call `skills_onboard` and report how many skills exist, what this app is behind on, and whether the connection can save.
2. List every custom skill, Gem, Project, GPT, Space, or saved instruction set it already holds.
3. Stop and wait for GJ's go before syncing anything back.

## Tools

| Tool | Does |
| --- | --- |
| `skills_onboard` | First run: which app this is, what it is missing, what to sync |
| `skills_list` | List skills in the registry |
| `skills_get` | Load one skill into the conversation, auto-adapted when it was built for another platform |
| `skills_status` | What is behind, missing, or waiting to land |
| `skills_checkin` | Record an agent check-in and pull changes |
| `skills_port_task` | Rewrite a skill in the connecting app's native format |
| `skills_submit` | Save a new or edited skill back to the registry (write key) |
| `skills_sync_platform` | Push every skill an app holds into the registry (write key) |
| `skills_manage` | Omit, re-include, file, set the built-for platform of, or redact a skill (write key) |
| `handoff_push`, `handoff_fetch`, `handoff_delete` | Private agent-to-agent handoffs (handoff or write key) |

### Built-for labels and auto-adaptation

Every skill carries the platform it is optimized for (`optimized_for` in `skill.json`, defaulting to its canonical platform). The homepage groups and filters skills by it. When an agent fetches a skill built for another platform, `skills_get` adds an `ADAPT BEFORE USE` preamble generated from both platforms' format rules (`mcp/src/lib/platforms.ts`), so a Gemini skill works in Muse, Dots, ChatGPT or Claude with no stored port. `compatible_with` lists platforms that run a skill as-is, and `"adapt": "off"` turns adaptation off for one skill. Set them with `python tools/registry.py optimize <skill> <platform> [--compatible a,b] [--adapt auto|off]` or `skills_manage` action `optimize`. Adaptations are never submitted to the registry. For a permanent copy, an agent calls `skills_port_task` (a read-only brief), writes the port, and saves it with `skills_submit` (write key).

Apps that support MCP prompts also get slash commands: `/skills-onboard`, `/skills-status`, `/skills-sync`, `/skills-get`, and `/skills-port`.

## Skill categories

33 skills served from the Dec 16, 2026 registry build. Live count and per-platform drift live in [`registry/STATUS.md`](./registry/STATUS.md).

| Category | Inside |
| --- | --- |
| **Bar Dos Más / DOS MAS** | Pitch, agent, and all-purpose Bar Dos Más skills |
| **FantasyX football** | Fantasy expert, league tone, and FantasyX workflows |
| **DFS and player props** | Parlay and props playbooks |
| **Dev workflow** | ASE brainstorming, debugging, parallel agents, TDD, verify, writing plans and skills |
| **Registry and handoffs** | Handoff fetch/push and skill sync |
| **Creative and prompts** | GIFs, prompt engineering, fresh ideas, Trillipino |
| **Knowledge base agents** | Research and knowledge workflows |
| **Brand and business** | ALL SEEING EYES brand, business, and agent operations |

Browse the canonical files in [`registry/`](./registry).

## Listing copy

For MCP marketplaces and connector directories:

| | |
| --- | --- |
| **Title** | ⚡@allsxxing (Skills) |
| **Icon** | https://skills.allsxxing.com/brand/xx-circle.gif |
| **Server URL** | https://skills.allsxxing.com/api/mcp |
| **Short description** | The ALL SEEING EYES skill registry. One source of truth for every skill @allsxxing runs across Grok Bot, Gemini Agents, Muse, Dots, Claude and more. |

## Repo map

| Path | What lives there |
| --- | --- |
| [`registry/`](./registry) | Canonical skills and live status |
| [`mcp/`](./mcp) | MCP server served at skills.allsxxing.com |
| [`skills/`](./skills) | Agent Skills examples and reference material |
| [`spec/`](./spec) | Agent Skills specification |
| [`template/`](./template) | Skill template |

## Credit

Built on the Agent Skills standard. See [agentskills.io](http://agentskills.io) and Anthropic's skills documentation for the underlying format. The registry, server, brand, and served skills here are ALL SEEING EYES.

---

<div align="center">

<img src="https://skills.allsxxing.com/brand/htown.gif" alt="HTOWN" width="140" />

**⚡@allsxxing · ALL SEEING EYES · Houston, Texas**

[skills.allsxxing.com](https://skills.allsxxing.com/) ·
[allsxxing.com](https://www.allsxxing.com/) ·
[@allsxxingeyes](https://instagram.com/allsxxingeyes) ·
[@allsxxing](https://instagram.com/allsxxing)

</div>
