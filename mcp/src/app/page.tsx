import { categoryLabel, loadBundle, optimizedFor } from "@/lib/registry";
import { spec } from "@/lib/platforms";
import Desktop, { type SkillRow } from "./Desktop";
import { AgentBlock } from "./AgentBlock";

export const revalidate = 60;

export default async function Home() {
  const { bundle, source } = await loadBundle();
  const skills: SkillRow[] = Object.values(bundle.skills)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((s) => {
      const built = optimizedFor(s) ?? "unassigned";
      return {
        name: s.name,
        summary: s.summary,
        version: s.canonical.version,
        builtFor: built,
        asIs: s.compatible_with ?? [],
        adapt: s.adapt !== false,
        category: s.category ?? "uncategorized",
        platforms: Object.fromEntries(
          bundle.platforms.map((p) => [p, { state: s.platforms[p]?.state ?? "missing", version: s.platforms[p]?.version ?? null }]),
        ),
      };
    });
  const used = new Set(skills.map((s) => s.builtFor));
  const platformIds = [...bundle.platforms, ...[...used].filter((p) => !bundle.platforms.includes(p))];
  const labels: Record<string, string> = Object.fromEntries(
    [...platformIds, ...skills.flatMap((s) => s.asIs)].map((p) => [p, p === "unassigned" ? "Unassigned" : spec(p).label]),
  );
  const categories = [
    ...Object.keys(bundle.categories ?? {}),
    ...[...new Set(skills.map((s) => s.category))].filter((c) => !(c in (bundle.categories ?? {}))),
  ].map((slug) => ({ slug, label: categoryLabel(bundle, slug === "uncategorized" ? undefined : slug) }));
  return (
    <>
      <AgentBlock />
      <Desktop
        skills={skills}
        platforms={bundle.platforms}
        builtFor={platformIds.filter((p) => used.has(p))}
        labels={labels}
        categories={categories}
        live={source.startsWith("live")}
      />
    </>
  );
}
