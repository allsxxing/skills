#!/usr/bin/env python3
"""
ALL SEEING EYES skill registry tool.

One folder per skill under registry/<skill>/:
  skill.json                    version + drift metadata (source of truth)
  platforms/<platform>/...      that platform's copy (claude, gemini, grok, grok-bot, chatgpt, ...)

Any platform name is allowed. Known platforms get a nicer label and entry file;
new ones (a newly connected LLM) are picked up automatically.

Commands:
  status [--check]          rebuild STATUS.md, index.json, bundle.json, Claude Code plugin
  bump <skill> <platform>   record a new version of one platform copy
  import <skill> <platform> <src_dir>
                            copy a folder in as that platform's copy, then bump
  ingest <submissions.json> apply submissions queued by the skills MCP server
  fill-hashes [--base REF]  record hashes for copies saved without one; refuses edits
                            that changed files but kept the version at REF
  omit <skill> [--note]     keep a skill in the repo but out of every sync and app
  include <skill>           put an omitted skill back into the sync
  category <skill> <slug>   file a skill under a use-case category (registry/categories.json)
  optimize <skill> <platform> [--compatible a,b] [--adapt auto|off]
                            set the platform a skill is optimized for (defaults to its canonical
                            platform), the platforms that run it as-is, and whether agents on
                            other platforms get an adaptation preamble from skills_get
  redact <skill> --reason   delete a skill from main and refuse it if any app re-submits it
  requires <skill> [ids...] set the connectors a skill needs (ids from registry/connectors.json);
                            no ids clears it. skills_get, skills_onboard and skills_checkin tell an
                            agent which of them it lacks

Exclusion lives on the skill itself: "sync": "omitted" in skill.json keeps the files but serves
them nowhere. A redacted skill has no folder left; registry/redacted.json keeps only a SHA-256
fingerprint of its name (never the name) so intake can refuse a re-submission. Git history still
holds anything that was ever on main.
"""
import argparse
import datetime as dt
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REG = ROOT / "registry"
DIST = ROOT / "dist" / "claude"
MARKET = ROOT / ".claude-plugin" / "marketplace.json"
PLUGIN_NAME = "all-seeing-eyes"
CATEGORIES = REG / "categories.json"
REDACTED = REG / "redacted.json"
CONNECTORS = REG / "connectors.json"
ADMIN_PLATFORM = "registry-admin"
UNCATEGORIZED = "uncategorized"
NAME_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")

KNOWN = {
    "claude": {"label": "Claude", "entry": "SKILL.md"},
    "gemini": {"label": "Gemini", "entry": "GEM.md"},
    "grok": {"label": "Grok", "entry": "PROJECT.md"},
    "grok-bot": {"label": "Grok Bot", "entry": "SKILL.md"},
    "chatgpt": {"label": "ChatGPT", "entry": "GPT.md"},
}
CORE = ["claude", "gemini", "grok"]
# Platforms GJ stopped using (Perplexity, 2026-12-23). Never port to, sync or report them.
# Old copy files stay in the repo. Mirrored in mcp/src/lib/platforms.ts (RETIRED_PLATFORMS).
RETIRED = {"perplexity"}


def label(p):
    return KNOWN.get(p, {}).get("label", p.replace("-", " ").title())


def entry(p):
    return KNOWN.get(p, {}).get("entry", "SKILL.md")


def today():
    return dt.date.today().isoformat()


def vtuple(v):
    nums = [int(x) for x in re.findall(r"\d+", v or "")][:3]
    return tuple(nums + [0] * (3 - len(nums)))


def vstr(t):
    return ".".join(map(str, t))


def bump_version(v, part="patch"):
    major, minor, patch = vtuple(v)
    if part == "major":
        return f"{major + 1}.0.0"
    if part == "minor":
        return f"{major}.{minor + 1}.0"
    return f"{major}.{minor}.{patch + 1}"


