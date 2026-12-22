// Agent handoffs: Markdown notes one AI agent leaves for another (Claude Duet, Grok, Grok Bot,
// Gemini, Muse), so GJ never has to paste or re-brief. Stored in a PRIVATE bucket (Cloudflare R2
// allsxxing-handoffs, or the legacy Vercel Blob store until R2 is configured; see handoff-store.ts).
// This registry repo is public, so handoffs never go here:
//   handoffs/YYYY-MM-DD/<brand>/FileName_MMDDYY.md
//   collections/<collection>/<file>.(md|json|txt)
//   collections/<collection>/<slug>/<file>.(md|json|txt)
// Dated files open with YAML frontmatter (title, agent, brand, day, tags, created). Collection
// .md files keep that frontmatter plus collection. Collection .json and .txt files store raw
// content. MCP and HTTP callers need the handoff or write key.
import { HandoffExistsError, handoffStore } from "./handoff-store";
import { isValidName, slugify } from "./platforms";

/** Human name of the backend in use, for tool replies. */
export function handoffStoreName(): string {
  return handoffStore().name;
}
const PREFIX = "handoffs/";
export const COLLECTION_PREFIX = "collections/";
const PATH_RE = /^handoffs\/\d{4}-\d{2}-\d{2}\/[^/]+\/[^/]+\.md$/;
const COLLECTION_SLUG_RE = /^[a-z0-9-]+$/;
const COLLECTION_FILE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(md|json|txt)$/;
const COLLECTION_PATH_RE = /^collections\/[a-z0-9-]+\/(?:[a-z0-9-]+\/)?[A-Za-z0-9][A-Za-z0-9._-]*\.(md|json|txt)$/;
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
  collection?: string;
}

export interface FetchQuery {
  day?: string | null;
  since?: string | null;
  brand?: string | null;
  agent?: string | null;
  query?: string | null;
  id?: string | null;
  collection?: string | null;
  withContent?: boolean;
  limit?: number;
}

export interface PushInput {
  agent: string;
  brand: string;
  title: string;
  markdown: string;
  tags?: string[];
  filename?: string;
  day?: string;
  collection?: string;
  overwrite?: boolean;
}

/**
 * Files an existing dated handoff into a collection, byte for byte, original frontmatter kept.
 * The original stays where it is: this copies, it never moves or deletes.
 */
export async function copyHandoffToCollection(source: string, collection: string, filename?: string | null): Promise<Handoff> {
  const slug = requireCollectionSlug(collection);
  const src = source.trim();
  if (!isValidHandoffPath(src) || isCollectionPath(src)) {
    throw new HandoffInputError(`copy_from must be a dated handoff path like handoffs/2026-12-21/general/File_122126.md, not "${source}".`);
  }
  let content: string | null;
  try {
    content = await handoffStore().get(src);
  } catch (e) {
    throw storageError(e);
  }
  if (content === null) throw new HandoffInputError(`Handoff not found: ${src}`);
  const base = src.slice(src.lastIndexOf("/") + 1);
  const rel = collectionRelPath(base.replace(/\.md$/i, ""), filename || base);
  const path = `${COLLECTION_PREFIX}${slug}/${rel}`;
  if (!isValidCollectionPath(path)) throw new HandoffInputError("Invalid collection path.");
  try {
    await handoffStore().put(path, content, { overwrite: false, contentType: contentTypeFor(collectionExt(rel)) });
  } catch (e) {
    if (e instanceof HandoffExistsError) {
      throw new HandoffInputError(`Already filed: ${path}. Nothing was changed.`);
    }
    throw storageError(e);
  }
  return { ...parseFile(path, content), collection: slug };
}

function storageError(e: unknown): Error {
  if (e instanceof HandoffInputError) return e;
  const m = (e as Error)?.message ?? String(e);
  if (/store.*not.*found|BLOB_STORE_ID|token/i.test(m)) return new Error(`Handoff storage is not reachable from this deployment: ${m.slice(0, 120)}`);
  return new Error(`Handoff storage error: ${m.slice(0, 160)}`);
}

