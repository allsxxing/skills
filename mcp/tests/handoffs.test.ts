import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { BlobError, BlobNotFoundError } from "@vercel/blob";
import {
  HandoffInputError,
  collectionRelPath,
  copyHandoffToCollection,
  deleteHandoff,
  fetchHandoffs,
  handoffBlob,
  isValidCollectionPath,
  isValidCollectionSlug,
  pushHandoff,
  resetHandoffBlob,
  todayChicago,
} from "../src/lib/handoffs";

type Stored = { body: string; uploadedAt: Date; contentType: string };

function memoryStore() {
  const files = new Map<string, Stored>();

  handoffBlob.put = (async (path: string, body: string, opts?: { allowOverwrite?: boolean; contentType?: string }) => {
    if (files.has(path) && !opts?.allowOverwrite) throw new BlobError("This blob already exists");
    files.set(path, {
      body: String(body),
      uploadedAt: new Date(),
      contentType: opts?.contentType ?? "text/plain",
    });
    return {
      url: path,
      downloadUrl: path,
      pathname: path,
      contentType: opts?.contentType ?? "text/plain",
      contentDisposition: "",
      etag: "etag",
    };
  }) as unknown as typeof handoffBlob.put;

  handoffBlob.get = (async (path: string) => {
    const hit = files.get(path);
    if (!hit) return null;
    return {
      statusCode: 200 as const,
      stream: new Blob([hit.body]).stream(),
      headers: new Headers(),
      blob: {
        url: path,
        downloadUrl: path,
        pathname: path,
        contentDisposition: "",
        cacheControl: "",
        uploadedAt: hit.uploadedAt,
        etag: "etag",
        contentType: hit.contentType,
        size: hit.body.length,
      },
    };
  }) as unknown as typeof handoffBlob.get;

  handoffBlob.list = (async (opts?: { prefix?: string }) => {
    const prefix = opts?.prefix ?? "";
    const blobs = [...files.entries()]
      .filter(([path]) => path.startsWith(prefix))
      .map(([pathname, hit]) => ({
        url: pathname,
        downloadUrl: pathname,
        pathname,
        size: hit.body.length,
        uploadedAt: hit.uploadedAt,
        etag: "etag",
      }));
    return { blobs, hasMore: false };
  }) as unknown as typeof handoffBlob.list;

  handoffBlob.head = (async (path: string) => {
    const hit = files.get(path);
    if (!hit) throw new BlobNotFoundError();
    return {
      size: hit.body.length,
      uploadedAt: hit.uploadedAt,
      pathname: path,
      contentType: hit.contentType,
      contentDisposition: "",
      url: path,
      downloadUrl: path,
      cacheControl: "",
      etag: "etag",
    };
  }) as unknown as typeof handoffBlob.head;

  handoffBlob.del = (async (path: string) => {
    files.delete(path);
  }) as unknown as typeof handoffBlob.del;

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
    resetHandoffBlob();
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
    resetHandoffBlob();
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
    resetHandoffBlob();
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
    resetHandoffBlob();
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