def dir_hash(path: Path):
    if not path.exists():
        return None
    h = hashlib.sha256()
    for f in sorted(p for p in path.rglob("*") if p.is_file()):
        h.update(str(f.relative_to(path)).encode())
        h.update(f.read_bytes())
    return h.hexdigest()[:12]


def load(skill_dir: Path):
    return json.loads((skill_dir / "skill.json").read_text())


def save(skill_dir: Path, data):
    skill_dir.mkdir(parents=True, exist_ok=True)
    (skill_dir / "skill.json").write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def frontmatter(md: Path):
    out = {}
    if not md.exists():
        return out
    m = re.match(r"^---\n(.*?)\n---", md.read_text(), re.S)
    if not m:
        return out
    for line in m.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def copy_description(pdir: Path, platform: str) -> str:
    """YAML description from this copy.

    Read the platform entry first, then GEM.md, then SKILL.md. Gemini copies
    store the description in GEM.md frontmatter. A SKILL.md-only read misses
    it and leaves skill.json summary empty.
    """
    seen = []
    for name in (entry(platform), "GEM.md", "SKILL.md"):
        if name in seen:
            continue
        seen.append(name)
        desc = frontmatter(pdir / name).get("description", "")
        if desc:
            return desc
    return ""


def skills():
    if not REG.exists():
        return []
    return sorted(d for d in REG.iterdir() if d.is_dir() and (d / "skill.json").exists())


def is_omitted(data):
    return data.get("sync") == "omitted"


def active_skills():
    """Skills that sync. Omitted ones stay in the repo but are served nowhere."""
    return [sd for sd in skills() if not is_omitted(load(sd))]


def categories():
    return json.loads(CATEGORIES.read_text()) if CATEGORIES.exists() else {}


def connectors():
    """Connector catalog: id -> label, kind, why, tool_prefixes, tools, setup, fallback."""
    return json.loads(CONNECTORS.read_text()) if CONNECTORS.exists() else {}


def requires_of(data):
    """Connector ids a skill needs, deduped, in the order declared."""
    out = []
    for c in data.get("requires_connectors") or []:
        if isinstance(c, str) and c.strip() and c.strip() not in out:
            out.append(c.strip())
    return out


def name_hash(name):
    return hashlib.sha256(name.strip().lower().encode()).hexdigest()


def redacted():
    return json.loads(REDACTED.read_text()) if REDACTED.exists() else []


def is_redacted(name):
    h = name_hash(name)
    return any(r.get("hash") == h for r in redacted())


def category_of(data):
    """The skill's own category, else grok-bot when Grok Bot is its only or canonical copy."""
    c = data.get("category")
    if c:
        return c
    plats = set(data.get("platforms", {}))
    if data.get("canonical", {}).get("platform") == "grok-bot" or plats == {"grok-bot"}:
        return "grok-bot"
    return UNCATEGORIZED


def optimized_for(data):
    """The platform a skill is built for: its own optimized_for, else its canonical platform."""
    return data.get("optimized_for") or data.get("canonical", {}).get("platform")


def adapt_meta(data):
    """Bundle fields that drive skills_get's auto-adaptation."""
    return {"optimized_for": optimized_for(data),
            "compatible_with": sorted(set(data.get("compatible_with") or [])),
            "adapt": data.get("adapt", "auto") != "off"}


def last_updated(data):
    dates = [m.get("updated") for m in data.get("platforms", {}).values() if m.get("updated")]
    dates.append(data.get("canonical", {}).get("updated"))
    # A re-include must read as a change, or apps that deleted the skill never pull it back.
    dates.append(data.get("sync_changed"))
    # So must a change to optimized_for, compatible_with or adapt, or check-ins miss it.
    dates.append(data.get("meta_changed"))
    return max(d for d in dates if d) if any(dates) else None


