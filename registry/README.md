# ALL SEEING EYES Skill Registry

One home for every skill GJ (@allsxxing) runs, tracked per AI app. Each skill keeps a Claude, Gemini, Grok, Grok Bot, ChatGPT (and any newly connected app) copy side by side, with versions, so drift between apps is visible and fixable.

Perplexity is retired (2026-12-23): it is never ported to, synced or reported. Old `platforms/perplexity` files are kept but not served.

Live dashboard: [STATUS.md](STATUS.md)

## The MCP connector

The registry is served as an MCP server from `mcp/` (Next.js, deployed on Vercel with Root Directory set to `mcp`):

```
https://skills.allsxxing.com/api/mcp            read-only
https://skills.allsxxing.com/api/mcp?key=...    read + save
```

| Tool | What it does |
|---|---|
| `skills_list` | Every skill and each app's copy state |
| `skills_get` | One skill's files for the calling app; with no copy for it, the built-for copy plus an adaptation preamble |
| `skills_status` | Port queue, pending saves, connected apps |
| `skills_port_task` | Brief to tailor the canonical copy to an app's format |
| `skills_whoami` | Which app is connected and what it is missing |
| `skills_onboard` | First-run report, plus the exact weekly routine this app should create for itself |
| `skills_checkin` | Weekly sync: what changed since this app's last check-in, what to delete, and records the check-in |
| `skills_manage` | Omit, re-include, categorize, set built-for platform or redact a skill, on GJ's word (key required) |
| `skills_submit` | Save a new or updated skill (key required) |
| `skills_sync_platform` | Push every skill an app holds in one call (key required) |
| `handoff_push` | Save a Markdown handoff for other agents to the private Vercel Blob store (key required) |
| `handoff_fetch` | Read the handoffs other agents left, today's by default (key required) |
| `handoff_delete` | Delete one handoff by path (key required) |

Any app that connects is detected from its client name and gets its own column automatically.

## How changes flow

1. An app saves a skill through `skills_submit` or `skills_sync_platform`. It is queued in Vercel Blob.
2. The `Skill Intake` Action runs on a schedule (GitHub fires it every few hours) and on every push to main, commits queued skills into `registry/<skill>/platforms/<app>/`, versions them, and records their ids in `applied.json` (which prunes the queue).
3. The `Skill Registry` Action and the intake run rebuild `STATUS.md`, `index.json`, `bundle.json`, and the Claude Code plugin in `dist/claude/`.
4. Vercel redeploys on every push; reads also pull `bundle.json` live from `main`, so every app sees changes within a minute.

## Weekly sync

Every app or agent that connects runs `skills_onboard`, which hands it a routine to create with its own scheduler
(Claude routine, Gemini scheduled action, Grok Task, ChatGPT Task, or cron for Grok Bot and Muse).
The routine calls `skills_checkin` once a week. Check-ins are logged per client in Supabase `skill_syncs`, and
`skills_status` shows each client's last check-in; no check-in for 8 days shows as behind. Setup: apply
`supabase/migrations/20261215200000_skill_syncs.sql` to the queue's Supabase project first; until then check-ins
answer but are not stored. Agents without MCP at
run time use `GET /api/checkin?client=<id>&held=<names>`.

## Built for and auto-adaptation

- `"optimized_for"` in `skill.json`: the platform the skill is written and tuned for. Defaults to the canonical platform, so it only needs setting when the two differ.
- `"compatible_with"`: platforms that run the stored copy as-is. `"adapt": "off"`: never add an adaptation preamble.
- `skills_get` from an agent with no copy of its own returns the built-for copy and, unless one of the above says otherwise, an `ADAPT BEFORE USE` preamble built from both platforms' specs in `mcp/src/lib/platforms.ts`. Nothing is submitted; a permanent copy is `skills_port_task`, then the agent writes the port and saves it with `skills_submit`.
- `python tools/registry.py optimize <skill> [platform] [--compatible a,b] [--adapt auto|off]`, or `skills_manage` action `optimize`.

## Required connectors

