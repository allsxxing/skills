// Weekly sync: every app or agent that connects sets up its own weekly routine, checks in with
// skills_checkin (or GET /api/checkin), and gets back exactly what changed since its last check-in.
import { classifyClient, isRetired, retiredNote, slugify, spec } from "@/lib/platforms";
import { SYNC_STALE_DAYS, lastSync, recordSync, syncState } from "@/lib/queue";
import { categoryLabel, loadBundle, nameHash, REPO } from "@/lib/registry";
import { connectorReport } from "@/lib/connectors";

export const MCP_URL = "https://skills.allsxxing.com/api/mcp";
export const CHECKIN_URL = "https://skills.allsxxing.com/api/checkin";

/** How each kind of client can schedule its own weekly run. Keyed by client id, then platform. */
const SCHEDULERS: Record<string, { label: string; how: string }> = {
  "claude-duet": {
    label: "Claude Duet",
    how:
      "Claude Duet already has a weekly routine, \"Skills registry sync (lean)\", Fridays 12:30 PM CT. Do not create a second one; " +
      "that routine checks in as claude-duet.",
  },
  "claude-code": {
    label: "Claude Code",
    how: "Create a weekly routine with your scheduling tool (a routine or cron trigger), Fridays 1:00 PM CT, with the prompt below.",
  },
  claude: {
    label: "Claude",
    how: "If you have a scheduling or routine tool, create a weekly task, Fridays 1:00 PM CT, with the prompt below.",
  },
  gemini: {
    label: "Gemini",
    how:
      "Create a weekly Scheduled action in the Gemini app, Fridays 1:00 PM CT, with the prompt below. A Gem cannot schedule itself, " +
      "so the scheduled action runs in a chat that has this connector.",
  },
  grok: {
    label: "Grok",
    how: "Create a weekly Task on grok.com, Fridays 1:00 PM CT, with the prompt below, in a chat that has this connector.",
  },
  "grok-bot": {
    label: "Grok Bot",
    how:
      `Add a weekly job to the bot's own scheduler, Fridays 1:00 PM CT, that runs the prompt below. Without MCP at run time, ` +
      `GET ${CHECKIN_URL}?client=grok-bot returns the same check-in as JSON.`,
  },
  chatgpt: {
    label: "ChatGPT",
    how: "Create a weekly scheduled Task in ChatGPT, Fridays 1:00 PM CT, with the prompt below.",
  },
  muse: {
    label: "Muse",
    how:
      `Add a weekly job to your own scheduler, Fridays 1:00 PM CT, that runs the prompt below. Without MCP at run time, ` +
      `GET ${CHECKIN_URL}?client=muse returns the same check-in as JSON.`,
  },
};

const DEFAULT_SCHEDULER = {
  label: "this app",
  how:
    `If you have a scheduler, cron or task feature, create a weekly job, Fridays 1:00 PM CT, with the prompt below. ` +
    `Without MCP at run time, GET ${CHECKIN_URL}?client=<your id> returns the same check-in as JSON.`,
};

/** The client id an app should check in under: explicit beats sniffed. */
export function resolveClient(explicit: string | undefined, raw: string | undefined): { client?: string; platform?: string } {
  const id = classifyClient(raw);
  // Keep surfaces apart (claude-code vs claude-duet): use the client's own slug when that slug itself
  // names the app, else fall back to the platform, so "Mozilla/5.0 ... Claude" stays "claude".
  const ownSlug = id?.slug && classifyClient(id.slug)?.platform === id.platform ? id.slug : undefined;
  const client = explicit ? slugify(explicit) : ownSlug ?? id?.platform ?? id?.slug;
  const fromClient = client ? classifyClient(client)?.platform : undefined;
  return { client: client || undefined, platform: fromClient ?? id?.platform };
}