def all_platforms():
    found = set(CORE)
    for sd in active_skills():
        found.update(load(sd).get("platforms", {}).keys())
        pdir = sd / "platforms"
        if pdir.exists():
            found.update(d.name for d in pdir.iterdir() if d.is_dir())
    extra = sorted(found - set(CORE) - RETIRED)
    return CORE + extra


def new_record(skill, summary=""):
    return {"name": skill, "summary": summary,
            "canonical": {"platform": None, "version": "0.0.0", "updated": today()},
            "platforms": {}, "changelog": []}


def platform_state(skill_dir, data, p):
    """Grade one platform copy against the canonical version.

    The canonical platform is current. Any other copy is behind when its own
    version, or the canonical version it was ported from (synced_from), is
    older than the canonical version. A fresh port is current only when both
    signals, whichever of them are recorded, are at least that version.
    """
    meta = data["platforms"].get(p, {})
    actual = dir_hash(skill_dir / "platforms" / p)
    if actual is None:
        return "missing", meta
    if meta.get("hash") and meta["hash"] != actual:
        return "unversioned-edit", meta
    if p == data["canonical"].get("platform"):
        return "current", meta
    canon_v = vtuple(data["canonical"]["version"])
    synced = meta.get("synced_from")
    version = meta.get("version")
    if synced and vtuple(synced) < canon_v:
        return "behind", meta
    if version and vtuple(version) < canon_v:
        return "behind", meta
    if synced or version:
        return "current", meta
    return "behind", meta


ICON = {"current": "🟢 current", "behind": "🟠 behind", "missing": "⚪ missing",
        "unversioned-edit": "🔴 edited, not bumped"}


