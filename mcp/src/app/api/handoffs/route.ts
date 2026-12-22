// /api/handoffs: the same private handoff store the MCP handoff_push / handoff_fetch tools use, as
// plain HTTP for agents that cannot call MCP tools but can fetch a URL.
//   GET  ?date=today|yesterday|all|YYYY-MM-DD &since= &brand= &agent= &q= &id= &collection= &list=1 &format=md|json
//   POST JSON {title, markdown, brand?, agent?, tags?, filename?, day?, collection?, overwrite?}
// Files live in the private handoff bucket (Cloudflare R2, see lib/handoff-store.ts). The write key is required for both, sent as "Authorization: Bearer <key>", an x-skills-key
// header, or ?key= (least safe: it shows wherever the URL is shown).
import { CORS_HEADERS, preflight, presentedKey } from "@/lib/handler";
import { HandoffInputError, fetchHandoffs, fitBodies, parseDay, pushHandoff, renderHandoffs } from "@/lib/handoffs";
import { consume, tooMany } from "@/lib/limits";
import { handoffKeyValid } from "@/lib/queue";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

const NO_STORE = { "Cache-Control": "no-store", ...CORS_HEADERS };

function err(status: number, message: string): Response {
  return Response.json({ error: message }, { status, headers: NO_STORE });
}

async function authorize(request: Request): Promise<string | Response> {
  const verdict = consume(request);
  if (!verdict.ok) return tooMany(verdict);
  const key = presentedKey(request);
  if (!key || !(await handoffKeyValid(key))) return err(401, "A valid key is required for handoffs.");
  return key;
}

export async function GET(request: Request): Promise<Response> {
  const key = await authorize(request);
  if (key instanceof Response) return key;
  const p = new URL(request.url).searchParams;
  const date = (p.get("date") ?? "").trim().toLowerCase();
  const since = parseDay(p.get("since"));
  const id = p.get("id");
  const collection = p.get("collection");
  const day = id || collection || since || date === "all" ? null : parseDay(date || "today");
  if (date && date !== "all" && !day && !since && !id && !collection) return err(400, "date must be today, yesterday, all or YYYY-MM-DD.");
  const list = p.get("list") === "1" || p.get("list") === "true";
  try {
    const rows = await fetchHandoffs(
      { day, since, id, collection, brand: p.get("brand"), agent: p.get("agent"), query: p.get("q"), withContent: !list, limit: Number(p.get("limit") ?? 20) || 20 },
    );
    const cut = fitBodies(rows);
    const note = cut ? ` ${cut} more listed without bodies: fetch them by id.` : "";
    if (p.get("format") === "json") {
      return Response.json(rows, { headers: { ...NO_STORE, ...(cut ? { "X-Handoffs-Truncated": String(cut) } : {}) } });
    }
    const scope = id ? `id ${id}` : collection ? `collection ${collection}` : since ? `since ${since}` : day ?? "all days";
    return new Response(renderHandoffs(rows, `Handoffs: ${scope} (${rows.length}).${note}`), {
      headers: { "Content-Type": "text/markdown; charset=utf-8", ...NO_STORE },
    });
  } catch (e) {
    return err(e instanceof HandoffInputError ? 400 : 502, (e as Error).message.slice(0, 200));
  }
}

export async function POST(request: Request): Promise<Response> {
  const key = await authorize(request);
  if (key instanceof Response) return key;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return err(400, "Send a JSON body.");
  }
  try {
    const h = await pushHandoff(
      {
        title: String(body.title ?? ""),
        markdown: String(body.markdown ?? ""),
        brand: String(body.brand ?? "general"),
        agent: String(body.agent ?? "http"),
        tags: Array.isArray(body.tags) ? body.tags.map(String) : undefined,
        filename: body.filename ? String(body.filename) : undefined,
        day: body.day ? String(body.day) : undefined,
        collection: body.collection ? String(body.collection) : undefined,
        overwrite: body.overwrite === true,
      },
    );
    return Response.json({ saved: true, ...h }, { status: 201, headers: NO_STORE });
  } catch (e) {
    return err(e instanceof HandoffInputError ? 400 : 502, (e as Error).message.slice(0, 200));
  }
}
