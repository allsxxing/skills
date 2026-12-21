// GET /api/checkin?client=grok-bot&held=a,b,c&connectors=firecrawl : the weekly sync check-in over plain HTTP, for agents
// whose scheduled runs have no MCP tools (cron jobs, bots). Same answer as skills_checkin. Recording a
// check-in is the only write, and it touches nothing but the sync log, so no key is needed.
import { consume, tooMany } from "@/lib/limits";
import { checkin } from "@/lib/sync";

export const dynamic = "force-dynamic";

const HEADERS = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };

export async function GET(request: Request): Promise<Response> {
  const verdict = consume(request);
  if (!verdict.ok) return tooMany(verdict);
  const u = new URL(request.url);
  const held = (u.searchParams.get("held") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 200);
  const connectors = u.searchParams.has("connectors")
    ? (u.searchParams.get("connectors") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 300)
    : undefined;
  const result = await checkin({
    client: u.searchParams.get("client") ?? undefined,
    raw: request.headers.get("user-agent") ?? undefined,
    held,
    method: u.searchParams.get("method") ?? "http",
    connectors,
    canWrite: false,
    record: u.searchParams.get("dry") !== "1",
  });
  return Response.json(result, { status: "error" in result ? 400 : 200, headers: HEADERS });
}