def cmd_status(check=False):
    plats = all_platforms()
    cats = categories()
    conns = connectors()
    rows, index, problems = [], [], []
    bundle = {"generated": today(), "platforms": plats, "skills": {}}
    omitted = []
    for sd in skills():
        d = load(sd)
        if is_omitted(d):
            omitted.append({"name": d["name"], "category": category_of(d),
                            "since": d.get("sync_changed"), "note": d.get("sync_note", "")})
    for sd in active_skills():
        data = load(sd)
        cat = category_of(data)
        if cat != UNCATEGORIZED and cat not in cats:
            problems.append(f"{data['name']}: category {cat!r} is not in registry/categories.json")
        needs = requires_of(data)
        for c in needs:
            if c not in conns:
                problems.append(f"{data['name']}: connector {c!r} is not in registry/connectors.json")
        entry_ = {"name": data["name"], "summary": data.get("summary", ""), "category": cat,
                  "updated": last_updated(data), **adapt_meta(data),
                  **({"requires_connectors": needs} if needs else {}),
                  "canonical": data["canonical"], "platforms": {}}
        files = {}
        cells = []
        for p in plats:
            state, meta = platform_state(sd, data, p)
            entry_["platforms"][p] = {"state": state, "version": meta.get("version"),
                                      "updated": meta.get("updated"), "synced_from": meta.get("synced_from")}
            v = f" v{meta['version']}" if meta.get("version") and state != "missing" else ""
            cells.append(f"{ICON[state]}{v}")
            if state == "unversioned-edit":
                problems.append(f"{data['name']}/{p}: files changed without a version bump")
            pdir = sd / "platforms" / p
            if pdir.exists():
                files[p] = {str(f.relative_to(pdir)): f.read_text(errors="replace")
                            for f in sorted(pdir.rglob("*")) if f.is_file()}
        index.append(entry_)
        bundle["skills"][data["name"]] = {**entry_, "changelog": data.get("changelog", [])[:10], "files": files}
        c = data["canonical"]
        cp = label(c["platform"]) if c.get("platform") else "none"
        rows.append((cat, f"| [{data['name']}]({sd.name}/) | v{c['version']} ({cp}, {c['updated']}) | " + " | ".join(cells) + " |"))

    order = list(cats) + ([UNCATEGORIZED] if UNCATEGORIZED not in cats else [])
    members = {c: sorted(e["name"] for e in index if e["category"] == c) for c in order}
    bundle["categories"] = {c: {**cats.get(c, {"label": "Uncategorized",
                                               "description": "Not filed yet. Set one with skills_manage or tools/registry.py category."}),
                                "skills": members[c]} for c in order if members[c] or c in cats}
    bundle["omitted"] = omitted
    used = {c for e in index for c in e.get("requires_connectors", [])}
    bundle["connectors"] = {k: {**v, "skills": sorted(e["name"] for e in index if k in e.get("requires_connectors", []))}
                            for k, v in conns.items() if k in used}
    bundle["redacted"] = [{"hash": r["hash"], "date": r.get("date")} for r in redacted()]
    header = "| Skill | Canonical | " + " | ".join(label(p) for p in plats) + " |"
    rule = "|---|---|" + "---|" * len(plats)
    table = []
    for c in order:
        group = [r for cc, r in rows if cc == c]
        if not group:
            continue
        info = cats.get(c, {"label": "Uncategorized"})
        mcp = f" (pairs with the {info['mcp']})" if info.get("mcp") else ""
        table += [f"### {info['label']}{mcp}", "", header, rule, *group, ""]

    queue = [(e["name"], p) for e in index for p, s in e["platforms"].items()
             if s["state"] in ("behind", "missing") and p in CORE or s["state"] == "behind"]
    queue = sorted(set(queue))
    lines = [
        "# Skill Registry Status", "",
        "Generated by `tools/registry.py`. Do not edit by hand.", "",
        f"Skills tracked: {len(index)}  |  Platforms: {', '.join(label(p) for p in plats)}  |  Copies needing work: {len(queue)}", "",
        *table, "## Port queue", "",
    ]
    lines += [f"- `{n}` to {label(p)}" for n, p in queue] or ["Nothing to port. Every platform is current."]
    lines += ["", "## Omitted from sync", ""]
    lines += [f"- `{o['name']}`" + (f": {o['note']}" if o["note"] else "") for o in omitted] or ["None."]
    lines += ["", f"Redacted (removed from main, refused on re-submission): {len(bundle['redacted'])}"]
    lines += ["", "## Legend", "",
              "- 🟢 current: canonical copy, or a copy whose version and synced_from (when recorded) are at least the canonical version",
              "- 🟠 behind: exists, but its version or the canonical version it was ported from is older",
              "- ⚪ missing: no copy for that platform yet",
              "- 🔴 edited, not bumped: files changed but `skill.json` was not updated", ""]
    (REG / "STATUS.md").write_text("\n".join(lines))
    (REG / "index.json").write_text(json.dumps(index, indent=2, ensure_ascii=False) + "\n")
    (REG / "bundle.json").write_text(json.dumps(bundle, ensure_ascii=False) + "\n")
    build_claude_mirror()
    if problems:
        print("\n".join(problems), file=sys.stderr)
        if check:
            sys.exit(1)
    print(f"OK: {len(index)} skills, {len(plats)} platforms, {len(queue)} copies need work")


def build_claude_mirror():
    if DIST.exists():
        shutil.rmtree(DIST)
    names = []
    for sd in active_skills():
        src = sd / "platforms" / "claude"
        if (src / "SKILL.md").exists():
            shutil.copytree(src, DIST / sd.name)
            names.append(sd.name)
    if not MARKET.exists():
        return
    m = json.loads(MARKET.read_text())
    m["plugins"] = [p for p in m["plugins"] if p["name"] != PLUGIN_NAME]
    m["plugins"].append({
        "name": PLUGIN_NAME,
        "description": "ALL SEEING EYES (@allsxxingeyes) custom skills, auto-built from registry/",
        "source": "./", "strict": False,
        "skills": [f"./dist/claude/{n}" for n in names],
    })
    MARKET.write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n")


