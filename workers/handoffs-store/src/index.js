// allsxxing-handoffs: the storage gateway for agent handoffs.
//
// The Worker holds a direct binding to the private R2 bucket allsxxing-handoffs, so no R2 API
// token exists anywhere. Callers prove who they are with a Vercel OIDC token: only production
// deployments of the Vercel project "skills" (team allsxxing) are let in.
//
//   GET    /o/<key>                                  object text, 404 when missing
//   HEAD   /o/<key>                                  200 or 404
//   PUT    /o/<key>   (x-overwrite: 0|1)             201, or 412 when the key exists and overwrite is 0
//   DELETE /o/<key>                                  204
//   GET    /list?prefix=&cursor=&limit=&delimiter=   { items: [{ path, uploadedAt }], folders, cursor? }
//
// Keys are limited to handoffs/ and collections/. Every failure answers with an error status,
// never an empty list.

const TEAM_SLUG = "allsxxing";
const OWNER_ID = "team_kqQT9TvFYd3hYmRmdBVSYUiL";
const PROJECT_ID = "prj_8Dzqk76zrjq3hsj4eojkviqij0ew";
const ISSUERS = new Set([`https://oidc.vercel.com/${TEAM_SLUG}`, "https://oidc.vercel.com"]);
const AUDIENCE = `https://vercel.com/${TEAM_SLUG}`;
const ALLOWED_PREFIXES = ["handoffs/", "collections/"];
const MAX_BODY = 5 * 1024 * 1024;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const fail = (status, error) => json({ error }, status);

// ---------- OIDC verification ----------

const jwksCache = new Map(); // issuer -> { keys, at }
const JWKS_TTL_MS = 10 * 60 * 1000;

function b64urlBytes(s) {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const b64urlJson = (s) => JSON.parse(new TextDecoder().decode(b64urlBytes(s)));

async function jwks(issuer, force = false) {
  const hit = jwksCache.get(issuer);
  if (hit && !force && Date.now() - hit.at < JWKS_TTL_MS) return hit.keys;
  const res = await fetch(`${issuer}/.well-known/jwks`, { cf: { cacheTtl: 300 } });
  if (!res.ok) throw new Error(`JWKS fetch failed: HTTP ${res.status}`);
  const { keys } = await res.json();
  if (!Array.isArray(keys)) throw new Error("JWKS has no keys");
  jwksCache.set(issuer, { keys, at: Date.now() });
  return keys;
}

async function verifyToken(token) {
  const parts = token.split(".");
  if (parts.length !== 3) return "malformed token";
  let header, claims;
  try {
    header = b64urlJson(parts[0]);
    claims = b64urlJson(parts[1]);
  } catch {
    return "malformed token";
  }
  if (header.alg !== "RS256") return "unsupported alg";
  if (!ISSUERS.has(claims.iss)) return "wrong issuer";

  let keys = await jwks(claims.iss);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    keys = await jwks(claims.iss, true);
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) return "unknown key";

  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    b64urlBytes(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
  );
  if (!ok) return "bad signature";

  const now = Math.floor(Date.now() / 1000);
  if (typeof claims.exp !== "number" || claims.exp < now - 30) return "expired";
  if (typeof claims.nbf === "number" && claims.nbf > now + 30) return "not yet valid";
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(AUDIENCE)) return "wrong audience";
  if (claims.owner_id !== OWNER_ID || claims.project_id !== PROJECT_ID) return "wrong project";
  if (claims.environment !== "production") return "not production";
  return null;
}

// ---------- storage ----------

const keyAllowed = (key) => ALLOWED_PREFIXES.some((p) => key.startsWith(p)) && !key.includes("..") && !key.includes("//");

async function putObject(env, key, body, contentType, overwrite) {
  const httpMetadata = { contentType };
  if (overwrite) {
    await env.HANDOFFS.put(key, body, { httpMetadata });
    return true;
  }
  const r = await env.HANDOFFS.put(key, body, { httpMetadata, onlyIf: new Headers({ "if-none-match": "*" }) });
  return r !== null;
}

async function handle(request, env) {
  const url = new URL(request.url);
  if (url.pathname === "/health") return json({ ok: true });

  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return fail(401, "missing bearer token");
  const why = await verifyToken(token);
  if (why) return fail(403, `forbidden: ${why}`);

  if (url.pathname === "/list") {
    if (request.method !== "GET") return fail(405, "method not allowed");
    const prefix = url.searchParams.get("prefix") ?? "";
    if (!keyAllowed(prefix)) return fail(400, "prefix must start with handoffs/ or collections/");
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 1000, 1), 1000);
    const opts = { prefix, limit };
    const cursor = url.searchParams.get("cursor");
    if (cursor) opts.cursor = cursor;
    const delimiter = url.searchParams.get("delimiter");
    if (delimiter) opts.delimiter = delimiter;
    const r = await env.HANDOFFS.list(opts);
    return json({
      items: r.objects.map((o) => ({ path: o.key, uploadedAt: o.uploaded.getTime() })),
      folders: r.delimitedPrefixes ?? [],
      ...(r.truncated && r.cursor ? { cursor: r.cursor } : {}),
    });
  }

  if (!url.pathname.startsWith("/o/")) return fail(404, "not found");
  const key = decodeURIComponent(url.pathname.slice(3));
  if (!keyAllowed(key)) return fail(400, "key must start with handoffs/ or collections/");

  switch (request.method) {
    case "GET": {
      const obj = await env.HANDOFFS.get(key);
      if (!obj) return fail(404, "not found");
      return new Response(obj.body, {
        headers: { "content-type": obj.httpMetadata?.contentType ?? "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }
    case "HEAD": {
      const obj = await env.HANDOFFS.head(key);
      return new Response(null, { status: obj ? 200 : 404 });
    }
    case "PUT": {
      if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return fail(413, "body too large");
      const body = await request.arrayBuffer();
      if (body.byteLength > MAX_BODY) return fail(413, "body too large");
      const contentType = request.headers.get("content-type") ?? "text/plain; charset=utf-8";
      const overwrite = request.headers.get("x-overwrite") === "1";
      const stored = await putObject(env, key, body, contentType, overwrite);
      return stored ? json({ ok: true, key }, 201) : fail(412, "already exists");
    }
    case "DELETE":
      await env.HANDOFFS.delete(key);
      return new Response(null, { status: 204 });
    default:
      return fail(405, "method not allowed");
  }
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (e) {
      return fail(500, `storage error: ${e instanceof Error ? e.message : String(e)}`);
    }
  },
};
