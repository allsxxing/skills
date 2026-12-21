// Registry reads. Always try the live bundle on GitHub main first (rebuilt by the Skill Registry
// action on every change), so answers are current within a minute of a merge; fall back to the
// snapshot bundled at deploy time.
import fallback from "@/data/bundle.json";

export interface PlatformState {
  state: "current" | "behind" | "missing" | "unversioned-edit";
  version?: string | null;
  updated?: string | null;
  synced_from?: string | null;
}

export interface SkillRecord {
  name: string;
  summary: string;
  /** Use-case category slug from registry/categories.json. */
  category?: string;
  /** Newest date any copy of this skill changed (YYYY-MM-DD). */
  updated?: string | null;
  /** Platform this skill is built for. Older bundles have none; use optimizedFor(). */
  optimized_for?: string | null;
  /** Platforms that run the stored copy as-is, with no adaptation. */
  compatible_with?: string[];
  /** false when GJ turned auto-adaptation off for this skill. */
  adapt?: boolean;
  /** Connector ids (keys of Bundle.connectors) an agent needs to run this skill. */
  requires_connectors?: string[];
  canonical: { platform: string | null; version: string; updated: string };
  platforms: Record<string, PlatformState>;
  changelog: Array<{ version: string; date: string; platform: string; note: string }>;
  files: Record<string, Record<string, string>>;
}

export interface CategoryInfo {
  label: string;
  description?: string;
  mcp?: string;
  skills: string[];
}

export interface ConnectorInfo {
  label: string;
  kind?: string;
  why?: string;
  /** A tool whose name starts with one of these, or contains one after a server prefix, counts as having the connector. */
  tool_prefixes?: string[];
  tools?: string[];
  setup?: string;
  fallback?: string;
  /** Skills that require it. */
  skills?: string[];
}

export interface Bundle {
  generated: string | null;
  platforms: string[];
  skills: Record<string, SkillRecord>;
  /** Use-case groups, in display order. Older bundles have none. */
  categories?: Record<string, CategoryInfo>;
  /** Connectors that at least one skill requires, from registry/connectors.json. */
  connectors?: Record<string, ConnectorInfo>;
  /** Kept in the repo, served nowhere. Names only. */
  omitted?: Array<{ name: string; category?: string; since?: string | null; note?: string }>;
  /** Removed from main. Only a SHA-256 of each name is published. */
  redacted?: Array<{ hash: string; date?: string | null }>;
}

export const REPO = "allsxxing/skills";
const RAW = `https://raw.githubusercontent.com/${REPO}/main`;
const TTL_MS = 60_000;

let cache: { at: number; bundle: Bundle; source: string } | null = null;

export async function loadBundle(): Promise<{ bundle: Bundle; source: string }> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache;
  try {
    // Vercel's Data Cache keeps this across invocations, so a cold start no longer pays a round
    // trip to GitHub. The in-process cache below still short-circuits repeat calls in one instance.
    const res = await fetch(`${RAW}/registry/bundle.json`, { next: { revalidate: 60 } });
    if (res.ok) {
      const bundle = (await res.json()) as Bundle;
      cache = { at: Date.now(), bundle, source: "live (GitHub main)" };
      return cache;
    }
  } catch {
    // fall through to the deploy-time snapshot
  }
  cache = { at: Date.now(), bundle: fallback as unknown as Bundle, source: "deploy snapshot" };
  return cache;
}

export async function appliedIds(): Promise<Set<string>> {
  try {
    const res = await fetch(`${RAW}/registry/applied.json`, { cache: "no-store" });
    if (!res.ok) return new Set();
    const ids = (await res.json()) as string[];
    return new Set(ids);
  } catch {
    return new Set();
  }
}

/** SHA-256 hex of a skill name, the form redacted skills are published in. */
export async function nameHash(name: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(name.trim().toLowerCase()));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function categoryLabel(bundle: Bundle, slug?: string): string {
  if (!slug) return "Uncategorized";
  return bundle.categories?.[slug]?.label ?? slug;
}

/** The platform a skill is optimized for: its own field, else its canonical platform. */
export function optimizedFor(s: SkillRecord): string | null {
  return s.optimized_for ?? s.canonical.platform ?? null;
}

/** Whether an agent on `target` should get an adaptation preamble with this skill's files. */
export function needsAdaptation(s: SkillRecord, target: string | undefined, servedFrom: string): boolean {
  if (!target || s.adapt === false) return false;
  // Decide on the files actually served: a skill optimized for the caller may still only have another platform's copy.
  if (target === servedFrom) return false;
  return !(s.compatible_with ?? []).includes(target);
}

export function findSkill(bundle: Bundle, name: string): SkillRecord | undefined {
  const key = name.trim().toLowerCase();
  if (bundle.skills[key]) return bundle.skills[key];
  return Object.values(bundle.skills).find(
    (s) => s.name.toLowerCase() === key || s.name.toLowerCase().includes(key),
  );
}