def apply_version(sd, platform, note, promote=False, part="patch", force_version=None, synced_from=None):
    """Record a new version for files already in place at registry/<skill>/platforms/<platform>/."""
    data = load(sd) if (sd / "skill.json").exists() else new_record(sd.name)
    pdir = sd / "platforms" / platform
    meta = data["platforms"].get(platform, {})
    canon = data["canonical"]
    if force_version:
        new_v = vstr(vtuple(force_version))
    elif meta.get("version"):
        new_v = bump_version(meta["version"], part)
    else:
        new_v = "1.0.0"
    becomes_canonical = promote or canon.get("platform") in (None, platform)
    if becomes_canonical and vtuple(new_v) <= vtuple(canon["version"]) and canon.get("platform") != platform:
        new_v = bump_version(canon["version"], part)
    # A port starts a new platform at 1.0.0. That number is older than a
    # canonical 2.x or 3.x, so the dashboard would keep the fresh port behind
    # forever. Record it at the canonical version it was ported from.
    if synced_from and vtuple(new_v) < vtuple(synced_from):
        new_v = vstr(vtuple(synced_from))
    rec = {"version": new_v, "updated": today(), "hash": dir_hash(pdir), "entry": entry(platform)}
    if synced_from:
        rec["synced_from"] = synced_from
    data["platforms"][platform] = rec
    if becomes_canonical:
        data["canonical"] = {"platform": platform, "version": new_v, "updated": today()}
    if not data.get("summary"):
        data["summary"] = copy_description(pdir, platform)
    data["changelog"].insert(0, {"version": new_v, "date": today(), "platform": platform,
                                 "note": note or "Updated"})
    data["changelog"] = data["changelog"][:50]
    save(sd, data)
    return new_v, data["canonical"]


def replace_platform_dir(sd, platform, populate):
    """Build the new copy in a temp dir first; swap it in only once it is complete."""
    dest = sd / "platforms" / platform
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(dir=dest.parent, prefix=f".{platform}-"))
    try:
        populate(tmp)
        if not any(tmp.rglob("*")):
            raise ValueError("new copy is empty")
        old = None
        if dest.exists():
            old = dest.with_name(f".{platform}-old")
            if old.exists():
                shutil.rmtree(old)
            dest.rename(old)
        tmp.rename(dest)
        if old:
            shutil.rmtree(old)
    finally:
        if tmp.exists():
            shutil.rmtree(tmp)


def check_names(skill, platform):
    for n in (skill, platform):
        if not NAME_RE.match(n):
            sys.exit(f"Invalid name {n!r}: use lowercase letters, digits and hyphens")
    if platform in RETIRED:
        sys.exit(f"{platform} is retired: nothing to port or save")


def cmd_import(skill, platform, src, note, promote, version=None):
    check_names(skill, platform)
    src = Path(src)
    if not src.is_dir():
        sys.exit(f"Source folder not found: {src}")
    sd = REG / skill
    replace_platform_dir(sd, platform, lambda tmp: shutil.copytree(src, tmp, dirs_exist_ok=True))
    v, c = apply_version(sd, platform, note, promote, force_version=version)
    print(f"{skill}/{platform} -> v{v} (canonical: {c['platform']} v{c['version']})")


def cmd_bump(skill, platform, note, promote, part):
    check_names(skill, platform)
    sd = REG / skill
    if not (sd / "platforms" / platform).exists():
        sys.exit(f"No files at {sd / 'platforms' / platform}")
    v, c = apply_version(sd, platform, note, promote, part)
    print(f"{skill}/{platform} -> v{v} (canonical: {c['platform']} v{c['version']})")


def safe_rel(path):
    p = Path(path)
    if p.is_absolute() or ".." in p.parts or not path.strip():
        raise ValueError(f"unsafe path {path!r}")
    return p


