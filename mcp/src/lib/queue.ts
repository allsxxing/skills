// Submission queue on Supabase (PostgREST over fetch, no SDK). Writes from any connected LLM land
// here; the Skill Intake GitHub Action pulls the queue, commits each submission into registry/,
// and records its id in registry/applied.json, which the server reads to hide applied rows, so no
// shared secret is needed between GitHub and the server.
//
// All writes go through SECURITY DEFINER functions (enqueue_skill, note_skill_client);
// the tables themselves only allow SELECT.
import { appliedIds } from "./registry";

export interface Submission {
  id: string;
  received: string;
  skill: string;
  platform: string;
  files: Record<string, string>;
  note?: string | null;
  promote?: boolean | null;
  ported_from_canonical?: boolean | null;
  client?: string | null;
}

export interface ClientRecord {
  platform: string;
  client_name: string;
  client_version?: string | null;
  user_agent?: string | null;
  first_seen: string;
  last_seen: string;
}

// Publishable values, safe in a public repo: tables are read-only to this key and every write
// goes through functions that verify the caller's write key against a hash stored in the database.
const URL_ = (process.env.SKILLS_SUPABASE_URL ?? "https://buacdfecwjznuozlltmi.supabase.co").replace(/\/$/, "");
const KEY = process.env.SKILLS_SUPABASE_KEY ?? "sb_publishable_yR-l_9bLYRm3TODQnsmKOg_aa3XoEhh";

export function queueReady(): boolean {
  return Boolean(URL_ && KEY && !KEY.startsWith("__"));
}

/** "ready" when the queue tables answer, otherwise a short reason. Never throws. */
export async function queueHealth(): Promise<string> {
  if (!queueReady()) return "not configured";
  try {
    await rest("skill_queue?select=id&limit=1");
    return "ready";
  } catch (e) {
    return (e as Error).message.includes("PGRST205") ? "not set up (run the Supabase setup SQL)" : "unreachable";
  }
}

async function rest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!URL_ || !KEY) throw new Error("Queue storage is not configured.");
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: KEY,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const body = await res.text();
  return (body ? JSON.parse(body) : null) as T;
}

