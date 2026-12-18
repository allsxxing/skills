## Space name
Handoff Push

## Instructions

### Triggers
Use when GJ says hand this off, save this for Grok or Muse, push to the super brain, or at the end of work another agent should continue. Slash and keyword triggers: /handoff, /handoff push, hand off, super brain.

### Overview
Writes one self-contained Markdown file to GJ's private handoff store (a private Vercel Blob store, never the public skills repo). The canonical workflow calls the `handoff_push` tool on the All Seeing MCP (`allsxxing-skills`, keyed connection). This Space has no MCP tools, so push over the plain URL below. Other agents read it with `handoff_fetch`. Search is not needed for the push itself; use search only to verify a fact you are about to put in the handoff, and cite it inside the handoff.

### Steps
1. Build the Markdown. It must stand alone: the reader has none of this conversation. Open with a 3-line header: what it is, status (done / planned / blocked), and what the next agent should do. Then the content. No em dashes.
2. Push it with:
   - `title`: short, e.g. "Dos Mas Deliverables". The server names the file FileName_MMDDYY.md.
   - `markdown`: the full file.
   - `brand`: allsxxing (ALL SEEING EYES), bardosmas (Dos Mas), mrchmrkt, trillipino, or general.
   - `agent`: the agent name (claude-duet in Claude Duet, claude elsewhere; use the name that matches this app if none fits).
   - `tags`: optional, e.g. ["deliverables","status"].
3. Reply with the saved path (handoffs/YYYY-MM-DD/brand/FileName_MMDDYY.md) and the one-line fetch instruction for the next agent. Nothing else.

### Rules
- One topic per handoff; split anything over about 500 KB.
- Never put passwords, API keys, card or account numbers, or sign-in codes in a handoff.
- Executed vs planned must be explicit. Never present a plan as done.
- If pushing is not possible here, tell GJ in one line that pushing needs the keyed connector URL.

### Plain URL (no MCP tools in this app)
Use the plain URL with the same key GJ uses on his keyed connector:
- Fetch: GET https://skills.allsxxing.com/api/handoffs?date=today (add &brand=bardosmas, &list=1, &format=json as needed) with header `Authorization: Bearer <key>`. Returns one Markdown document.
- Push: POST https://skills.allsxxing.com/api/handoffs with the same header and JSON {"title","markdown","brand","agent","tags"}.
- If this app can only open a URL with no headers, `?key=<key>` works but shows the key wherever the URL is shown, so use it only inside a private app setting, never in chat or a shared doc.

## Sources to prioritize
- The handoff store at skills.allsxxing.com (https://skills.allsxxing.com/api/handoffs), GJ's private super brain, via the All Seeing MCP (`allsxxing-skills`) or the plain URL above.
- For any fact you add to a handoff, prefer primary and official sources and say where it came from inside the handoff. Never include secrets.