def set_sync(skill, omit, note=None):
    if not NAME_RE.match(skill):
        raise ValueError(f"invalid skill name {skill!r}")
    sd = REG / skill
    if not (sd / "skill.json").exists():
        raise ValueError(f"no skill named {skill!r}")
    d = load(sd)
    if omit:
        d["sync"] = "omitted"
        d["sync_note"] = (note or "").strip()[:200]
    else:
        d.pop("sync", None)
        d.pop("sync_note", None)
    d["sync_changed"] = today()
    save(sd, d)
    return "omitted from sync" if omit else "back in the sync"


def set_category(skill, cat):
    if not NAME_RE.match(skill):
        raise ValueError(f"invalid skill name {skill!r}")
    sd = REG / skill
    if not (sd / "skill.json").exists():
        raise ValueError(f"no skill named {skill!r}")
    if not NAME_RE.match(cat):
        raise ValueError(f"invalid category {cat!r}")
    cats = categories()
    if cat not in cats:
        cats[cat] = {"label": cat.replace("-", " ").title(), "description": ""}
        CATEGORIES.write_text(json.dumps(cats, indent=2, ensure_ascii=False) + "\n")
    d = load(sd)
    d["category"] = cat
    save(sd, d)
    return f"filed under {cat}"


def set_optimized(skill, platform, compatible=None, adapt=None):
    """Set optimized_for, and optionally compatible_with and adapt, on one skill."""
    if not NAME_RE.match(skill):
        raise ValueError(f"invalid skill name {skill!r}")
    sd = REG / skill
    if not (sd / "skill.json").exists():
        raise ValueError(f"no skill named {skill!r}")
    d = load(sd)
    if platform:
        if not NAME_RE.match(platform):
            raise ValueError(f"invalid platform {platform!r}")
        if platform == d.get("canonical", {}).get("platform"):
            d.pop("optimized_for", None)
        else:
            d["optimized_for"] = platform
    if compatible is not None:
        plats = sorted({c.strip() for c in compatible if c.strip()})
        for c in plats:
            if not NAME_RE.match(c):
                raise ValueError(f"invalid platform {c!r}")
        if plats:
            d["compatible_with"] = plats
        else:
            d.pop("compatible_with", None)
    if adapt is not None:
        if adapt not in ("auto", "off"):
            raise ValueError("adapt must be auto or off")
        if adapt == "off":
            d["adapt"] = "off"
        else:
            d.pop("adapt", None)
    d["meta_changed"] = today()
    save(sd, d)
    m = adapt_meta(d)
    extra = f", runs as-is on {', '.join(m['compatible_with'])}" if m["compatible_with"] else ""
    return f"optimized for {m['optimized_for']}{extra}, adapt {'auto' if m['adapt'] else 'off'}"


def set_requires(skill, ids):
    """Set the connectors a skill needs. An empty list clears it."""
    if not NAME_RE.match(skill):
        raise ValueError(f"invalid skill name {skill!r}")
    sd = REG / skill
    if not (sd / "skill.json").exists():
        raise ValueError(f"no skill named {skill!r}")
    known = connectors()
    ids = [i.strip() for i in ids if i and i.strip()]
    for i in ids:
        if i not in known:
            raise ValueError(f"unknown connector {i!r}; add it to registry/connectors.json first")
    d = load(sd)
    if ids:
        d["requires_connectors"] = list(dict.fromkeys(ids))
    else:
        d.pop("requires_connectors", None)
    d["meta_changed"] = today()
    save(sd, d)
    return f"requires {', '.join(ids)}" if ids else "requires no connectors"


