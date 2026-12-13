---
name: handoff-push
description: "Leaves a Markdown handoff in GJ's private super brain so any other agent (Claude Duet, Grok, Grok Bot, Gemini, Muse) can pick it up with no pasting or re-briefing. Use when GJ says hand this off, save this for Grok or Muse, push to the super brain, or at the end of work another agent should continue. Triggers on /handoff, /handoff push, hand off, super brain."
---

## Grok Bot notes

This copy runs in Grok Bot. Agent name is `grok-bot`. The handoff tools come from the keyed `allsxxing-skills` connector. If it is not connected, use the URL section at the end.

# Handoff Push

Writes one self-contained Markdown file to GJ's private handoff repo (allsxxing/handoffs on GitHub, never the public skills repo) through the All Seeing MCP (`allsxxing-skills`, keyed connection). Other agents read it with `handoff_fetch`.

## Steps
1. Build the Markdown. It must stand alone: the reader has none of this conversation. Open with a 3-line header: what it is, status (done / planned / blocked), and what the next agent should do. Then the content. No em dashes.
2. Call `handoff_push` with:
   - `title`: short, e.g. "Dos Mas Deliverables". The server names the file FileName_MMDDYY.md.
   - `markdown`: the full file.
   - `brand`: allsxxing (ALL SEEING EYES), bardosmas (Dos Mas), mrchmrkt, trillipino, or general.
   - `agent`: grok-bot.
   - `tags`: optional, e.g. ["deliverables","status"].
3. Reply with the saved path (handoffs/YYYY-MM-DD/brand/FileName_MMDDYY.md) and the one-line fetch instruction for the next agent. Nothing else.

## Rules
- One topic per handoff; split anything over about 500 KB.
- Never put passwords, API keys, card or account numbers, or sign-in codes in a handoff.
- Executed vs planned must be explicit. Never present a plan as done.
- If `handoff_push` is missing, use the plain URL section below. Only if that is not possible either, tell GJ in one line that pushing needs the keyed connector URL.

## No MCP tools in this app
Use the plain URL with the same key GJ uses on his keyed connector:
- Fetch: GET https://skills.allsxxing.com/api/handoffs?date=today (add &brand=bardosmas, &list=1, &format=json as needed) with header `Authorization: Bearer <key>`. Returns one Markdown document.
- Push: POST https://skills.allsxxing.com/api/handoffs with the same header and JSON {"title","markdown","brand","agent","tags"}.
- If this app can only open a URL with no headers, `?key=<key>` works but shows the key wherever the URL is shown, so use it only inside a private app setting, never in chat or a shared doc.
