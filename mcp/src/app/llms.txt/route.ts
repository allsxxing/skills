// /llms.txt: the plain-Markdown guide an AI agent reads when it is handed only the base URL.
// Same text as a plain GET on /api/mcp. Built from lib/agent.ts.
import { agentGuide, CARD_PATH, BASE } from "@/lib/agent";

export const dynamic = "force-static";

export function GET(): Response {
  return new Response(agentGuide(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
      Link: `<${BASE}${CARD_PATH}>; rel="describedby"; type="application/json"`,
    },
  });
}
