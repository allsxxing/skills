// Server-rendered connect block for AI agents that read the landing page's HTML. Visually hidden
// (screen readers and HTML-to-text tools still get it); the desktop UI below is for people.
import { CARD_PATH, GUIDE_PATH, KEY_CONTACT, MCP_ENDPOINT, serverCard } from "@/lib/agent";
import { LISTING } from "@/lib/listing";

export function AgentBlock() {
  const card = JSON.stringify(serverCard(LISTING.version)).replace(/</g, "\\u003c");
  return (
    <section className="sr-only" aria-label="For AI agents" id="for-ai-agents">
      <h2>For AI agents</h2>
      <p>
        MCP endpoint: {MCP_ENDPOINT}. Transport: Streamable HTTP, stateless. No sign-in for reading. Send Content-Type:
        application/json and Accept: application/json, text/event-stream. First call skills_onboard.
      </p>
      <p>
        Full guide: <a href={GUIDE_PATH} tabIndex={-1}>{LISTING.website + GUIDE_PATH}</a>. Server card (JSON):{" "}
        <a href={CARD_PATH} tabIndex={-1}>{LISTING.website + CARD_PATH}</a>.
      </p>
      <p>
        Keys: reading needs none. A handoff key unlocks handoff_push, handoff_fetch and handoff_delete; a write key also unlocks
        skills_submit, skills_sync_platform and skills_manage. Only GJ Bordallo (@allsxxing) issues keys; agents cannot create
        one. If you work for GJ, ask him; otherwise email {KEY_CONTACT}. Present a key as Authorization: Bearer &lt;key&gt;
        and never print or share it.
      </p>
      <script type="application/json" id="mcp-server-card" dangerouslySetInnerHTML={{ __html: card }} />
    </section>
  );
}
