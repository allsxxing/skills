#!/usr/bin/env python3
"""
RealSports tracker optimizer.

Input: JSON with slips transcribed from screenshots or pasted props.
  {
    "slips": [
      {
        "id": "slip-1",
        "stake": 5.08,
        "payout": 53.34,
        "pick_type": "4-Pick Power Play",
        "legs": [
          {
            "sport": "NBA",
            "game": "POR vs LAL",
            "game_time": "2026-10-27T22:00:00-05:00",
            "player": "Donovan Clingan",
            "team": "POR",
            "stat": "Pts+Rebs",
            "direction": "OVER",
            "line": 21.5,
            "period": "FULL",
            "modifier": "Demon",
            "original_line": null
          }
        ]
      }
    ]
  }

Output: JSON plus a Markdown handoff packet.
Rules, in order:
  1. Deduplicate exact legs across slips. Keep one copy, list all source slips.
  2. Map the slip stat name to the Real tracker stat name. No guessing.
  3. Never convert an unsupported leg into a wrong equivalent.
     - Double-Double, 1Q, 1H, or any other period split: SKIP, do not
       substitute the full-game version.
     - A sport with no tracker tab (example: tennis): SKIP.
     - A stat with no Real option: SKIP.
  4. Sort CREATE items by game time, then sport, then player.
  5. Flag conflicts: same player, game, stat, and period with a
     different line or direction. Keep both candidates, do not merge them.
  6. Flag slip count mismatches: a "4-Pick" slip must have 4 legs.

Usage:
  python3 optimize_slips.py input.json [--out-dir DIR]
  python3 optimize_slips.py input.json --md handoff.md --json out.json
"""

import argparse
import json
import re
import sys
from collections import OrderedDict
from pathlib import Path

# Sports with a tracker tab observed on realapp.com on Oct 27, 2026.
TRACKER_TABS = {"NFL", "NBA", "WNBA", "CFB", "MLB", "NHL", "CBB", "CWS"}

# Documented in https://docs.realapp.link/basics/real-pro#stat-tracking
# plus NBA options observed in the tracker UI on Oct 27, 2026.
# "observed" means: seen in the UI, not in the docs excerpt. Verify in UI
# before relying on it for a new sport or a new season.
NBA_MAP = {
    "points": ("Points", "docs"),
    "pts": ("Points", "docs"),
    "rebounds": ("Rebounds", "docs"),
    "reb": ("Rebounds", "docs"),
    "rebs": ("Rebounds", "docs"),
    "assists": ("Assists", "docs"),
    "ast": ("Assists", "docs"),
    "asts": ("Assists", "docs"),
    "pts+reb": ("Pts + reb", "docs"),
    "pts+rebs": ("Pts + reb", "docs"),
    "pr": ("Pts + reb", "docs"),
    "pts+ast": ("Pts + ast", "docs"),
    "pts+asts": ("Pts + ast", "docs"),
    "pa": ("Pts + ast", "docs"),
    "ast+reb": ("Ast + reb", "observed"),
    "pts+reb+ast": ("Pts + reb + ast", "docs"),
    "pts+rebs+asts": ("Pts + reb + ast", "docs"),
    "pra": ("Pts + reb + ast", "docs"),
    "3pm": ("3PM", "docs"),
    "3pointersmade": ("3PM", "docs"),
    "threepointersmade": ("3PM", "docs"),
    "blocks": ("Blocks", "observed"),
    "blk": ("Blocks", "observed"),
    "steals": ("Steals", "observed"),
    "stl": ("Steals", "observed"),
    "blks+stls": ("Blks + stls", "observed"),
    "turnovers": ("Turnovers", "observed"),
    "fgmade": ("FG made", "observed"),
    "ftmade": ("FT made", "observed"),
}

NFL_MAP = {
    "receivingyards": ("Receiving Yards", "docs"),
    "recyards": ("Receiving Yards", "docs"),
    "reyds": ("Receiving Yards", "docs"),
    "rushingyards": ("Rushing Yards", "docs"),
    "rushyards": ("Rushing Yards", "docs"),
    "receptions": ("Receptions", "docs"),
    "rec": ("Receptions", "docs"),
    "passingyards": ("Passing Yards", "docs"),
    "passyards": ("Passing Yards", "docs"),
    "passingtds": ("Passing TDs", "docs"),
    "offensivetds": ("Offensive TDs", "docs"),
}

MLB_MAP = {
    "pitchingstrikeouts": ("Pitching strikeouts", "docs"),
    "totalbases": ("Total bases", "docs"),
    "earnedrunsallowed": ("Earned runs allowed", "docs"),
    "hitsallowed": ("Hits allowed", "docs"),
    "hits+runs+rbis": ("Hits + runs + RBIs", "docs"),
    "hittingstrikeouts": ("Hitting strikeouts", "docs"),
}

