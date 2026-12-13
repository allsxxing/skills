// Agent handoffs: Markdown notes one AI agent leaves for another (Claude Duet, Grok, Grok Bot,
// Gemini, Muse), so GJ never has to paste or re-brief. Stored in the PRIVATE Vercel Blob store
// "allsxxing-handoffs" connected to this project (this registry repo is public, so handoffs never
// go here):
//   handoffs/YYYY-MM-DD/<brand>/FileName_MMDDYY.md
// Each file opens with YAML frontmatter (title, agent, brand, day, tags, created). The SDK
// authenticates with the project's OIDC token and BLOB_STORE_ID, so no secret is stored for it.
// MCP and HTTP callers still need the write key.
import { BlobError, BlobNotFoundError, del, get, head, list, put } from "@vercel/blob";
import { isValidName, slugify } from "./platforms";

export const HANDOFF_STORE = "the private Vercel Blob store allsxxing-handoffs";
const PREFIX = "handoffs/";
const PATH_RE = /^handoffs\/\d{4}-\d{2}-\d{2}\/[^/]+\/[^/]+\.md$/;
export const MAX_HANDOFF_BYTES = 600_000;

export interface Handoff {
  id: string; // the repo path; stable, unique, and what handoff_delete takes
  path: string;
  day: string;
  brand: string;
  agent: string;
  title: string;
  filename: string;
  tags: string[];
  created: string;
  bytes: number;
  markdown?: string;
}

export interface FetchQuery {
  day?: string | null;
  since?: string | null;
  brand?: string | null;
  agent?: string | null;
  query?: string | null;
  id?: string | null;
  withContent?: boolean;
  limit?: number;
}

function storageError(e: unknown): Error {
  const m = (e as Error)?.message ?? String(e);
  if (/store.*not.*found|BLOB_STORE_ID|token/i.test(m)) return new Error(`Handoff storage is not reachable from this deployment: ${m.slice(0, 120)}`);
  return new Error(`Handoff storage error: ${m.slice(0, 160)}`);
}

/** "ready" when the private Blob store answers, otherwise a short reason. Never throws. */
export async function handoffHealth(): Promise<string> {
  try {
    const r = await list({ prefix: PREFIX, limit: 1 });
    return `ready (${HANDOFF_STORE}${r.blobs.length ? "" : ", empty"})`;
  } catch (e) {
    return storageError(e).message;
  }
}

/** Today's date in GJ's time zone, YYYY-MM-DD. */
export function todayChicago(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
}

