import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { HandoffExistsError, type HandoffStore, parseListXml, setHandoffStore, workerStore } from "../src/lib/handoff-store";
import {
  HandoffInputError,
  collectionRelPath,
  copyHandoffToCollection,
  deleteHandoff,
  fetchHandoffs,
  isValidCollectionPath,
  isValidCollectionSlug,
  pushHandoff,
  todayChicago,
} from "../src/lib/handoffs";

type Stored = { body: string; uploadedAt: Date; contentType: string };

function memoryStore() {
  const files = new Map<string, Stored>();
  const store: HandoffStore = {
    name: "memory",
    async put(path, body, opts) {
      if (files.has(path) && !opts.overwrite) throw new HandoffExistsError("exists");
      files.set(path, { body: String(body), uploadedAt: new Date(), contentType: opts.contentType });
    },
    async get(path) {
      return files.get(path)?.body ?? null;
    },
    async list(prefix, opts = {}) {
      const keys = [...files.keys()].filter((k) => k.startsWith(prefix));
      if (opts.delimiter) {
        const folders = [...new Set(keys.map((k) => k.slice(prefix.length)).filter((r) => r.includes("/")).map((r) => prefix + r.slice(0, r.indexOf("/") + 1)))];
        const items = keys.filter((k) => !k.slice(prefix.length).includes("/")).map((path) => ({ path, uploadedAt: files.get(path)!.uploadedAt.getTime() }));
        return { items, folders };
      }
      return { items: keys.map((path) => ({ path, uploadedAt: files.get(path)!.uploadedAt.getTime() })), folders: [] };
    },
    async exists(path) {
      return files.has(path);
    },
    async del(path) {
      files.delete(path);
    },
  };
  setHandoffStore(store);
  return files;
}

describe("collection slug and path validation", () => {
  it("accepts lowercase collection slugs", () => {
    assert.equal(isValidCollectionSlug("chatgpt-plugins"), true);
    assert.equal(isValidCollectionSlug("a"), true);
  });

  it("rejects invalid collection slugs", () => {
    assert.equal(isValidCollectionSlug(""), false);
    assert.equal(isValidCollectionSlug("ChatGPT"), false);
    assert.equal(isValidCollectionSlug("chatgpt_plugins"), false);
    assert.equal(isValidCollectionSlug("chatgpt/plugins"), false);
    assert.equal(isValidCollectionSlug("chatgpt plugins"), false);
  });

  it("accepts collection files and one optional subfolder", () => {
    assert.equal(isValidCollectionPath("collections/chatgpt-plugins/INDEX.md"), true);
    assert.equal(isValidCollectionPath("collections/chatgpt-plugins/manifest.json"), true);
    assert.equal(isValidCollectionPath("collections/chatgpt-plugins/notes.txt"), true);
    assert.equal(isValidCollectionPath("collections/chatgpt-plugins/docs/INDEX.md"), true);
  });

  it("rejects traversal, extra folders, and disallowed extensions", () => {
    assert.equal(isValidCollectionPath("collections/chatgpt-plugins/../INDEX.md"), false);
    assert.equal(isValidCollectionPath("collections/../secret/INDEX.md"), false);
    assert.equal(isValidCollectionPath("collections/chatgpt-plugins/docs/nested/INDEX.md"), false);
    assert.equal(isValidCollectionPath("collections/chatgpt-plugins/INDEX.exe"), false);
    assert.equal(isValidCollectionPath("collections/chatgpt-plugins/INDEX.md.exe"), false);
    assert.equal(isValidCollectionPath("handoffs/2026-12-13/general/Note_121326.md"), false);
  });

  it("rejects unsafe collection filenames", () => {
    assert.throws(() => collectionRelPath("Index", "../INDEX.md"), HandoffInputError);
    assert.throws(() => collectionRelPath("Index", "docs/nested/INDEX.md"), HandoffInputError);
    assert.throws(() => collectionRelPath("Index", "payload.exe"), HandoffInputError);
    assert.equal(collectionRelPath("Index", "INDEX.md"), "INDEX.md");
    assert.equal(collectionRelPath("Manifest", "manifest.json"), "manifest.json");
    assert.equal(collectionRelPath("Notes", "notes"), "notes.md");
    assert.equal(collectionRelPath("Index", "docs/INDEX.md"), "docs/INDEX.md");
  });
});