/** "ready" when the private store answers, otherwise a short reason. Never throws. */
export async function handoffHealth(): Promise<string> {
  try {
    const store = handoffStore();
    const r = await store.list(PREFIX, { limit: 1 });
    return `ready (${store.name}${r.items.length ? "" : ", empty"})`;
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

export function isValidCollectionSlug(slug: string): boolean {
  return COLLECTION_SLUG_RE.test(slug);
}

export function isValidHandoffPath(path: string): boolean {
  return PATH_RE.test(path) && !path.includes("..");
}

export function isValidCollectionPath(path: string): boolean {
  return COLLECTION_PATH_RE.test(path) && !path.includes("..");
}

export function isCollectionPath(path: string): boolean {
  return path.startsWith(COLLECTION_PREFIX);
}

function collectionExt(path: string): "md" | "json" | "txt" {
  const ext = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  return ext === "json" || ext === "txt" ? ext : "md";
}

function contentTypeFor(ext: "md" | "json" | "txt"): string {
  if (ext === "json") return "application/json; charset=utf-8";
  if (ext === "txt") return "text/plain; charset=utf-8";
  return "text/markdown; charset=utf-8";
}

function titleStem(title: string): string {
  return (
    title
      .replace(/[^A-Za-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join("")
      .slice(0, 100) || "Handoff"
  );
}

function safeFileStem(raw: string): string {
  return raw.replace(/[^A-Za-z0-9_.-]+/g, "_").replace(/^[^A-Za-z0-9]+/, "").replace(/\.+$/, "").slice(0, 116);
}

/** Relative collection path: File.ext or slug/File.ext. Default extension is .md. */
export function collectionRelPath(title: string, given?: string | null): string {
  if (given) {
    const raw = given.trim().replace(/\\/g, "/");
    if (!raw || raw.includes("..") || raw.startsWith("/") || raw.includes("//")) {
      throw new HandoffInputError("Invalid collection filename. Path traversal is not allowed.");
    }
    const parts = raw.split("/");
    if (parts.length > 2) throw new HandoffInputError("Collection paths allow at most one subfolder.");
    let folder = "";
    let file = parts[0];
    if (parts.length === 2) {
      if (!isValidCollectionSlug(parts[0])) throw new HandoffInputError(`Invalid collection subfolder "${parts[0]}". Use a slug like notes.`);
      folder = parts[0];
      file = parts[1];
    }
    const extMatch = file.match(/\.(md|json|txt)$/i);
    if (!extMatch && /\.[A-Za-z0-9]+$/.test(file)) {
      throw new HandoffInputError("Collection files must use a .md, .json, or .txt extension.");
    }
    const ext = (extMatch?.[1] ?? "md").toLowerCase() as "md" | "json" | "txt";
    const stem = safeFileStem(extMatch ? file.slice(0, -extMatch[0].length) : file);
    if (!stem) throw new HandoffInputError("Invalid collection filename.");
    const filename = `${stem}.${ext}`;
    if (!COLLECTION_FILE_RE.test(filename)) throw new HandoffInputError("Invalid collection filename.");
    return folder ? `${folder}/${filename}` : filename;
  }
  return `${titleStem(title)}.md`;
}

function suffixedRelPath(rel: string): string {
  const slash = rel.lastIndexOf("/");
  const folder = slash >= 0 ? rel.slice(0, slash + 1) : "";
  const file = slash >= 0 ? rel.slice(slash + 1) : rel;
  const next = file.replace(/(-[a-z0-9]{4})?(\.(?:md|json|txt))$/, `-${Math.random().toString(36).slice(2, 6)}$2`);
  return `${folder}${next}`;
}

const q = (s: string) => JSON.stringify(s);

function frontmatter(h: Omit<Handoff, "bytes" | "markdown" | "id" | "path" | "filename">): string {
  const lines = [
    "---",
    `title: ${q(h.title)}`,
    `agent: ${h.agent}`,
    `brand: ${h.brand}`,
    `day: ${h.day}`,
    `tags: [${h.tags.map(q).join(", ")}]`,
    `created: ${h.created}`,
  ];
  if (h.collection) lines.push(`collection: ${h.collection}`);
  lines.push("---", "");
  return lines.join("\n");
}

function parseMeta(raw: string): { meta: Record<string, string>; body: string } {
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
  return { meta, body };
}

function unquote(s?: string): string {
  if (!s) return "";
  try {
    return s.startsWith('"') ? JSON.parse(s) : s;
  } catch {
    return s;
  }
}

function parseTags(raw?: string): string[] {
  try {
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function parseFile(path: string, raw: string): Handoff {
  if (isCollectionPath(path)) {
    const parts = path.split("/");
    const collection = parts[1] ?? "";
    const filename = parts[parts.length - 1] ?? "";
    const ext = collectionExt(path);
    if (ext !== "md") {
      return {
        id: path,
        path,
        day: "",
        brand: collection,
        agent: "unknown",
        title: filename,
        filename,
        tags: [],
        created: "",
        bytes: new TextEncoder().encode(raw).length,
        markdown: raw,
        collection,
      };
    }
    const { meta, body } = parseMeta(raw);
    return {
      id: path,
      path,
      day: meta.day || "",
      brand: meta.brand || collection,
      agent: meta.agent || "unknown",
      title: unquote(meta.title) || filename.replace(/\.md$/, ""),
      filename,
      tags: parseTags(meta.tags),
      created: meta.created || "",
      bytes: new TextEncoder().encode(body).length,
      markdown: body.replace(/^\n+/, ""),
      collection: meta.collection || collection,
    };
  }
  const [, day = "", brand = "", filename = ""] = path.split("/");
  const { meta, body } = parseMeta(raw);
  return {
    id: path,
    path,
    day: meta.day || day,
    brand: meta.brand || brand,
    agent: meta.agent || "unknown",
    title: unquote(meta.title) || filename.replace(/\.md$/, ""),
    filename,
    tags: parseTags(meta.tags),
    created: meta.created || "",
    bytes: new TextEncoder().encode(body).length,
    markdown: body.replace(/^\n+/, ""),
  };
}

/** Bad input from the caller, as opposed to a storage failure. */
export class HandoffInputError extends Error {}

function requireCollectionSlug(collection: string): string {
  const slug = collection.trim();
  if (!isValidCollectionSlug(slug)) {
    throw new HandoffInputError(`Invalid collection "${collection}". Use a slug like chatgpt-plugins.`);
  }
  return slug;
}

export async function pushHandoff(input: PushInput): Promise<Handoff> {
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
  const collection = input.collection ? requireCollectionSlug(input.collection) : "";
  const overwrite = Boolean(collection && input.overwrite);

  if (collection) {
    let rel = collectionRelPath(title, input.filename);
    const ext = collectionExt(rel);
    const content =
      ext === "md"
        ? frontmatter({ title, agent, brand, day, tags, created, collection }) + markdown.replace(/^\n+/, "") + (markdown.endsWith("\n") ? "" : "\n")
        : markdown;
    for (let attempt = 0; attempt < 3; attempt++) {
      const path = `${COLLECTION_PREFIX}${collection}/${rel}`;
      if (!isValidCollectionPath(path)) throw new HandoffInputError("Invalid collection path.");
      try {
        await handoffStore().put(path, content, { overwrite, contentType: contentTypeFor(ext) });
        return { ...parseFile(path, content), created };
      } catch (e) {
        if (!overwrite && e instanceof HandoffExistsError) {
          rel = suffixedRelPath(rel);
          continue;
        }
        throw storageError(e);
      }
    }
    throw new Error("Could not find a free filename for this collection file.");
  }

  const content = frontmatter({ title, agent, brand, day, tags, created }) + markdown.replace(/^\n+/, "") + (markdown.endsWith("\n") ? "" : "\n");
  let filename = handoffFilename(title, day, input.filename);

  for (let attempt = 0; attempt < 3; attempt++) {
    const path = `handoffs/${day}/${brand}/${filename}`;
    try {
      await handoffStore().put(path, content, { overwrite: false, contentType: "text/markdown; charset=utf-8" });
      return { ...parseFile(path, content), created };
    } catch (e) {
      // Never overwrite another agent's handoff: keep both under a suffixed name.
      if (e instanceof HandoffExistsError) {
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

async function listPrefix(prefix: string, pathOk: (path: string) => boolean): Promise<Listed[]> {
  const out: Listed[] = [];
  let cursor: string | undefined;
  try {
    const store = handoffStore();
    do {
      const r = await store.list(prefix, { limit: 1000, cursor });
      for (const b of r.items) if (pathOk(b.path)) out.push(b);
      cursor = r.cursor;
    } while (cursor && out.length < 5000);
  } catch (e) {
    throw storageError(e);
  }
  return out;
}

/** Day folders (YYYY-MM-DD) that exist under handoffs/, from one cheap delimited list call. */
async function listDays(): Promise<string[]> {
  const days: string[] = [];
  let cursor: string | undefined;
  try {
    const store = handoffStore();
    do {
      const r = await store.list(PREFIX, { limit: 1000, cursor, delimiter: "/" });
      for (const f of r.folders) {
        const day = f.slice(PREFIX.length).replace(/\/$/, "");
        if (/^\d{4}-\d{2}-\d{2}$/.test(day)) days.push(day);
      }
      cursor = r.cursor;
    } while (cursor);
  } catch (e) {
    throw storageError(e);
  }
  return days;
}

/**
 * Lists only the folders a query can match, so the hourly "anything new today?" checks cost one
 * small list call instead of a scan of every handoff ever saved.
 */
async function listMatching(day: string | null, since: string | null, brand: string | null): Promise<Listed[]> {
  const tail = (d: string) => `${PREFIX}${d}/${brand ? `${brand}/` : ""}`;
  if (day) return since && day < since ? [] : listPrefix(tail(day), isValidHandoffPath);
  if (since) {
    const days = (await listDays()).filter((d) => d >= since);
    const parts = await Promise.all(days.map((d) => listPrefix(tail(d), isValidHandoffPath)));
    return parts.flat();
  }
  return listPrefix(PREFIX, isValidHandoffPath);
}

async function readFile(path: string): Promise<Handoff> {
  let content: string | null;
  try {
    content = await handoffStore().get(path);
  } catch (e) {
    throw storageError(e);
  }
  if (content === null) throw new Error(`Handoff not found: ${path}`);
  return parseFile(path, content);
}

async function readIfPresent(path: string): Promise<Handoff | null> {
  try {
    return await readFile(path);
  } catch (e) {
    if (/not found/i.test((e as Error).message)) return null;
    throw e;
  }
}

function applyTextFilters(rows: Handoff[], fq: FetchQuery, limit: number): Handoff[] {
  const agent = fq.agent ? slugify(fq.agent) : null;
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

export async function fetchHandoffs(fq: FetchQuery): Promise<Handoff[]> {
  const limit = Math.min(Math.max(fq.limit ?? 20, 1), 100);
  const collection = fq.collection ? requireCollectionSlug(fq.collection) : "";

  if (fq.id) {
    const id = fq.id;
    if (isCollectionPath(id)) {
      if (!isValidCollectionPath(id)) return [];
      if (collection && !id.startsWith(`${COLLECTION_PREFIX}${collection}/`)) return [];
      const row = await readIfPresent(id);
      if (!row) return [];
      return applyTextFilters([row], fq, limit);
    }
  }

  if (collection) {
    let items = await listPrefix(`${COLLECTION_PREFIX}${collection}/`, isValidCollectionPath);
    if (fq.id) items = items.filter((i) => i.path === fq.id);
    items.sort((x, y) => y.uploadedAt - x.uploadedAt);
    const needBodies = Boolean(fq.agent || fq.query);
    const rows = await Promise.all(items.slice(0, needBodies ? 100 : limit).map((i) => readFile(i.path)));
    return applyTextFilters(rows, fq, limit);
  }

  const brand = fq.brand ? slugify(fq.brand) : null;
  const agent = fq.agent ? slugify(fq.agent) : null;
  let items = await listMatching(fq.day ?? null, fq.since ?? null, brand);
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

export async function deleteHandoff(id: string, confirmArchive = false): Promise<boolean> {
  if (isCollectionPath(id)) {
    if (!isValidCollectionPath(id)) {
      throw new HandoffInputError("id must be a collection path like collections/chatgpt-plugins/INDEX.md.");
    }
    if (confirmArchive !== true) {
      throw new HandoffInputError("confirm_archive: true is required for archive/collection paths.");
    }
  } else if (!isValidHandoffPath(id)) {
    throw new HandoffInputError("id must be a handoff path like handoffs/2026-12-13/general/Note_121326.md.");
  }
  try {
    const store = handoffStore();
    if (!(await store.exists(id))) return false;
    await store.del(id);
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
