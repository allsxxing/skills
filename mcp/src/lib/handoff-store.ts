// Storage backends for agent handoffs. Two are supported, chosen by env at request time:
//
//   R2 (preferred): a private Cloudflare R2 bucket over its S3 API. Active when HANDOFFS_R2_BUCKET,
//     R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY are all set.
//   Vercel Blob (legacy): the private store allsxxing-handoffs, via the project's OIDC token.
//     Used only while the R2 variables are missing, so a deploy never strands handoffs.
//
// Every backend throws on a storage failure. None may answer an error with an empty list, because
// an empty list reads to an agent as "nothing new".
import { AwsClient } from "aws4fetch";
import { BlobError, BlobNotFoundError, del, get, head, list, put } from "@vercel/blob";

export interface ListedObject {
  path: string;
  uploadedAt: number;
}

export interface ListPage {
  items: ListedObject[];
  /** Folder names one level under the prefix, when a delimiter was asked for. */
  folders: string[];
  cursor?: string;
}

export interface PutOptions {
  overwrite: boolean;
  contentType: string;
}

export interface HandoffStore {
  name: string;
  /** Throws HandoffExistsError when the path is taken and overwrite is false. */
  put(path: string, body: string, opts: PutOptions): Promise<void>;
  /** The file's text, or null when it does not exist. */
  get(path: string): Promise<string | null>;
  list(prefix: string, opts?: { cursor?: string; limit?: number; delimiter?: string }): Promise<ListPage>;
  exists(path: string): Promise<boolean>;
  del(path: string): Promise<void>;
}

export class HandoffExistsError extends Error {}

// ---------- R2 ----------

function r2Env() {
  const bucket = process.env.HANDOFFS_R2_BUCKET?.trim();
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  if (!bucket || !accountId || !accessKeyId || !secretAccessKey) return null;
  return { bucket, accountId, accessKeyId, secretAccessKey };
}

const encodeKey = (key: string) =>
  key
    .split("/")
    .map((s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`))
    .join("/");

const xmlDecode = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");

const tag = (xml: string, name: string) => xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1];

/** Parses an S3 ListObjectsV2 response. Exported for tests. */
export function parseListXml(xml: string): ListPage {
  const items: ListedObject[] = [];
  for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
    const key = tag(m[1], "Key");
    if (key === undefined) continue;
    const modified = tag(m[1], "LastModified");
    items.push({ path: xmlDecode(key), uploadedAt: modified ? new Date(modified).getTime() : 0 });
  }
  const folders: string[] = [];
  for (const m of xml.matchAll(/<CommonPrefixes>([\s\S]*?)<\/CommonPrefixes>/g)) {
    const p = tag(m[1], "Prefix");
    if (p !== undefined) folders.push(xmlDecode(p));
  }
  const truncated = tag(xml, "IsTruncated") === "true";
  const next = tag(xml, "NextContinuationToken");
  return { items, folders, cursor: truncated && next ? xmlDecode(next) : undefined };
}

async function r2Fail(op: string, res: Response): Promise<never> {
  const text = await res.text().catch(() => "");
  const code = tag(text, "Code") ?? "";
  const msg = tag(text, "Message") ?? "";
  throw new Error(`R2 ${op} failed: HTTP ${res.status}${code ? ` ${code}` : ""}${msg ? ` (${msg.slice(0, 100)})` : ""}`);
}

function r2Store(env: NonNullable<ReturnType<typeof r2Env>>): HandoffStore {
  const client = new AwsClient({
    accessKeyId: env.accessKeyId,
    secretAccessKey: env.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  const base = `https://${env.accountId}.r2.cloudflarestorage.com/${env.bucket}`;
  const url = (key: string) => `${base}/${encodeKey(key)}`;
  const send = (u: string, init: RequestInit = {}) => client.fetch(u, { ...init, cache: "no-store" });

  return {
    name: `the private Cloudflare R2 bucket ${env.bucket}`,
    async put(path, body, opts) {
      const headers: Record<string, string> = { "content-type": opts.contentType };
      if (!opts.overwrite) headers["if-none-match"] = "*";
      const res = await send(url(path), { method: "PUT", headers, body });
      if (res.status === 412) throw new HandoffExistsError(`Already exists: ${path}`);
      if (!res.ok) await r2Fail("put", res);
    },
    async get(path) {
      const res = await send(url(path));
      if (res.status === 404) return null;
      if (!res.ok) await r2Fail("get", res);
      return res.text();
    },
    async list(prefix, opts = {}) {
      const q = new URLSearchParams({ "list-type": "2", prefix, "max-keys": String(opts.limit ?? 1000) });
      if (opts.cursor) q.set("continuation-token", opts.cursor);
      if (opts.delimiter) q.set("delimiter", opts.delimiter);
      const res = await send(`${base}?${q}`);
      if (!res.ok) await r2Fail("list", res);
      return parseListXml(await res.text());
    },
    async exists(path) {
      const res = await send(url(path), { method: "HEAD" });
      if (res.status === 404) return false;
      if (!res.ok) await r2Fail("head", res);
      return true;
    },
    async del(path) {
      const res = await send(url(path), { method: "DELETE" });
      if (!res.ok && res.status !== 404) await r2Fail("delete", res);
    },
  };
}

// ---------- Vercel Blob (legacy) ----------

const blobStore: HandoffStore = {
  name: "the private Vercel Blob store allsxxing-handoffs",
  async put(path, body, opts) {
    try {
      await put(path, body, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: opts.overwrite,
        contentType: opts.contentType,
      });
    } catch (e) {
      if (!opts.overwrite && e instanceof BlobError && /exist/i.test(e.message)) throw new HandoffExistsError(`Already exists: ${path}`);
      throw e;
    }
  },
  async get(path) {
    const r = await get(path, { access: "private", useCache: false });
    if (!r) return null;
    if (r.statusCode !== 200) throw new Error(`Vercel Blob get returned ${r.statusCode}`);
    return new Response(r.stream).text();
  },
  async list(prefix, opts = {}) {
    const r = await list({ prefix, limit: opts.limit ?? 1000, cursor: opts.cursor, ...(opts.delimiter ? { mode: "folded" as const } : {}) });
    return {
      items: r.blobs.map((b) => ({ path: b.pathname, uploadedAt: new Date(b.uploadedAt).getTime() })),
      folders: "folders" in r && Array.isArray(r.folders) ? r.folders : [],
      cursor: r.hasMore ? r.cursor : undefined,
    };
  },
  async exists(path) {
    try {
      await head(path);
      return true;
    } catch (e) {
      if (e instanceof BlobNotFoundError) return false;
      throw e;
    }
  },
  async del(path) {
    await del(path);
  },
};

// ---------- selection ----------

let override: HandoffStore | null = null;

/** The backend in use for this request. R2 when its variables are set, else Vercel Blob. */
export function handoffStore(): HandoffStore {
  if (override) return override;
  const env = r2Env();
  return env ? r2Store(env) : blobStore;
}

/** Test seam: pin a backend (pass null to go back to env selection). */
export function setHandoffStore(store: HandoffStore | null): void {
  override = store;
}
