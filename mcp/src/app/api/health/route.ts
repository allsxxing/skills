// /api/health: open this in a browser to see whether the server, the registry feed and the
// submission queue are alive, and which connection URLs this deployment serves. No key needed.
import { SSE_AVAILABLE } from "@/lib/handler";
import { dispatchTokenHealth, pending, queueHealth } from "@/lib/queue";
import { REPO, loadBundle } from "@/lib/registry";
import { handoffHealth } from "@/lib/handoffs";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const started = Date.now();
  const [registry, storage, queue, intake, handoffs] = await Promise.all([
    loadBundle().then(
      ({ bundle, source }) => ({
        ok: true,
        source,
        generated: bundle.generated,
        skills: Object.keys(bundle.skills).length,
        platforms: bundle.platforms,
      }),
      (e: Error) => ({ ok: false, error: e.message }),
    ),
    queueHealth(),
    pending().then((p) => p.length, () => null),
    dispatchTokenHealth(),
    handoffHealth(),
  ]);

  const body = {
    service: "allsxxing-skills",
    version: "1.4.0",
    status: registry.ok && storage === "ready" ? "ok" : "degraded",
    checked_in_ms: Date.now() - started,
    registry,
    queue: { storage, pending: queue },
    intake,
    handoffs,
    endpoints: {
      streamable_http: "/api/mcp",
      key_in_path: "/api/mcp/k/<write-key>",
      chatgpt: "/api/chatgpt",
      legacy_sse: SSE_AVAILABLE ? "/api/sse" : "disabled (set REDIS_URL or KV_URL)",
      queue_json: "/api/queue",
      handoffs: "/api/handoffs (key required)",
      weekly_checkin: "/api/checkin?client=<id>&held=<names> (plain HTTP form of skills_checkin)",
    },
    auth: {
      mode: "no sign-in; the write key is optional and only unlocks the two save tools",
      key_accepted_as: [
        "Authorization: Bearer <key>   (preferred: connector UIs store headers encrypted)",
        "X-Skills-Key: <key>           (use when the UI reserves Authorization)",
        "X-API-Key: <key>",
        "/api/mcp/k/<key>              (path form, for UIs that mangle query strings)",
        "?key=<key>                    (least safe: visible wherever the URL is shown)",
      ],
      oauth: "not implemented; no authorization server is advertised, so clients correctly detect no sign-in",
    },
    repo: `https://github.com/${REPO}`,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" },
  });
}