- `registry/connectors.json` is the catalog: each connector's label, the tool names or prefixes that show an agent has it (Firecrawl tools are `firecrawl_*`), setup and fallback text.
- `"requires_connectors": ["firecrawl"]` in a skill's `skill.json` declares what it needs. Set it with `python tools/registry.py requires <skill> firecrawl` (no ids clears it). An id missing from the catalog fails `status --check`.
- `skills_get` opens such a skill with a REQUIRED CONNECTORS block. `skills_onboard` lists every skill that needs one, and `skills_checkin` returns `required_connectors` for the skills the app holds. All three take an optional `connectors` list (connector ids or tool names); with it they say exactly which ones this app lacks, without it they tell the agent what to look for. `GET /api/checkin?connectors=firecrawl` does the same over HTTP.
- Today: dfs-parlaypro and dfs-protocol require Firecrawl. The planned firecrawl-sports-scout will declare it when it lands.

## Omitted, redacted and categories

- Omitted: `"sync": "omitted"` in a skill's `skill.json`. The files stay in the repo; no app, sync or plugin gets them.
  `python tools/registry.py omit <skill> --note TEXT` / `include <skill>`.
- Redacted: `python tools/registry.py redact <skill> --reason TEXT` deletes the folder. `redacted.json` keeps only a
  SHA-256 of the name (the `--reason` text is committed in plain text, so keep it generic), so intake refuses a re-submission and `skills_checkin` tells apps to delete their copy.
  Git history still holds anything that was ever committed.
- Categories: `"category"` in `skill.json`, defined in `categories.json`. `python tools/registry.py category <skill> <slug>`.
  A skill whose only or canonical copy is Grok Bot files under `grok-bot` by default.

## Layout

```
registry/<skill>/
  skill.json                      versions, dates, hashes, changelog
  platforms/claude/SKILL.md
  platforms/gemini/GEM.md
  platforms/grok/PROJECT.md
  platforms/grok-bot/SKILL.md
  platforms/chatgpt/GPT.md
  platforms/<any-new-app>/...
```

`platforms/grok/PROJECT.md` is a grok.com Project (`## Project name`, `## Custom instructions`). `platforms/grok-bot/SKILL.md` is a Grok Bot skill: YAML frontmatter with `name` and `description` (the description says when to use it), a markdown body, and optional helper files beside `SKILL.md`.

`canonical` in `skill.json` points at the newest, most complete copy. Other copies are graded against it: current, behind, missing, or edited-not-bumped (CI fails on the last one).

## Claude Code

```
/plugin marketplace add allsxxing/skills
/plugin install all-seeing-eyes@anthropic-agent-skills
```

## CLI

```
python tools/registry.py status [--check]
python tools/registry.py import <skill> <platform> <folder> [--note TEXT] [--canonical] [--version X.Y.Z]
python tools/registry.py bump <skill> <platform> [--note TEXT] [--minor|--major] [--canonical]
python tools/registry.py ingest <queue.json>
python tools/registry.py fill-hashes [--base REF]
```

## Connecting an app

| URL | Use it for |
| --- | --- |
| `https://skills.allsxxing.com/api/mcp` | Any app. Read-only. |
| `https://skills.allsxxing.com/api/mcp?key=<key>` | Same, and the app can save skills back. |
| `https://skills.allsxxing.com/api/mcp/k/<key>` | Apps that drop or mangle a `?key=` query string. |
| `https://skills.allsxxing.com/api/chatgpt` | ChatGPT. Adds the `search` and `fetch` tools its connectors require. |
| `https://skills.allsxxing.com/api/sse` | Deprecated HTTP+SSE transport. Needs `REDIS_URL` on the deployment; returns 503 explaining that when it is unset. |
| `https://skills.allsxxing.com/api/handoffs` | Plain HTTP read/write of handoffs for apps without MCP tools. Key required. |
| `https://skills.allsxxing.com/api/health` | Plain status page. Check it first when an app will not connect. |
| `…/api/mcp?platform=grok` | Pin the platform when an app's user-agent does not say which app it is. Combines with a key. |

On connect, the server hands the app a first-run instruction: call `skills_onboard`, report what this app
is missing, and wait for GJ before pushing anything up. Apps that support MCP prompts also show
`/skills-onboard`, `/skills-status`, `/skills-sync`, `/skills-get` and `/skills-port` in their own menu.

Saves trigger the Skill Intake workflow through `repository_dispatch` and land in about a minute, as long
as `SKILLS_DISPATCH_TOKEN` is set on the Vercel project. Without it they wait for the schedule.