NHL_MAP = {
    "shotson goal": ("Shots on goal", "docs"),
    "shotson goal".replace(" ", ""): ("Shots on goal", "docs"),
    "hits": ("Hits", "docs"),
    "points": ("Points", "docs"),
    "assists": ("Assists", "docs"),
    "goals": ("Goals", "docs"),
    "saves": ("Saves", "docs"),
    "powerplaypoints": ("Power play points", "docs"),
}

MAPS = {"NBA": NBA_MAP, "NFL": NFL_MAP, "MLB": MLB_MAP, "NHL": NHL_MAP}

# Stats that are real slip stats but have no Real tracker option.
KNOWN_UNSUPPORTED_STATS = {
    "double-double",
    "doubledouble",
    "double double",
    "aces",
    "winner",
    "towin",
    "matchwinner",
}


def norm_stat(raw):
    s = (raw or "").strip().lower()
    s = s.replace("points +", "pts+").replace("pts +", "pts+")
    s = re.sub(r"\s+", "", s)
    s = s.replace("points", "pts") if s.startswith("pts") else s
    # Keep "points" as a key too, by trying both forms in lookup.
    return s


def lookup_stat(sport, raw):
    table = MAPS.get(sport, {})
    key = norm_stat(raw)
    if key in table:
        return table[key]
    # Try the uncompressed form, e.g. "points" for NBA.
    plain = re.sub(r"[^a-z0-9+]", "", (raw or "").lower())
    if plain in table:
        return table[plain]
    if plain in ("points", "pts"):
        return table.get("points", (None, None))
    return (None, None)


def direction_label(direction):
    d = (direction or "").strip().upper()
    if d in ("OVER", "UP", "MORE", ">"):
        return "OVER"
    if d in ("UNDER", "DOWN", "LESS", "<"):
        return "UNDER"
    return d


def optimize(data):
    slips = data.get("slips", [])
    warnings = []
    raw_count = 0
    deduped = OrderedDict()

    for slip in slips:
        legs = slip.get("legs", [])
        raw_count += len(legs)
        pick_type = slip.get("pick_type", "")
        m = re.search(r"(\d+)-Pick", pick_type or "")
        if m and int(m.group(1)) != len(legs):
            warnings.append(
                "Slip %s says %s but has %d legs transcribed. "
                "Check the screenshot again, do not guess the missing leg."
                % (slip.get("id", "?"), pick_type, len(legs))
            )
        for leg in legs:
            sport = (leg.get("sport") or "").strip().upper()
            player = (leg.get("player") or "").strip()
            game = (leg.get("game") or "").strip()
            stat_raw = leg.get("stat") or ""
            direction = direction_label(leg.get("direction"))
            line = leg.get("line")
            period = (leg.get("period") or "FULL").strip().upper()
            real_stat, source = lookup_stat(sport, stat_raw)

            key = (sport, game, player, stat_raw.lower(), direction, line, period)
            # Dedupe on the normalized Real identity, not the raw spelling,
            # so "Pts+Rebs" and "Pts+reb" from two slips collapse to one.
            dedupe_key = (sport, game, player, real_stat or stat_raw, direction, line, period)
            entry = deduped.get(dedupe_key)
            if entry is None:
                entry = {
                    "sport": sport,
                    "game": game,
                    "game_time": leg.get("game_time"),
                    "player": player,
                    "team": leg.get("team"),
                    "stat_raw": stat_raw,
                    "real_stat": real_stat,
                    "stat_source": source,
                    "direction": direction,
                    "line": line,
                    "period": period,
                    "modifier": leg.get("modifier"),
                    "original_line": leg.get("original_line"),
                    "source_slips": [],
                    "status": "CREATE",
                    "reason": "",
                }
                deduped[dedupe_key] = entry
            entry["source_slips"].append(slip.get("id", "?"))

            # Status rules. Order matters: sport, then period, then stat.
            if sport not in TRACKER_TABS:
                entry["status"] = "SKIP"
                entry["reason"] = (
                    "No %s tracker tab observed. Tabs observed Oct 27, 2026: "
                    "NFL, NBA, WNBA, CFB, MLB, NHL, CBB, CWS." % sport
                )
            elif period not in ("", "FULL", "FG"):
                entry["status"] = "SKIP"
                entry["reason"] = (
                    "Period split (%s) is not offered. The tracker dialog "
                    "shows only the full-game stat, with no quarter or half "
                    "selector. Do not substitute the full-game version." % period
                )
            elif norm_stat(stat_raw) in KNOWN_UNSUPPORTED_STATS or real_stat is None:
                entry["status"] = "SKIP"
                entry["reason"] = (
                    "Stat '%s' has no Real tracker option. "
                    "Do not force it into a different stat." % stat_raw
                )

    items = list(deduped.values())

    # Conflicts: same player/game/stat/period, different line or direction.
    groups = {}
    for item in items:
        gkey = (item["sport"], item["game"], item["player"], item["real_stat"] or item["stat_raw"], item["period"])
        groups.setdefault(gkey, []).append(item)
    for gkey, group in groups.items():
        combos = {(i["direction"], i["line"]) for i in group}
        if len(group) > 1 and len(combos) > 1:
            for i in group:
                i.setdefault("conflict_note", (
                    "Conflict: same player/stat/period appears with more "
                    "than one line or direction. Keep each as a separate "
                    "tracker candidate and confirm both with GJ before creating."
                ))

    def sort_key(i):
        return (i["game_time"] or "9999", i["sport"], i["player"], i["real_stat"] or i["stat_raw"])

    create = sorted([i for i in items if i["status"] == "CREATE"], key=sort_key)
    skip = sorted([i for i in items if i["status"] == "SKIP"], key=sort_key)

    total_stake = sum(float(s.get("stake") or 0) for s in slips)
    total_payout = sum(float(s.get("payout") or 0) for s in slips)

    return {
        "slips_in": len(slips),
        "raw_legs": raw_count,
        "distinct_legs": len(items),
        "total_stake": total_stake,
        "total_payout": total_payout,
        "warnings": warnings,
        "create": create,
        "skip": skip,
    }


