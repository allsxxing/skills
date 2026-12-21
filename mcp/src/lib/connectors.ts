// Required connectors. A skill can declare the MCP connectors it needs (registry/connectors.json,
// "requires_connectors" in its skill.json). skills_get, skills_onboard and skills_checkin use this
// to tell a connecting agent which of them it lacks, so it says so instead of inventing data.
import type { Bundle, ConnectorInfo, SkillRecord } from "@/lib/registry";

export interface Requirement {
  id: string;
  label: string;
  why?: string;
  setup?: string;
  fallback?: string;
  tool_prefixes: string[];
  tools: string[];
}

export interface ConnectorCheck {
  required: Requirement[];
  /** Null when the caller did not say what it has. */
  have: string[] | null;
  missing: Requirement[] | null;
}

function info(bundle: Bundle, id: string): ConnectorInfo | undefined {
  return bundle.connectors?.[id];
}

export function requirementsOf(bundle: Bundle, s: SkillRecord): Requirement[] {
  return (s.requires_connectors ?? []).map((id) => {
    const c = info(bundle, id);
    return {
      id,
      label: c?.label ?? id,
      why: c?.why,
      setup: c?.setup,
      fallback: c?.fallback,
      tool_prefixes: c?.tool_prefixes ?? [`${id}_`],
      tools: c?.tools ?? [],
    };
  });
}

const norm = (v: string) => v.trim().toLowerCase();

/**
 * Whether what the caller reported covers this connector. Accepts the connector id or label
 * ("firecrawl", "Firecrawl MCP"), a tool name ("firecrawl_scrape"), or a namespaced tool name
 * ("mcp__firecrawl__firecrawl_scrape", "firecrawl-mcp/firecrawl_scrape").
 */
export function covers(r: Requirement, have: string[]): boolean {
  const names = new Set([norm(r.id), norm(r.label)]);
  const prefixes = r.tool_prefixes.map(norm).filter(Boolean);
  const tools = new Set(r.tools.map(norm));
  return have.some((raw) => {
    const h = norm(raw);
    if (!h) return false;
    if (names.has(h) || tools.has(h)) return true;
    const leaf = h.split(/__|\/|:|\./).filter(Boolean).pop() ?? h;
    if (tools.has(leaf)) return true;
    return prefixes.some((p) => h.startsWith(p) || leaf.startsWith(p) || h.includes(`__${p}`));
  });
}

export function checkConnectors(bundle: Bundle, s: SkillRecord, have?: string[]): ConnectorCheck {
  const required = requirementsOf(bundle, s);
  if (!have) return { required, have: null, missing: null };
  return { required, have, missing: required.filter((r) => !covers(r, have)) };
}

function line(r: Requirement): string {
  const how = r.tool_prefixes.length ? ` (tools named ${r.tool_prefixes.map((p) => `${p}*`).join(", ")})` : "";
  return `${r.label}${how}${r.why ? `: ${r.why}` : ""}`;
}

/** The block skills_get puts above a skill's files. Empty string when the skill needs nothing. */
export function connectorBlock(check: ConnectorCheck, skill: string): string {
  if (!check.required.length) return "";
  const out = ["REQUIRED CONNECTORS", ...check.required.map((r) => `  - ${line(r)}`)];
  if (check.missing === null) {
    out.push(
      `  Check your own tool list now. If none of the tools above are there, tell GJ in one line that ${skill} needs ` +
        `${check.required.map((r) => r.label).join(" and ")} and this app does not have it, then follow the fallback below. ` +
        `Pass connectors (your connector ids or tool names) to skills_get to have this checked for you.`,
    );
    for (const r of check.required) {
      if (r.setup) out.push(`  Setup (${r.label}): ${r.setup}`);
      if (r.fallback) out.push(`  Fallback (${r.label}): ${r.fallback}`);
    }
  } else if (check.missing.length) {
    out.push(`  MISSING on this app: ${check.missing.map((r) => r.label).join(", ")}.`);
    out.push(`  Tell GJ in one line that ${skill} needs it and this app does not have it, before running the skill.`);
    for (const r of check.missing) {
      if (r.setup) out.push(`  Setup (${r.label}): ${r.setup}`);
      if (r.fallback) out.push(`  Fallback (${r.label}): ${r.fallback}`);
    }
  } else {
    out.push(`  All present on this app.`);
  }
  return out.join("\n");
}

/** Per-skill requirement rows for onboarding and check-ins. */
export function connectorReport(bundle: Bundle, skills: SkillRecord[], have?: string[]) {
  const rows = skills
    .filter((s) => (s.requires_connectors ?? []).length)
    .map((s) => {
      const c = checkConnectors(bundle, s, have);
      return {
        skill: s.name,
        requires: c.required.map((r) => r.id),
        ...(c.missing ? { missing: c.missing.map((r) => r.id) } : {}),
      };
    });
  const missingIds = have ? [...new Set(rows.flatMap((r) => r.missing ?? []))] : null;
  const missing = missingIds
    ? missingIds.map((id) => {
        const c = info(bundle, id);
        return { id, label: c?.label ?? id, setup: c?.setup, skills: rows.filter((r) => r.missing?.includes(id)).map((r) => r.skill) };
      })
    : null;
  return { rows, missing };
}
