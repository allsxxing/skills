// Agent handoffs: Markdown notes one AI agent leaves for another (Claude Duet, Grok, Grok Bot,
// Gemini, Muse), so GJ never has to paste or re-brief. Stored as files in the PRIVATE GitHub repo
// allsxxing/handoffs (this registry repo is public, so handoffs never go here):
//   handoffs/YYYY-MM-DD/<brand>/FileName_MMDDYY.md
// Each file opens with YAML frontmatter (title, agent, brand, day, tags, created). The server
// reads and writes with HANDOFFS_GITHUB_TOKEN, falling back to SKILLS_DISPATCH_TOKEN, which
// needs Contents read/write on the handoffs repo. MCP callers still need the write key.
import { isValidName, slugify } from "./platforms";

export const HANDOFF_REPO = process.env.HANDOFFS_REPO ?? "allsxxing/handoffs";
const BRANCH = process.env.HANDOFFS_BRANCH ?? "main";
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

function token(): string {
  const t = process.env.HANDOFFS_GITHUB_TOKEN || process.env.SKILLS_DISPATCH_TOKEN;
  if (!t) throw new Error("Handoff storage is not configured (no GitHub token on the deployment).");
  return t;
}

async function gh(path: string, init: RequestInit = {}, accept = "application/vnd.github+json"): Promise<Response> {
  return fetch(`https://api.github.com/repos/${HANDOFF_REPO}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token()}`,
      Accept: accept,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
}

async function ghError(res: Response): Promise<Error> {
  if (res.status === 404) return new Error(`The server's GitHub token cannot see ${HANDOFF_REPO}. Give it Contents read/write on that repo.`);
  if (res.status === 401) return new Error("The server's GitHub token was rejected (expired or revoked).");
  if (res.status === 403) return new Error(`The server's GitHub token lacks access to ${HANDOFF_REPO}, or GitHub rate-limited it.`);
  return new Error(`GitHub ${res.status}: ${(await res.text()).slice(0, 160)}`);
}

/** "ready" when the token can write the handoffs repo, otherwise a short reason. Never throws. */
export async function handoffHealth(): Promise<string> {
  try {
    const res = await gh("");
    if (!res.ok) return (await ghError(res)).message;
    const repo = (await res.json()) as { private?: boolean; permissions?: { push?: boolean } };
    if (!repo.private) return `refusing: ${HANDOFF_REPO} is public`;
    return repo.permissions?.push ? `ready (${HANDOFF_REPO}, private)` : "token can read but not write the handoffs repo";
  } catch (e) {
    return (e as Error).message;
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

function b64(s: string): string {
  return Buffer.from(s, "utf8").toString("base64");
}

/** Refuse to write if the handoffs repo is ever made public. Checked on every push, never cached. */
async function ensurePrivate(): Promise<void> {
  const res = await gh("");
  if (!res.ok) throw await ghError(res);
  const repo = (await res.json()) as { private?: boolean };
  if (!repo.private) throw new Error(`${HANDOFF_REPO} is public; handoffs are private, so nothing was saved.`);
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
  await ensurePrivate();

  for (let attempt = 0; attempt < 3; attempt++) {
    const path = `handoffs/${day}/${brand}/${filename}`;
    const res = await gh(`/contents/${path.split("/").map(encodeURIComponent).join("/")}`, {
      method: "PUT",
      body: JSON.stringify({ message: `handoff: ${path} from ${agent}`, content: b64(content), branch: BRANCH }),
    });
    if (res.ok) return { ...parseFile(path, content), created };
    // 422 means a file already sits at that path: keep both, never overwrite another agent's handoff.
    if (res.status === 422 || res.status === 409) {
      filename = filename.replace(/(-[a-z0-9]{4})?\.md$/, `-${Math.random().toString(36).slice(2, 6)}.md`);
      continue;
    }
    throw await ghError(res);
  }
  throw new Error("Could not find a free filename for this handoff.");
}

async function listPaths(): Promise<string[]> {
  const res = await gh(`/git/trees/${BRANCH}?recursive=1`);
  if (res.status === 409) return []; // empty repo
  if (!res.ok) throw await ghError(res);
  const tree = (await res.json()) as { tree: Array<{ path: string; type: string }> };
  return tree.tree.filter((t) => t.type === "blob" && /^handoffs\/\d{4}-\d{2}-\d{2}\/[^/]+\/[^/]+\.md$/.test(t.path)).map((t) => t.path);
}

async function readFile(path: string): Promise<Handoff> {
  const res = await gh(`/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${BRANCH}`, {}, "application/vnd.github.raw+json");
  if (!res.ok) throw await ghError(res);
  return parseFile(path, await res.text());
}

export async function fetchHandoffs(fq: FetchQuery): Promise<Handoff[]> {
  const limit = Math.min(Math.max(fq.limit ?? 20, 1), 100);
  const brand = fq.brand ? slugify(fq.brand) : null;
  const agent = fq.agent ? slugify(fq.agent) : null;
  let paths = await listPaths();
  if (fq.id) paths = paths.filter((p) => p === fq.id);
  paths = paths.filter((p) => {
    const [, day, b] = p.split("/");
    if (fq.day && day !== fq.day) return false;
    if (fq.since && day < fq.since) return false;
    if (brand && b !== brand) return false;
    return true;
  });
  // Newest day first. Within a day the tree carries no times, so read up to 100 candidates and
  // order them by their own created stamp before applying the limit.
  paths.sort((a, b) => (a < b ? 1 : -1));
  const candidates = paths.slice(0, 100);
  const rows = await Promise.all(candidates.map(readFile));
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
    .sort((a, b) => (a.day === b.day ? (a.created < b.created ? 1 : -1) : a.day < b.day ? 1 : -1))
    .slice(0, limit);
  if (fq.withContent === false) for (const h of out) delete h.markdown;
  return out;
}

export async function deleteHandoff(id: string): Promise<boolean> {
  if (!/^handoffs\/\d{4}-\d{2}-\d{2}\/[^/]+\/[^/]+\.md$/.test(id)) throw new Error("id must be a handoff path like handoffs/2026-12-13/general/Note_121326.md.");
  const enc = id.split("/").map(encodeURIComponent).join("/");
  const head = await gh(`/contents/${enc}?ref=${BRANCH}`);
  if (head.status === 404) return false;
  if (!head.ok) throw await ghError(head);
  const { sha } = (await head.json()) as { sha: string };
  const res = await gh(`/contents/${enc}`, {
    method: "DELETE",
    body: JSON.stringify({ message: `handoff: delete ${id}`, sha, branch: BRANCH }),
  });
  if (!res.ok) throw await ghError(res);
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
