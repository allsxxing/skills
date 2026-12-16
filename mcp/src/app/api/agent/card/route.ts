// MCP server card (JSON). Rewritten from /.well-known/mcp.json, /.well-known/mcp and
// /.well-known/mcp/server-card.json in next.config.mjs.
import { serverCard } from "@/lib/agent";
import { LISTING } from "@/lib/listing";

export const dynamic = "force-static";

export function GET(): Response {
  return new Response(JSON.stringify(serverCard(LISTING.version), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