def fmt_line(item):
    arrow = "OVER" if item["direction"] == "OVER" else "UNDER"
    stat = item["real_stat"] or item["stat_raw"]
    base = "%s, %s: %s %s %s %s" % (
        item["sport"], item["game"], item["player"], arrow, item["line"], stat
    )
    if item.get("modifier"):
        base += " [%s]" % item["modifier"]
    if item.get("original_line"):
        base += " (discounted from %s)" % item["original_line"]
    base += " | sources: %s" % ", ".join(item["source_slips"])
    return base


def to_markdown(result):
    lines = []
    lines.append("# RealSports tracker handoff")
    lines.append("")
    lines.append("Slips in: %d | Raw legs: %d | Distinct legs: %d | "
                 "Create: %d | Skip: %d" % (
                     result["slips_in"], result["raw_legs"],
                     result["distinct_legs"], len(result["create"]),
                     len(result["skip"])))
    lines.append("Total stake: $%.2f | Total payout if all hit: $%.2f" % (
        result["total_stake"], result["total_payout"]))
    lines.append("")
    for w in result["warnings"]:
        lines.append("WARNING: %s" % w)
    if result["warnings"]:
        lines.append("")
    lines.append("## CREATE - in this order (earliest game first)")
    lines.append("")
    if not result["create"]:
        lines.append("None.")
    for i, item in enumerate(result["create"], 1):
        lines.append("%d. %s" % (i, fmt_line(item)))
        if item.get("conflict_note"):
            lines.append("   %s" % item["conflict_note"])
    lines.append("")
    lines.append("## SKIP - do not force into a different tracker")
    lines.append("")
    if not result["skip"]:
        lines.append("None.")
    for item in result["skip"]:
        lines.append("- %s, %s: %s %s %s %s (%s) | %s | sources: %s" % (
            item["sport"], item["game"], item["player"],
            item["direction"], item["line"], item["stat_raw"],
            item["period"], item["reason"], ", ".join(item["source_slips"])))
    lines.append("")
    lines.append("## Browser handoff - copy this block verbatim to the browser task")
    lines.append("")
    lines.append("Sign in to realapp.com with the saved login (account allsxxing).")
    lines.append("Go to Trackers from the main menu. Before creating each item,")
    lines.append("check All trackers: if the exact tracker is already there, skip")
    lines.append("it and report it as already present, do not duplicate it.")
    lines.append("Create the CREATE items grouped by source slip, so each slip")
    lines.append("becomes one multi-leg card (one set): add every leg from one")
    lines.append("slip to the Track stats modal list in a single session (Add")
    lines.append("Over / Add Under per leg, they accumulate under the Individual")
    lines.append("header), then submit once with Track. One submit per slip.")
    lines.append("After each submit, confirm the card appears in the Trackers")
    lines.append("list. Do not place bets,")
    lines.append("do not edit PrizePicks slips, and do not buy or renew Real Pro")
    lines.append("without approval. If Trackers requires inactive Real Pro, stop")
    lines.append("and report that instead of buying. Note for Oct 27, 2026: the")
    lines.append("first saved-login attempt hit a Cloudflare verification failure")
    lines.append("and the second attempt succeeded, so retry once on that error.")
    lines.append("")
    return "\n".join(lines)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("--json", default=None)
    ap.add_argument("--md", default=None)
    ap.add_argument("--out-dir", default=None)
    args = ap.parse_args()

    data = json.loads(Path(args.input).read_text())
    result = optimize(data)
    md = to_markdown(result)

    if args.out_dir:
        out_dir = Path(args.out_dir)
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "optimized.json").write_text(json.dumps(result, indent=2))
        (out_dir / "handoff.md").write_text(md)
    if args.json:
        Path(args.json).write_text(json.dumps(result, indent=2))
    if args.md:
        Path(args.md).write_text(md)
    if not args.json and not args.md and not args.out_dir:
        print(md)
        print("\n--- JSON ---\n")
        print(json.dumps(result, indent=2))
    else:
        print(md)
    return 0


if __name__ == "__main__":
    sys.exit(main())
