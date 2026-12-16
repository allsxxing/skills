// /api/agent: the connect guide for AI agents. Markdown by default, the server card with
// ?format=json or Accept: application/json. /llms.txt serves the same Markdown.
import { guideResponse } from "@/lib/agent";
import { LISTING } from "@/lib/listing";

export const dynamic = "force-dynamic";

export function GET(request: Request): Response {
  return guideResponse(request, LISTING.version, { "Access-Control-Allow-Origin": "*" });
}
