#!/usr/bin/env python3
"""firecrawl-sports-scout helpers: hit rates against an exact line, and snapshot checks.

Usage:
  scout_tools.py hitrates LOG.json LINE SIDE   # LOG = [{"date","value","minutes","dnp"}...] newest first
  scout_tools.py validate SNAPSHOT.json        # prints problems, exit 1 if any
"""
import json
import sys

NUM_FIELDS = ("line", "fair_pct", "breakeven_pct", "edge_pct")


def window(games, n, line, side):
    played = [g for g in games if not g.get("dnp") and g.get("value") is not None]
    if n:
        played = played[:n]
    hits = pushes = 0
    for g in played:
        v = float(g["value"])
        if v == line:
            pushes += 1
        elif (v > line) == (side == "Over"):
            hits += 1
    denom = len(played) - pushes
    return {
        "hits": hits,
        "games": len(played),
        "pushes": pushes,
        "pct": round(hits / denom, 3) if denom else None,
        "small_sample": len(played) < 5,
    }


def hit_rates(games, line, side, season_games=None):
    return {
        "l5": window(games, 5, line, side),
        "l10": window(games, 10, line, side),
        "season": window(season_games if season_games is not None else games, 0, line, side),
        "computed_against_line": line,
    }


def validate(snap):
    problems = []
    for key in ("snapshot", "games", "props", "injuries", "credits"):
        if key not in snap:
            problems.append(f"missing top-level key: {key}")
    for i, p in enumerate(snap.get("props", [])):
        tag = f"props[{i}] {p.get('player')}"
        status = (p.get("verification") or {}).get("status")
        if status not in ("VERIFIED", "UNVERIFIED", "CONFLICT", "STALE"):
            problems.append(f"{tag}: bad verification.status {status!r}")
        if p.get("line") is not None and not (p.get("platform_line_src") and p.get("platform_line_ct")):
            problems.append(f"{tag}: line has no source or CT time")
        ro = p.get("reference_odds") or {}
        if (ro.get("over") is not None or ro.get("under") is not None) and not (ro.get("src") and ro.get("fetched_ct")):
            problems.append(f"{tag}: odds have no source or CT time")
        hr = p.get("hit_rates") or {}
        if hr and hr.get("computed_against_line") != p.get("line"):
            problems.append(f"{tag}: hit rates not computed against today's line")
        if hr and not hr.get("log_src"):
            problems.append(f"{tag}: hit rates have no game log source")
        if status == "VERIFIED" and (p.get("verification") or {}).get("sources_count", 0) < 2:
            problems.append(f"{tag}: VERIFIED with fewer than 2 sources")
        if p.get("injury_status") not in (None, "unknown") and not (p.get("injury_src") and p.get("injury_ct")):
            problems.append(f"{tag}: injury status has no source or CT time")
    return problems


def main(argv):
    if len(argv) >= 4 and argv[1] == "hitrates":
        games = json.load(open(argv[2]))
        print(json.dumps(hit_rates(games, float(argv[3]), argv[4] if len(argv) > 4 else "Over"), indent=2))
        return 0
    if len(argv) == 3 and argv[1] == "validate":
        probs = validate(json.load(open(argv[2])))
        print("\n".join(probs) if probs else "OK")
        return 1 if probs else 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