/** "today", "yesterday", or YYYY-MM-DD. Null when the text is none of those. */
export function parseDay(v?: string | null): string | null {
  if (!v) return null;
  const s = v.trim().toLowerCase();
  if (s === "today") return todayChicago();
  if (s === "yesterday") {
    const d = new Date(`${todayChicago()}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

/** GJ's file convention: FileName_MMDDYY.md. A caller's own filename is kept if it is safe. */
export function handoffFilename(title: string, day: string, given?: string | null): string {
  if (given) {
    const base = given.trim().replace(/\.md$/i, "").replace(/[^A-Za-z0-9_.-]+/g, "_").replace(/^[^A-Za-z0-9]+/, "").replace(/\.+$/, "");
    if (base) return `${base.slice(0, 116)}.md`;
  }
  const stem =
    title
      .replace(/[^A-Za-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join("")
      .slice(0, 100) || "Handoff";
  const [y, m, d] = day.split("-");
  return `${stem}_${m}${d}${y.slice(2)}.md`;
}

const q = (s: string) => JSON.stringify(s);

function frontmatter(h: Omit<Handoff, "bytes" | "markdown" | "id" | "path" | "filename">): string {
  return [
    "---",
    `title: ${q(h.title)}`,
    `agent: ${h.agent}`,
    `brand: ${h.brand}`,
    `day: ${h.day}`,
    `tags: [${h.tags.map(q).join(", ")}]`,
    `created: ${h.created}`,
    "---",
    "",
  ].join("\n");
}

function parseFile(path: string, raw: string): Handoff {
  const [, day = "", brand = "", filename = ""] = path.split("/");
  const meta: Record<string, string> = {};
  let body = raw;
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (m) {
    body = raw.slice(m[0].length);
    for (const line of m[1].split("\n")) {
      const i = line.indexOf(":");
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  const unq = (s?: string) => {
    if (!s) return "";
    try {
      return s.startsWith('"') ? JSON.parse(s) : s;
    } catch {
      return s;
    }
  };
  let tags: string[] = [];
  try {
    tags = meta.tags ? JSON.parse(meta.tags) : [];
  } catch {
    tags = [];
  }
  return {
    id: path,
    path,
    day: meta.day || day,
    brand: meta.brand || brand,
    agent: meta.agent || "unknown",
    title: unq(meta.title) || filename.replace(/\.md$/, ""),
    filename,
    tags,
    created: meta.created || "",
    bytes: new TextEncoder().encode(body).length,
    markdown: body.replace(/^\n+/, ""),
  };
}

/** Bad input from the caller, as opposed to a storage failure. */
export class HandoffInputError extends Error {}

export async function pushHandoff(
  input: { agent: string; brand: string; title: string; markdown: string; tags?: string[]; filename?: string; day?: string },
): Promise<Handoff> {
  const agent = slugify(input.agent || "");
  const brand = slugify(input.brand || "general");
  if (!isValidName(agent)) throw new HandoffInputError(`Invalid agent "${input.agent}". Use a short name like claude-duet, grok-bot or muse.`);
  if (!isValidName(brand)) throw new HandoffInputError(`Invalid brand "${input.brand}".`);
  const title = (input.title ?? "").trim().replace(/\s+/g, " ").slice(0, 200);
  if (!title) throw new HandoffInputError("title is required.");
  const markdown = input.markdown ?? "";
  if (!markdown.trim()) throw new HandoffInputError("markdown is required.");
  if (new TextEncoder().encode(markdown).length > MAX_HANDOFF_BYTES) throw new HandoffInputError("Handoff is too large (600 KB max). Split it.");
  const day = parseDay(input.day) ?? todayChicago();
  const tags = (input.tags ?? []).map((t) => t.trim().slice(0, 40)).filter(Boolean).slice(0, 20);
  const created = new Date().toISOString();
  const content = frontmatter({ title, agent, brand, day, tags, created }) + markdown.replace(/^\n+/, "") + (markdown.endsWith("\n") ? "" : "\n");
  let filename = handoffFilename(title, day, input.filename);

  for (let attempt = 0; attempt < 3; attempt++) {
    const path = `handoffs/${day}/${brand}/${filename}`;
    try {
      await put(path, content, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: false,
        contentType: "text/markdown; charset=utf-8",
      });
      return { ...parseFile(path, content), created };
    } catch (e) {
      // Never overwrite another agent's handoff: keep both under a suffixed name.
      if (e instanceof BlobError && /exist/i.test(e.message)) {
        filename = filename.replace(/(-[a-z0-9]{4})?\.md$/, `-${Math.random().toString(36).slice(2, 6)}.md`);
        continue;
      }
      throw storageError(e);
    }
  }
  throw new Error("Could not find a free filename for this handoff.");
}

interface Listed {
  path: string;
  uploadedAt: number;
}

async function listAll(): Promise<Listed[]> {
  const out: Listed[] = [];
  let cursor: string | undefined;
  try {
    do {
      const r = await list({ prefix: PREFIX, limit: 1000, cursor });
      for (const b of r.blobs) if (PATH_RE.test(b.pathname)) out.push({ path: b.pathname, uploadedAt: new Date(b.uploadedAt).getTime() });
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor && out.length < 5000);
  } catch (e) {
    throw storageError(e);
  }
  return out;
}

async function readFile(path: string): Promise<Handoff> {
  let r;
  try {
    r = await get(path, { access: "private", useCache: false });
  } catch (e) {
    throw storageError(e);
  }
  if (!r || r.statusCode !== 200) throw new Error(`Handoff not found: ${path}`);
  return parseFile(path, await new Response(r.stream).text());
}

export async function fetchHandoffs(fq: FetchQuery): Promise<Handoff[]> {
  const limit = Math.min(Math.max(fq.limit ?? 20, 1), 100);
  const brand = fq.brand ? slugify(fq.brand) : null;
  const agent = fq.agent ? slugify(fq.agent) : null;
  let items = await listAll();
  if (fq.id) items = items.filter((i) => i.path === fq.id);
  items = items.filter(({ path }) => {
    const [, day, b] = path.split("/");
    if (fq.day && day !== fq.day) return false;
    if (fq.since && day < fq.since) return false;
    if (brand && b !== brand) return false;
    return true;
  });
  // Newest day first, then newest upload first.
  items.sort((x, y) => {
    const dx = x.path.split("/")[1];
    const dy = y.path.split("/")[1];
    return dx === dy ? y.uploadedAt - x.uploadedAt : dx < dy ? 1 : -1;
  });
  // Agent and text filters need the file itself; otherwise read only what will be returned.
  const needBodies = Boolean(agent || fq.query);
  const rows = await Promise.all(items.slice(0, needBodies ? 100 : limit).map((i) => readFile(i.path)));
  const needle = fq.query?.trim().toLowerCase();
  const out = rows
    .filter((h) => !agent || h.agent === agent)
    .filter(
      (h) =>
        !needle ||
        h.title.toLowerCase().includes(needle) ||
        h.filename.toLowerCase().includes(needle) ||
        h.tags.some((t) => t.toLowerCase() === needle) ||
        (h.markdown ?? "").toLowerCase().includes(needle),
    )
    .slice(0, limit);
  if (fq.withContent === false) for (const h of out) delete h.markdown;
  return out;
}

export async function deleteHandoff(id: string): Promise<boolean> {
  if (!PATH_RE.test(id)) throw new HandoffInputError("id must be a handoff path like handoffs/2026-12-13/general/Note_121326.md.");
  try {
    await head(id);
  } catch (e) {
    if (e instanceof BlobNotFoundError) return false;
    throw storageError(e);
  }
  try {
    await del(id);
  } catch (e) {
    throw storageError(e);
  }
  return true;
}

/**
 * Vercel refuses buffered function responses over 4.5 MB. Keep whole handoffs, newest first, until
 * the budget runs out; the rest stay listed without bodies. Returns how many lost their body.
 */
export const MAX_RESPONSE_BYTES = 4_000_000;
export function fitBodies(rows: Handoff[], max = MAX_RESPONSE_BYTES): number {
  let used = 0;
  let cut = 0;
  for (const h of rows) {
    if (h.markdown === undefined) continue;
    const size = new TextEncoder().encode(h.markdown).length + 500;
    if (used + size > max) {
      delete h.markdown;
      cut++;
    } else used += size;
  }
  return cut;
}

/** One Markdown document holding every handoff, for agents that read plain text. */
export function renderHandoffs(rows: Handoff[], heading: string): string {
  if (!rows.length) return `# ${heading}\n\nNo handoffs found.\n`;
  const index = rows.map((h) => `- ${h.path} (${h.title}; from ${h.agent}; ${h.bytes} bytes)`).join("\n");
  const bodies = rows
    .filter((h) => h.markdown !== undefined)
    .map((h) => `\n\n---\n\n<!-- ${h.path} | from ${h.agent} | ${h.created} -->\n\n${h.markdown}`)
    .join("");
  return `# ${heading}\n\n${index}${bodies}\n`;
}
