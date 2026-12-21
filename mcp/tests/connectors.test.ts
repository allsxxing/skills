import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkConnectors, connectorBlock, connectorReport, covers, requirementsOf } from "../src/lib/connectors";
import type { Bundle, SkillRecord } from "../src/lib/registry";

const skill = (name: string, requires?: string[]): SkillRecord => ({
  name,
  summary: "",
  ...(requires ? { requires_connectors: requires } : {}),
  canonical: { platform: "claude", version: "1.0.0", updated: "2026-12-21" },
  platforms: {},
  changelog: [],
  files: { claude: { "SKILL.md": "x" } },
});

const bundle: Bundle = {
  generated: "2026-12-21",
  platforms: ["claude"],
  skills: { a: skill("dfs-parlaypro", ["firecrawl"]), b: skill("gifx") },
  connectors: {
    firecrawl: {
      label: "Firecrawl MCP",
      tool_prefixes: ["firecrawl_"],
      tools: ["firecrawl_scrape", "firecrawl_search"],
      setup: "Connect it.",
      fallback: "Tag UNVERIFIED.",
    },
  },
};

describe("required connectors", () => {
  const [r] = requirementsOf(bundle, bundle.skills.a);

  it("reads the requirement from the bundle catalog", () => {
    assert.equal(r.id, "firecrawl");
    assert.equal(r.label, "Firecrawl MCP");
    assert.deepEqual(requirementsOf(bundle, bundle.skills.b), []);
  });

  it("matches ids, labels, bare and namespaced tool names", () => {
    for (const have of [["firecrawl"], ["Firecrawl MCP"], ["firecrawl_scrape"], ["mcp__firecrawl__firecrawl_agent"], ["firecrawl-mcp/firecrawl_map"]]) {
      assert.equal(covers(r, have), true, have[0]);
    }
    for (const have of [[], ["web_search"], ["crawl"], ["mcp__fire__scrape"]]) {
      assert.equal(covers(r, have), false, have[0] ?? "empty");
    }
  });

  it("says what is missing only when the caller reported what it has", () => {
    assert.equal(checkConnectors(bundle, bundle.skills.a).missing, null);
    assert.equal(checkConnectors(bundle, bundle.skills.a, ["web_search"]).missing?.[0]?.id, "firecrawl");
    assert.deepEqual(checkConnectors(bundle, bundle.skills.a, ["firecrawl_scrape"]).missing, []);
  });

  it("renders a block for skills_get", () => {
    const unknown = connectorBlock(checkConnectors(bundle, bundle.skills.a), "dfs-parlaypro");
    assert.match(unknown, /REQUIRED CONNECTORS/);
    assert.match(unknown, /Check your own tool list/);
    const missing = connectorBlock(checkConnectors(bundle, bundle.skills.a, []), "dfs-parlaypro");
    assert.match(missing, /MISSING on this app: Firecrawl MCP/);
    assert.match(missing, /Setup \(Firecrawl MCP\): Connect it\./);
    const ok = connectorBlock(checkConnectors(bundle, bundle.skills.a, ["firecrawl"]), "dfs-parlaypro");
    assert.match(ok, /All present/);
    assert.equal(connectorBlock(checkConnectors(bundle, bundle.skills.b, []), "gifx"), "");
  });

  it("reports per skill for onboarding and check-ins", () => {
    const all = Object.values(bundle.skills);
    assert.deepEqual(connectorReport(bundle, all).rows, [{ skill: "dfs-parlaypro", requires: ["firecrawl"] }]);
    assert.equal(connectorReport(bundle, all).missing, null);
    const rep = connectorReport(bundle, all, ["web_search"]);
    assert.deepEqual(rep.missing?.map((m) => [m.id, m.skills]), [["firecrawl", ["dfs-parlaypro"]]]);
    assert.deepEqual(connectorReport(bundle, all, ["firecrawl_scrape"]).missing, []);
  });

  it("falls back to an id-based prefix when the catalog lacks the connector", () => {
    const b2: Bundle = { ...bundle, connectors: {} };
    const [x] = requirementsOf(b2, bundle.skills.a);
    assert.deepEqual(x.tool_prefixes, ["firecrawl_"]);
  });
});