def redact(skill, reason):
    """Delete the skill's folder and record only a fingerprint of its name."""
    if not NAME_RE.match(skill):
        raise ValueError(f"invalid skill name {skill!r}")
    sd = REG / skill
    if not sd.exists():
        raise ValueError(f"no skill named {skill!r}")
    shutil.rmtree(sd)
    for extra in (ROOT / "skills" / skill, DIST / skill):
        if extra.exists():
            shutil.rmtree(extra)
    recs = [r for r in redacted() if r.get("hash") != name_hash(skill)]
    recs.append({"hash": name_hash(skill), "date": today(), "reason": (reason or "").strip()[:120]})
    REDACTED.write_text(json.dumps(recs, indent=2, ensure_ascii=False) + "\n")
    return "redacted"


def apply_admin(s):
    """A registry-admin submission from skills_manage: one action on one skill's metadata."""
    op = json.loads(s["files"]["manage.json"])
    action, skill = op.get("action"), op.get("skill", "")
    if not NAME_RE.match(skill):
        raise ValueError("bad skill name")
    if action == "omit":
        return set_sync(skill, True, op.get("note"))
    if action == "include":
        return set_sync(skill, False)
    if action == "category":
        return set_category(skill, op.get("category", ""))
    if action == "optimize":
        return set_optimized(skill, op.get("platform"), op.get("compatible_with"), op.get("adapt"))
    if action == "requires":
        return set_requires(skill, op.get("connectors") or [])
    if action == "redact":
        if op.get("confirm") != f"redact {skill}":
            raise ValueError("redact needs confirm 'redact <name>'")
        return redact(skill, op.get("note") or "redacted from an app")
    raise ValueError(f"unknown action {action!r}")


def cmd_ingest(path):
    """Apply submissions queued by the MCP server. Prints JSON of applied ids."""
    subs = json.loads(Path(path).read_text())
    ledger = REG / "applied.json"
    done = json.loads(ledger.read_text()) if ledger.exists() else []
    seen = set(done)
    applied, skipped = [], []
    for s in sorted(subs, key=lambda x: x.get("received", "")):
        sid = s.get("id")
        if sid in seen:
            continue
        if sid:
            done.append(sid)
            seen.add(sid)
        try:
            skill, platform = s["skill"], s["platform"]
            if not (NAME_RE.match(skill) and NAME_RE.match(platform)):
                raise ValueError("bad skill or platform name")
            if platform == ADMIN_PLATFORM:
                applied.append({"id": sid, "skill": skill, "platform": platform, "version": apply_admin(s)})
                continue
            if platform in RETIRED:
                skipped.append({"id": sid, "reason": f"{platform} is retired"})
                continue
            if is_redacted(skill):
                skipped.append({"id": sid, "reason": "skill was redacted from the registry"})
                continue
            if (REG / skill / "skill.json").exists() and is_omitted(load(REG / skill)):
                skipped.append({"id": sid, "reason": "skill is omitted from sync"})
                continue
            files = s["files"]
            if not files or len(files) > 60:
                raise ValueError("submission needs 1 to 60 files")

            def populate(tmp, files=files):
                for rel, content in files.items():
                    f = tmp / safe_rel(rel)
                    f.parent.mkdir(parents=True, exist_ok=True)
                    f.write_text(content)

            sd = REG / skill
            probe = Path(tempfile.mkdtemp())
            populate(probe)
            unchanged = dir_hash(probe) == dir_hash(sd / "platforms" / platform)
            shutil.rmtree(probe)
            if unchanged:
                skipped.append({"id": sid, "reason": "identical to stored copy"})
                continue
            synced = None
            if s.get("ported_from_canonical") and (sd / "skill.json").exists():
                synced = load(sd)["canonical"]["version"]
            replace_platform_dir(sd, platform, populate)
            v, c = apply_version(sd, platform, s.get("note") or f"Submitted from {label(platform)}",
                                 bool(s.get("promote")), synced_from=synced)
            applied.append({"id": sid, "skill": skill, "platform": platform, "version": v})
        except Exception as e:  # keep going; report the failure back
            skipped.append({"id": sid, "reason": str(e)})
    REG.mkdir(exist_ok=True)
    ledger.write_text(json.dumps(done[-1000:], indent=1) + "\n")
    print(json.dumps({"applied": applied, "skipped": skipped}))