describe("collection storage and fetch", () => {
  let files: Map<string, Stored>;

  beforeEach(() => {
    files = memoryStore();
  });

  afterEach(() => {
    setHandoffStore(null);
  });

  it("stores collection .md with YAML frontmatter and collection field", async () => {
    const saved = await pushHandoff({
      agent: "grok-bot",
      brand: "general",
      title: "Plugin Index",
      markdown: "# Plugins\n",
      filename: "INDEX.md",
      collection: "chatgpt-plugins",
    });
    assert.equal(saved.path, "collections/chatgpt-plugins/INDEX.md");
    const raw = files.get(saved.path)?.body ?? "";
    assert.match(raw, /^---\n/);
    assert.match(raw, /collection: chatgpt-plugins/);
    assert.match(raw, /# Plugins/);
    assert.equal(saved.collection, "chatgpt-plugins");
  });

  it("stores collection .json as raw content without YAML frontmatter", async () => {
    const payload = '{"plugins":["a"]}\n';
    const saved = await pushHandoff({
      agent: "grok-bot",
      brand: "general",
      title: "Manifest",
      markdown: payload,
      filename: "manifest.json",
      collection: "chatgpt-plugins",
    });
    assert.equal(saved.path, "collections/chatgpt-plugins/manifest.json");
    assert.equal(files.get(saved.path)?.body, payload);
    assert.equal(files.get(saved.path)?.body.startsWith("---"), false);
    assert.equal(saved.markdown, payload);
  });

  it("defaults a missing collection extension to .md", async () => {
    const saved = await pushHandoff({
      agent: "muse",
      brand: "general",
      title: "Archive Note",
      markdown: "body",
      filename: "ArchiveNote",
      collection: "chatgpt-plugins",
    });
    assert.equal(saved.path, "collections/chatgpt-plugins/ArchiveNote.md");
  });

  it("keeps both collection files unless overwrite is true", async () => {
    await pushHandoff({
      agent: "grok",
      brand: "general",
      title: "Index",
      markdown: "one",
      filename: "INDEX.md",
      collection: "chatgpt-plugins",
    });
    const second = await pushHandoff({
      agent: "grok",
      brand: "general",
      title: "Index",
      markdown: "two",
      filename: "INDEX.md",
      collection: "chatgpt-plugins",
    });
    assert.notEqual(second.path, "collections/chatgpt-plugins/INDEX.md");
    assert.match(second.path, /^collections\/chatgpt-plugins\/INDEX-[a-z0-9]{4}\.md$/);

    const replaced = await pushHandoff({
      agent: "grok",
      brand: "general",
      title: "Index",
      markdown: "three",
      filename: "INDEX.md",
      collection: "chatgpt-plugins",
      overwrite: true,
    });
    assert.equal(replaced.path, "collections/chatgpt-plugins/INDEX.md");
    assert.match(files.get("collections/chatgpt-plugins/INDEX.md")?.body ?? "", /three/);
  });

  it("lists a collection and fetches a collection id", async () => {
    await pushHandoff({
      agent: "claude-duet",
      brand: "general",
      title: "Index",
      markdown: "index body",
      filename: "INDEX.md",
      collection: "chatgpt-plugins",
    });
    await pushHandoff({
      agent: "claude-duet",
      brand: "general",
      title: "Manifest",
      markdown: '{"ok":true}',
      filename: "manifest.json",
      collection: "chatgpt-plugins",
    });

    const listed = await fetchHandoffs({ collection: "chatgpt-plugins", withContent: true, limit: 20 });
    assert.equal(listed.length, 2);
    assert.deepEqual(
      listed.map((h) => h.path).sort(),
      ["collections/chatgpt-plugins/INDEX.md", "collections/chatgpt-plugins/manifest.json"],
    );

    const byId = await fetchHandoffs({ id: "collections/chatgpt-plugins/manifest.json" });
    assert.equal(byId.length, 1);
    assert.equal(byId[0]?.markdown, '{"ok":true}');
  });

  it("rejects an invalid collection slug on push and fetch", async () => {
    await assert.rejects(
      () =>
        pushHandoff({
          agent: "grok",
          brand: "general",
          title: "Index",
          markdown: "x",
          collection: "ChatGPT",
        }),
      HandoffInputError,
    );
    await assert.rejects(() => fetchHandoffs({ collection: "chatgpt_plugins" }), HandoffInputError);
  });
});

describe("archive delete protection", () => {
  beforeEach(() => {
    memoryStore();
  });

  afterEach(() => {
    setHandoffStore(null);
  });

  it("blocks collection deletes without confirm_archive true", async () => {
    await pushHandoff({
      agent: "grok-bot",
      brand: "general",
      title: "Index",
      markdown: "keep me",
      filename: "INDEX.md",
      collection: "chatgpt-plugins",
    });
    await assert.rejects(() => deleteHandoff("collections/chatgpt-plugins/INDEX.md"), (err: unknown) => {
      assert.ok(err instanceof HandoffInputError);
      assert.match((err as Error).message, /confirm_archive: true is required for archive\/collection paths/);
      return true;
    });
    const stillThere = await fetchHandoffs({ id: "collections/chatgpt-plugins/INDEX.md" });
    assert.equal(stillThere.length, 1);
  });

  it("allows collection deletes when confirm_archive is true", async () => {
    await pushHandoff({
      agent: "grok-bot",
      brand: "general",
      title: "Index",
      markdown: "remove me",
      filename: "INDEX.md",
      collection: "chatgpt-plugins",
    });
    assert.equal(await deleteHandoff("collections/chatgpt-plugins/INDEX.md", true), true);
    const gone = await fetchHandoffs({ id: "collections/chatgpt-plugins/INDEX.md" });
    assert.equal(gone.length, 0);
  });
});

describe("default handoffs behavior", () => {
  let files: Map<string, Stored>;

  beforeEach(() => {
    files = memoryStore();
  });

  afterEach(() => {
    setHandoffStore(null);
  });

  it("still stores dated handoffs under handoffs/ and ignores collection files in the default list", async () => {
    const day = todayChicago();
    const saved = await pushHandoff({
      agent: "grok-bot",
      brand: "bardosmas",
      title: "Dos Mas Deliverables",
      markdown: "dated body",
      day,
    });
    assert.match(saved.path, new RegExp(`^handoffs/${day}/bardosmas/DosMasDeliverables_\\d{6}\\.md$`));
    assert.match(files.get(saved.path)?.body ?? "", /dated body/);
    assert.equal(saved.collection, undefined);

    await pushHandoff({
      agent: "grok-bot",
      brand: "general",
      title: "Index",
      markdown: "archive",
      filename: "INDEX.md",
      collection: "chatgpt-plugins",
    });

    const today = await fetchHandoffs({ day, withContent: true, limit: 20 });
    assert.equal(today.length, 1);
    assert.equal(today[0]?.path, saved.path);
    assert.equal(today[0]?.markdown?.includes("dated body"), true);

    const byBrand = await fetchHandoffs({ day, brand: "bardosmas", limit: 20 });
    assert.equal(byBrand.length, 1);

    const byAgent = await fetchHandoffs({ day, agent: "grok-bot", limit: 20 });
    assert.equal(byAgent.length, 1);

    const miss = await fetchHandoffs({ day, brand: "allsxxing", limit: 20 });
    assert.equal(miss.length, 0);
  });

  it("still refuses to overwrite a dated handoff path by suffixing the filename", async () => {
    const day = "2026-12-13";
    const first = await pushHandoff({
      agent: "muse",
      brand: "general",
      title: "Note",
      markdown: "one",
      filename: "Note_121326.md",
      day,
    });
    const second = await pushHandoff({
      agent: "muse",
      brand: "general",
      title: "Note",
      markdown: "two",
      filename: "Note_121326.md",
      day,
      overwrite: true,
    });
    assert.equal(first.path, "handoffs/2026-12-13/general/Note_121326.md");
    assert.notEqual(second.path, first.path);
    assert.match(second.path, /^handoffs\/2026-12-13\/general\/Note_121326-[a-z0-9]{4}\.md$/);
  });
});

describe("filing a dated handoff into a collection", () => {
  let files: Map<string, Stored>;
  beforeEach(() => {
    files = memoryStore();
  });
  afterEach(() => {
    setHandoffStore(null);
  });

  it("copies byte for byte, keeps the original and never overwrites", async () => {
    const orig = await pushHandoff({ agent: "muse", brand: "trillipino", title: "Flow Credit Log", markdown: "# Log\n\n0 clips.\n", day: "2026-12-20" });
    const before = files.get(orig.path)!.body;
    const filed = await copyHandoffToCollection(orig.path, "ai-agents", "muse/FlowCreditLog_122026.md");
    assert.equal(filed.path, "collections/ai-agents/muse/FlowCreditLog_122026.md");
    assert.equal(files.get(filed.path)!.body, before);
    assert.equal(files.get(orig.path)!.body, before);
    assert.equal(filed.agent, "muse");
    await assert.rejects(copyHandoffToCollection(orig.path, "ai-agents", "muse/FlowCreditLog_122026.md"), /Already filed/);
    assert.equal(files.get(filed.path)!.body, before);
  });

  it("rejects collection paths and missing handoffs as sources", async () => {
    await assert.rejects(copyHandoffToCollection("collections/x/A.md", "ai-agents"), HandoffInputError);
    await assert.rejects(copyHandoffToCollection("handoffs/2026-12-20/general/Missing_122026.md", "ai-agents"), /not found/);
  });
});

describe("storage backend behavior", () => {
  afterEach(() => {
    setHandoffStore(null);
  });

  it("lists only the asked day's folder for a day query", async () => {
    const files = memoryStore();
    const prefixes: string[] = [];
    const base = (await import("../src/lib/handoff-store")).handoffStore();
    setHandoffStore({ ...base, list: (p, o) => (prefixes.push(p), base.list(p, o)) });
    files.set("handoffs/2026-12-21/general/Old_122126.md", { body: "---\nagent: muse\n---\nold\n", uploadedAt: new Date(), contentType: "text/markdown" });
    files.set("handoffs/2026-12-22/general/New_122226.md", { body: "---\nagent: muse\n---\nnew\n", uploadedAt: new Date(), contentType: "text/markdown" });
    const rows = await fetchHandoffs({ day: "2026-12-22" });
    assert.deepEqual(rows.map((r) => r.filename), ["New_122226.md"]);
    assert.deepEqual(prefixes, ["handoffs/2026-12-22/"]);
  });

  it("uses day folders for since queries", async () => {
    const files = memoryStore();
    for (const d of ["2026-12-20", "2026-12-21", "2026-12-22"]) {
      files.set(`handoffs/${d}/general/N_${d}.md`, { body: "x\n", uploadedAt: new Date(), contentType: "text/markdown" });
    }
    const rows = await fetchHandoffs({ since: "2026-12-21" });
    assert.deepEqual(rows.map((r) => r.day).sort(), ["2026-12-21", "2026-12-22"]);
  });

  it("fails loudly instead of returning an empty list when storage errors", async () => {
    setHandoffStore({
      name: "broken",
      put: async () => {
        throw new Error("HTTP 403");
      },
      get: async () => {
        throw new Error("HTTP 403");
      },
      list: async () => {
        throw new Error("HTTP 403 Forbidden");
      },
      exists: async () => {
        throw new Error("HTTP 403");
      },
      del: async () => {
        throw new Error("HTTP 403");
      },
    });
    await assert.rejects(fetchHandoffs({ day: "today" }), /Handoff storage error/);
    await assert.rejects(pushHandoff({ agent: "claude-duet", brand: "general", title: "T", markdown: "x" }), /Handoff storage error/);
    await assert.rejects(deleteHandoff("handoffs/2026-12-22/general/T_122226.md"), /Handoff storage error/);
  });

  it("parses S3 list XML with escaping and continuation", () => {
    const page = parseListXml(
      `<?xml version="1.0"?><ListBucketResult><IsTruncated>true</IsTruncated><Contents><Key>handoffs/2026-12-22/general/A&amp;B_122226.md</Key><LastModified>2026-12-22T09:00:00.000Z</LastModified></Contents><CommonPrefixes><Prefix>handoffs/2026-12-22/</Prefix></CommonPrefixes><NextContinuationToken>tok&amp;1</NextContinuationToken></ListBucketResult>`,
    );
    assert.equal(page.items[0].path, "handoffs/2026-12-22/general/A&B_122226.md");
    assert.equal(page.items[0].uploadedAt, Date.parse("2026-12-22T09:00:00.000Z"));
    assert.deepEqual(page.folders, ["handoffs/2026-12-22/"]);
    assert.equal(page.cursor, "tok&1");
  });
});

describe("worker backend", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  function fakeWorker(handler: (req: Request) => Response | Promise<Response>) {
    const seen: Request[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const req = new Request(input, init);
      seen.push(req);
      return handler(req);
    }) as typeof fetch;
    return seen;
  }

  it("sends the OIDC token and maps 412 to HandoffExistsError", async () => {
    const seen = fakeWorker(() => new Response(JSON.stringify({ error: "already exists" }), { status: 412 }));
    const store = workerStore("https://w.example/", async () => "tok123");
    await assert.rejects(store.put("handoffs/2026-12-22/general/A_122226.md", "x", { overwrite: false, contentType: "text/markdown" }), HandoffExistsError);
    assert.equal(seen[0].headers.get("authorization"), "Bearer tok123");
    assert.equal(seen[0].headers.get("x-overwrite"), "0");
    assert.equal(new URL(seen[0].url).pathname, "/o/handoffs/2026-12-22/general/A_122226.md");
  });

  it("returns null on 404 and passes list paging through", async () => {
    fakeWorker((req) => {
      const u = new URL(req.url);
      if (u.pathname === "/list") {
        assert.equal(u.searchParams.get("delimiter"), "/");
        return Response.json({ items: [{ path: "handoffs/2026-12-22/general/A_122226.md", uploadedAt: 1 }], folders: ["handoffs/2026-12-22/"], cursor: "c2" });
      }
      return new Response("", { status: 404 });
    });
    const store = workerStore("https://w.example", async () => "t");
    assert.equal(await store.get("handoffs/2026-12-22/general/Missing_122226.md"), null);
    const page = await store.list("handoffs/", { delimiter: "/" });
    assert.deepEqual(page.folders, ["handoffs/2026-12-22/"]);
    assert.equal(page.cursor, "c2");
  });

  it("throws on an auth or server failure instead of returning an empty list", async () => {
    fakeWorker(() => new Response(JSON.stringify({ error: "forbidden: wrong project" }), { status: 403 }));
    const store = workerStore("https://w.example", async () => "t");
    await assert.rejects(store.list("handoffs/"), /Handoff Worker list failed: HTTP 403 \(forbidden: wrong project\)/);
  });
});

describe("worker backend URL", () => {
  it("refuses to send the token over plain http", async () => {
    let tokenAsked = false;
    const store = workerStore("http://w.example", async () => {
      tokenAsked = true;
      return "t";
    });
    await assert.rejects(store.get("handoffs/2026-12-22/general/A_122226.md"), /must use https/);
    assert.equal(tokenAsked, false);
  });
});