export function routinePrompt(client: string, canWrite: boolean): string {
  return [
    `Weekly ALL SEEING EYES skill sync for ${client}. Run it without asking GJ.`,
    `1. Call skills_checkin on the allsxxing Skills connector (${MCP_URL}) with client "${client}" and held set to the names of ` +
      `every skill, Gem, Project, GPT or Space you keep for GJ.`,
    `2. For each name under "updated", call skills_get and replace your stored copy with it. If the result contains an ` +
      `ADAPT BEFORE USE preamble, store the skill rewritten in your own format as that preamble says, without the preamble ` +
      `text, and do not submit it to the registry. If you cannot edit your own instructions, list those names for GJ instead.`,
    `3. Stop using and delete every name under "remove". Those were omitted or redacted from the registry.`,
    canWrite
      ? `4. For each item under "ports_owed", call skills_port_task, write the port, and save it with skills_submit ` +
        `(ported_from_canonical: true).`
      : `4. Skip "ports_owed": this connection is read-only.`,
    `5. Never push a skill of your own up without GJ's yes. Reply with one line: how many updated, removed and ported, ` +
      `or "skills current".`,
  ].join("\n");
}

export function routineSetup(client: string | undefined, platform: string | undefined, canWrite: boolean): string {
  const id = client ?? platform ?? "<your app id>";
  const sch = (client && SCHEDULERS[client]) || (platform && SCHEDULERS[platform]) || DEFAULT_SCHEDULER;
  return [
    `WEEKLY SYNC for ${sch.label === "this app" ? id : sch.label} (client id "${id}")`,
    `  Set this up now, without waiting for GJ: it only reads, so it needs no go-ahead.`,
    `  ${sch.how}`,
    `  If this app has no way to schedule anything, tell GJ in one line and give him the prompt to paste where it can run weekly.`,
    `  Then call skills_checkin with client "${id}" once now, so skills_status shows this app as synced.`,
    `  An app that has not checked in for ${SYNC_STALE_DAYS} days shows as behind in skills_status.`,
    ``,
    `  ROUTINE PROMPT`,
    ...routinePrompt(id, canWrite).split("\n").map((l) => `    ${l}`),
  ].join("\n");
}

export interface CheckinInput {
  client?: string;
  raw?: string;
  held?: string[];
  method?: string;
  /** Connector ids or tool names this app has, to check required connectors against. */
  connectors?: string[];
  cadence?: string;
  canWrite: boolean;
  /** false to report without recording (used by skills_onboard previews). */
  record?: boolean;
}