def cmd_fill_hashes(base):
    """Hash copies saved without one, but only if their version moved since BASE."""
    bad = []
    for sd in skills():
        d = load(sd)
        prior = {}
        if base:
            r = subprocess.run(["git", "show", f"{base}:registry/{sd.name}/skill.json"],
                               cwd=ROOT, capture_output=True, text=True)
            if r.returncode == 0:
                prior = json.loads(r.stdout).get("platforms", {})
        changed = False
        for p, meta in d["platforms"].items():
            if meta.get("version") and not meta.get("hash"):
                was = prior.get(p, {})
                if was.get("version") and was["version"] == meta["version"]:
                    bad.append(f"{sd.name}/{p}: files changed but version stayed {meta['version']}")
                    continue
                meta["hash"] = dir_hash(sd / "platforms" / p)
                changed = True
        if changed:
            save(sd, d)
    if bad:
        print("\n".join(bad), file=sys.stderr)
        sys.exit(1)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("status"); s.add_argument("--check", action="store_true")
    b = sub.add_parser("bump"); b.add_argument("skill"); b.add_argument("platform")
    b.add_argument("--note"); b.add_argument("--canonical", action="store_true")
    g = b.add_mutually_exclusive_group(); g.add_argument("--minor", action="store_true"); g.add_argument("--major", action="store_true")
    i = sub.add_parser("import"); i.add_argument("skill"); i.add_argument("platform"); i.add_argument("src")
    i.add_argument("--note"); i.add_argument("--canonical", action="store_true"); i.add_argument("--version")
    n = sub.add_parser("ingest"); n.add_argument("path")
    f = sub.add_parser("fill-hashes"); f.add_argument("--base")
    o = sub.add_parser("omit"); o.add_argument("skill"); o.add_argument("--note")
    inc = sub.add_parser("include"); inc.add_argument("skill")
    c = sub.add_parser("category"); c.add_argument("skill"); c.add_argument("slug")
    r = sub.add_parser("redact"); r.add_argument("skill"); r.add_argument("--reason", required=True)
    op = sub.add_parser("optimize"); op.add_argument("skill"); op.add_argument("platform", nargs="?")
    op.add_argument("--compatible", help="comma-separated platforms that run it as-is; empty string clears")
    op.add_argument("--adapt", choices=["auto", "off"])
    rq = sub.add_parser("requires"); rq.add_argument("skill"); rq.add_argument("ids", nargs="*")
    a = ap.parse_args()
    if a.cmd == "status":
        cmd_status(a.check)
    elif a.cmd == "bump":
        cmd_bump(a.skill, a.platform, a.note, a.canonical, "major" if a.major else "minor" if a.minor else "patch")
    elif a.cmd == "import":
        cmd_import(a.skill, a.platform, a.src, a.note, a.canonical, a.version)
    elif a.cmd == "ingest":
        cmd_ingest(a.path)
    elif a.cmd == "fill-hashes":
        cmd_fill_hashes(a.base)
    elif a.cmd in ("omit", "include", "category", "redact", "optimize", "requires"):
        try:
            if a.cmd == "omit":
                msg = set_sync(a.skill, True, a.note)
            elif a.cmd == "include":
                msg = set_sync(a.skill, False)
            elif a.cmd == "category":
                msg = set_category(a.skill, a.slug)
            elif a.cmd == "optimize":
                comp = None if a.compatible is None else a.compatible.split(",")
                msg = set_optimized(a.skill, a.platform, comp, a.adapt)
            elif a.cmd == "requires":
                msg = set_requires(a.skill, a.ids)
            else:
                msg = redact(a.skill, a.reason)
        except ValueError as e:
            sys.exit(str(e))
        print(f"{a.skill}: {msg}. Run: python tools/registry.py status")


if __name__ == "__main__":
    main()