function newId(): string {
  const t = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
  return `${t}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function enqueue(sub: Omit<Submission, "id" | "received">, writeKey: string): Promise<Submission> {
  const full: Submission = { ...sub, id: newId(), received: new Date().toISOString() };
  await rest("rpc/enqueue_skill", { method: "POST", body: JSON.stringify({ p_key: writeKey, payload: full }) });
  return full;
}

const keyCache = new Map<string, { ok: boolean; at: number }>();

/**
 * SHA-256 fingerprints (hex) of write keys accepted straight from the Vercel environment, comma or
 * space separated in SKILLS_KEY_HASHES. Only fingerprints live there, never a raw key, so a key can be
 * added or revoked in Vercel's project settings without touching the database.
 */
function envKeyHashes(): Set<string> {
  return new Set(
    (process.env.SKILLS_KEY_HASHES ?? "")
      .split(/[\s,]+/)
      .map((h) => h.trim().toLowerCase())
      .filter((h) => /^[0-9a-f]{64}$/.test(h)),
  );
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * True when this key's fingerprint is listed in SKILLS_KEY_HASHES. Such keys unlock handoffs only:
 * registry writes still go through the database's enqueue_skill, which checks write_keys itself.
 */
export async function envKeyValid(key: string): Promise<boolean> {
  if (!key || key.length < 16 || key.length > 200) return false;
  const hashes = envKeyHashes();
  return hashes.size > 0 && hashes.has(await sha256Hex(key));
}

/** True when this key may read and write handoffs: a Vercel-env key or a database write key. */
export async function handoffKeyValid(key: string): Promise<boolean> {
  return (await envKeyValid(key)) || (await writeKeyValid(key));
}

/** True when the database recognizes this write key. Cached for 5 minutes per key. */
export async function writeKeyValid(key: string): Promise<boolean> {
  if (!key || key.length < 16 || key.length > 200) return false;
  const hit = keyCache.get(key);
  if (hit && Date.now() - hit.at < 300_000) return hit.ok;
  let ok = false;
  try {
    ok = (await rest<boolean>("rpc/check_skill_key", { method: "POST", body: JSON.stringify({ p_key: key }) })) === true;
  } catch {
    ok = false;
  }
  keyCache.set(key, { ok, at: Date.now() });
  return ok;
}

/** Pending submissions, oldest first. Prunes any the repo already applied. */
export async function pending(): Promise<Submission[]> {
  if (!queueReady()) return [];
  const [rows, done] = await Promise.all([
    rest<Submission[]>("skill_queue?select=*&order=received.asc&limit=500").catch(() => [] as Submission[]),
    appliedIds(),
  ]);
  // Applied rows are filtered here and expire in the database after 14 days.
  return rows.filter((r) => !done.has(r.id));
}

export async function recordClient(c: Omit<ClientRecord, "first_seen" | "last_seen">): Promise<void> {
  if (!queueReady()) return;
  await rest("rpc/note_skill_client", {
    method: "POST",
    body: JSON.stringify({
      p_platform: c.platform,
      p_client_name: c.client_name,
      p_client_version: c.client_version ?? null,
      p_user_agent: c.user_agent ?? null,
    }),
  }).catch(() => undefined);
}

export async function clients(): Promise<ClientRecord[]> {
  if (!queueReady()) return [];
  return rest<ClientRecord[]>("skill_clients?select=*&order=platform.asc").catch(() => []);
}

// --- Instant intake -------------------------------------------------------
// Submissions used to wait for the Skill Intake cron, which GitHub throttles to every few hours.
// A repository_dispatch fires the same workflow within seconds of a save. Needs a fine-grained
// token with Actions: read and write on allsxxing/skills, as SKILLS_DISPATCH_TOKEN.

export function dispatchConfigured(): boolean {
  return Boolean(process.env.SKILLS_DISPATCH_TOKEN);
}

/**
 * Whether the dispatch token is actually usable right now. A token that is missing, revoked,
 * expired or scoped wrong all look identical from the outside until a save silently falls back to
 * the slow schedule, so the health check asks GitHub instead of trusting that the variable is set.
 */
export async function dispatchTokenHealth(): Promise<string> {
  const token = process.env.SKILLS_DISPATCH_TOKEN;
  if (!token) return "not configured: saves wait for the schedule";
  try {
    const res = await fetch("https://api.github.com/repos/allsxxing/skills", {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
      cache: "no-store",
    });
    if (res.status === 401) return "token rejected (expired or revoked): saves wait for the schedule";
    if (res.status === 404) return "token cannot see allsxxing/skills: check its repository access";
    if (!res.ok) return `github ${res.status}`;
    // Contents: write is what POST /dispatches needs; GitHub reports it on the repo payload.
    const repo = (await res.json()) as { permissions?: { push?: boolean } };
    return repo.permissions?.push
      ? "ready: saves trigger the repo immediately"
      : "token lacks Contents write: saves wait for the schedule";
  } catch (e) {
    return `unreachable: ${(e as Error).message.slice(0, 60)}`;
  }
}

/** Ask GitHub to run intake now. Returns what happened; never throws. */
export async function dispatchIntake(reason: string): Promise<"dispatched" | "not configured" | string> {
  const token = process.env.SKILLS_DISPATCH_TOKEN;
  if (!token) return "not configured";
  try {
    const res = await fetch("https://api.github.com/repos/allsxxing/skills/dispatches", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ event_type: "skills-intake", client_payload: { reason: reason.slice(0, 200) } }),
    });
    return res.status === 204 ? "dispatched" : `github ${res.status}`;
  } catch (e) {
    return `unreachable: ${(e as Error).message.slice(0, 80)}`;
  }
}

/** One line for tool replies: when the queued work actually lands. */
export function landingNote(dispatch: string): string {
  return dispatch === "dispatched"
    ? "Intake was triggered just now, so it lands in the repo within about a minute."
    : "It lands on the next intake run.";
}

// --- Weekly sync check-ins -----------------------------------------------
// One row per client id (claude-duet, claude-code, gemini, grok-bot, muse, ...), written by
// skills_checkin and GET /api/checkin through note_skill_sync. Needs the skill_syncs migration;
// until it is applied, check-ins still answer but are not remembered.

export interface SyncRecord {
  client: string;
  platform?: string | null;
  method?: string | null;
  cadence?: string | null;
  first_sync: string;
  last_sync: string;
  syncs: number;
}

/** Days after which a client that promised a weekly sync counts as behind. */
export const SYNC_STALE_DAYS = 8;

/** Records a check-in. Returns the previous check-in time, null on a first one, or an error note. */
export async function recordSync(
  client: string,
  platform: string | undefined,
  method?: string,
  cadence?: string,
): Promise<{ previous: string | null; stored: boolean; note?: string }> {
  if (!queueReady()) return { previous: null, stored: false, note: "sync tracking not configured" };
  try {
    const prev = await rest<string | null>("rpc/note_skill_sync", {
      method: "POST",
      body: JSON.stringify({ p_client: client, p_platform: platform ?? null, p_method: method ?? null, p_cadence: cadence ?? null }),
    });
    return { previous: prev ?? null, stored: true };
  } catch (e) {
    const m = (e as Error).message;
    return {
      previous: null,
      stored: false,
      note: m.includes("PGRST202") || m.includes("does not exist") ? "sync tracking table not set up yet" : m.slice(0, 120),
    };
  }
}

export async function syncs(): Promise<SyncRecord[]> {
  if (!queueReady()) return [];
  return rest<SyncRecord[]>("skill_syncs?select=*&order=client.asc").catch(() => []);
}

/** Previous check-in for one client without recording a new one. */
export async function lastSync(client: string): Promise<string | null> {
  const rows = await rest<SyncRecord[]>(`skill_syncs?select=last_sync&client=eq.${encodeURIComponent(client)}`).catch(() => []);
  return rows[0]?.last_sync ?? null;
}

export function syncState(last: string | null | undefined, now = Date.now()): "current" | "behind" | "never" {
  if (!last) return "never";
  return now - Date.parse(last) > SYNC_STALE_DAYS * 86_400_000 ? "behind" : "current";
}