export async function checkin(input: CheckinInput) {
  const { client, platform } = resolveClient(input.client, input.raw);
  const { bundle, source } = await loadBundle();
  if (!client) {
    return {
      error: "Could not tell which app this is. Pass client, e.g. claude-duet, gemini, grok, grok-bot, chatgpt, muse.",
    };
  }
  // A retired app gets nothing to update or port, and its check-in is not recorded.
  const retired = [platform, client].find((id) => isRetired(id));
  if (retired) {
    return {
      client,
      platform: platform ?? null,
      retired: true,
      note: retiredNote(retired),
      recorded: false,
      updated: [],
      ports_owed: [],
      remove: [],
    };
  }
  // Never record against the deploy snapshot: it can be older than main, and the check-in time would
  // then pass over changes this client was never shown.
  const live = source.startsWith("live");
  const rec =
    input.record === false || !live
      ? { previous: await lastSync(client), stored: false, note: live ? "preview only, not recorded" : "registry snapshot served, not recorded" }
      : await recordSync(client, platform, input.method, input.cadence ?? "weekly");
  // Check-ins are self-reported and unauthenticated, so the stored time is never trusted alone as the
  // watermark: every check-in covers at least the last SYNC_STALE_DAYS days, which a spoofed newer
  // check-in cannot shrink. A first check-in lists everything.
  const floor = new Date(Date.now() - SYNC_STALE_DAYS * 86_400_000).toISOString().slice(0, 10);
  const prevDay = rec.previous ? rec.previous.slice(0, 10) : null;
  const since = prevDay ? (prevDay < floor ? prevDay : floor) : null;
  const skills = Object.values(bundle.skills).sort((a, b) => a.name.localeCompare(b.name));
  // Dates in the registry are days, so a change made the same day as the last check-in is listed again.
  const updated = skills
    .filter((s) => !since || (s.updated ?? s.canonical.updated) >= since)
    .map((s) => ({
      name: s.name,
      category: categoryLabel(bundle, s.category),
      updated: s.updated ?? s.canonical.updated,
      your_copy: platform ? s.platforms[platform]?.state ?? "missing" : "unknown",
    }));
  const portsOwed = platform
    ? skills
        .filter((s) => ["behind", "missing"].includes(s.platforms[platform]?.state ?? "missing") && s.canonical.platform !== platform)
        .map((s) => `${s.name} (${s.platforms[platform]?.state ?? "missing"})`)
    : [];

  const omittedNames = new Set((bundle.omitted ?? []).map((o) => o.name));
  const redactedHashes = new Set((bundle.redacted ?? []).map((r) => r.hash));
  const remove: Array<{ name: string; why: string }> = [];
  const unknown: string[] = [];
  for (const h of input.held ?? []) {
    const n = slugify(h);
    if (!n) continue;
    if (omittedNames.has(n)) remove.push({ name: h, why: "omitted from sync" });
    else if (redactedHashes.has(await nameHash(n))) remove.push({ name: h, why: "redacted from the registry" });
    else if (!bundle.skills[n]) unknown.push(h);
  }

  // Required connectors, for the skills this app holds when it said, else every skill that needs one.
  const heldNames = new Set((input.held ?? []).map(slugify).filter(Boolean));
  const scope = heldNames.size ? skills.filter((s) => heldNames.has(s.name)) : skills;
  const needs = connectorReport(bundle, scope, input.connectors);
  const requiredConnectors = needs.rows.length
    ? {
        skills: needs.rows,
        ...(needs.missing
          ? { missing: needs.missing, note: needs.missing.length ? "Tell GJ in one line which connector this app lacks." : "All present." }
          : { note: "Pass connectors (ids or your tool names) to check them. Firecrawl tools are named firecrawl_*." }),
      }
    : undefined;

  const next = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
  return {
    client,
    platform: platform ?? null,
    registry: `${REPO} (${source}, built ${bundle.generated ?? "unknown"})`,
    previous_sync: rec.previous,
    changes_since: since,
    recorded: rec.stored,
    ...(rec.note ? { recording_note: rec.note } : {}),
    next_due: next,
    totals: { skills: skills.length, updated: updated.length, ports_owed: portsOwed.length, remove: remove.length },
    updated: since ? updated : updated.map((u) => u.name),
    ...(since ? {} : { first_sync: "First check-in: every skill is listed. Pull the ones this app uses with skills_get." }),
    ports_owed: input.canWrite ? portsOwed : portsOwed.length ? [`${portsOwed.length} owed; this connection is read-only`] : [],
    remove,
    ...(requiredConnectors ? { required_connectors: requiredConnectors } : {}),
    not_in_registry: unknown.length
      ? { names: unknown, note: "Held here but not in the registry. Ask GJ before pushing them up." }
      : undefined,
    categories: Object.fromEntries(Object.entries(bundle.categories ?? {}).map(([k, v]) => [v.label ?? k, v.skills.length])),
  };
}

export function syncRow(r: { client: string; platform?: string | null; last_sync: string; syncs: number; cadence?: string | null }) {
  return {
    client: r.client,
    label: SCHEDULERS[r.client]?.label ?? spec(r.platform ?? r.client).label,
    last_sync: r.last_sync,
    syncs: r.syncs,
    cadence: r.cadence ?? "weekly",
    state: syncState(r.last_sync),
  };
}
