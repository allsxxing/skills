## Name
firecrawl-sports-scout

## Description
Read-only sports data collector for the betting skills. Use when dfs-parlaypro needs today's slate, pick'em lines, sharp odds and movement, L5/L10/season game logs, injuries, live scores or weather; outputs a timestamped, source-tagged JSON snapshot plus a short Markdown summary.

## Instructions

### Triggers
When dfs-parlaypro needs today's slate, pick'em lines, sharp odds and movement, L5/L10/season game logs, injuries, live scores or weather, or when GJ asks for a sports snapshot.

Note for this port: the Firecrawl tool names in this skill (firecrawl_search, firecrawl_map, firecrawl_scrape, firecrawl_job_create, firecrawl_agent, firecrawl_credit_usage and the rest) exist only when a Firecrawl connector is attached. If they are missing, use Google Search and page reading for the same steps, skip the credit and maxCredits steps (note that in the summary), and keep every verification rule, the schema and the output contract unchanged. Without the allsxxing-skills connector, return the JSON snapshot and Markdown summary in your reply instead of calling handoff_push.

### firecrawl-sports-scout v0.1

Collects verified, timestamped, structured inputs for dfs-parlaypro. Research only: never places bets, never logs in to a sportsbook or pick'em app, never bypasses a paywall, login or bot check. Times in CT, live system date only.

### 0. PREFLIGHT
1. List this app's Firecrawl tools. Expected: firecrawl_search, firecrawl_map, firecrawl_scrape, firecrawl_job_create / firecrawl_job_status / firecrawl_job_export, firecrawl_agent / firecrawl_agent_status, firecrawl_credit_usage. There is no firecrawl_extract; structured extraction = firecrawl_scrape formats ["parse"] or ["network"], or firecrawl_agent with a JSON schema. If a tool is missing, skip the step that needs it and say so in the summary.
2. Call firecrawl_credit_usage. Record the starting balance.
3. Credit cap: GJ's cap for the run if he gave one, else 100 credits. Pass maxCredits on every firecrawl_agent call. Stop fetching when the cap is reached and mark the rest UNVERIFIED.
4. Never create a firecrawl_monitor without GJ's yes (it schedules recurring checks and may notify).

### 1. PIPELINE
1. Discover: firecrawl_search with includeDomains per source tier and a recency filter to find today's slate, injury report and prop pages. firecrawl_map with a search term to find player game-log URLs on a known site. Never hardcode guessed URLs; confirm paths with map.
2. Fetch known pages: firecrawl_scrape. maxAge 0 for live boards and live scores; otherwise maxAge = the freshness gate (section 4). formats ["markdown"] to read, ["parse"] with CSS rules for stable tables, ["network"] with URL globs to capture JSON feeds, waitFor for JS boards.
3. Batch: 3+ URLs or queries go through firecrawl_job_create (deduped), then firecrawl_job_status / firecrawl_job_export.
4. Unknown URLs or data spread over several sites: firecrawl_agent with the schema in section 3, seed urls, strictConstrainToURLs true when sources are known, effort low or medium, maxCredits set. Poll firecrawl_agent_status until completed or failed. Reuse threadId for follow-ups.
5. Change tracking (optional): firecrawl_scrape formats ["changeTracking"] on injury and line pages between checks. Monitors only on GJ's yes.
6. Normalize and verify: map into the schema, attach source URL + CT fetch time to every field, cross-check per section 5. Compute hit rates and edge in code (the script in section 7), never in prose.
7. Hand off: handoff_push brand allsxxing, sports_snapshot_MMDDYY_HHMM.json and sports_snapshot_MMDDYY_HHMM.md.

### 2. SOURCE TIERS (public pages only)
| Tier | Use | Sources |
|---|---|---|
| A. Official stats | game logs, box scores, schedules, injuries | ESPN, NBA.com, NFL.com, MLB.com / Baseball Savant, NHL.com, WNBA.com, official injury reports |
| B. Stats and research | L5/L10/season splits, matchup data | Realapp.io, Outlier.bet, Stathead, FanGraphs, Rotowire, Covers |
| C. Reference pricing | de-vig base, line movement, steam/RLM | Pinnacle, Circa, DraftKings, FanDuel, BetMGM, Action Network |
| D. Pick'em boards | target lines and payouts | PrizePicks, Underdog, Betr (plus Sleeper, Fliff, FanDuel) |
| E. News | late scratches, lineups | Rotowire, team sites, verified beat writers on X |
- A gated or login page = field UNVERIFIED, fall back to Tier A. GJ's uploaded Outlier screenshots or files are valid (24 h rule).
- Check each source's terms allow automated reading before first use; skip any that disallow it and note it.
- Prefer Tier A pages and parse rules over agent runs.

### 3. SNAPSHOT SCHEMA
Pass as the schema argument to firecrawl_agent. Unknown values are null, never guessed.
```json
{
  "snapshot": {"generated_ct": "YYYY-MM-DD HH:MM CT", "slate_date_ct": "YYYY-MM-DD", "sports": ["NBA"],
    "sources_used": [{"name": "ESPN", "url": "...", "fetched_ct": "...", "fresh": true}]},
  "games": [{"game_id": "...", "sport": "NBA", "away": "...", "home": "...", "start_ct": "...",
    "status": "pre|live|final|postponed",
    "weather": {"temp_f": null, "wind_mph": null, "precip": null, "src": null},
    "live_score": {"away": null, "home": null, "period": null, "clock": null, "src": null, "fetched_ct": null}}],
  "props": [{"player": "...", "team": "...", "opponent": "...", "game_id": "...",
    "platform": "PrizePicks|Underdog|Betr|Sleeper|Fliff|FanDuel", "stat": "Points", "line": 24.5,
    "side_evaluated": "Over|Under", "line_type": "standard|demon|goblin|boost",
    "platform_line_src": "...", "platform_line_ct": "...",
    "reference_odds": {"over": null, "under": null, "book": "Pinnacle", "src": "...", "fetched_ct": "..."},
    "line_movement": {"open_line": null, "current_line": null, "steam": false, "rlm": false, "src": "..."},
    "hit_rates": {"l5": {"hits": 0, "games": 0, "pushes": 0, "pct": null},
      "l10": {"hits": 0, "games": 0, "pushes": 0, "pct": null},
      "season": {"hits": 0, "games": 0, "pushes": 0, "pct": null},
      "computed_against_line": 24.5, "log_src": "..."},
    "game_log_last10": [{"date": "...", "opp": "...", "value": null, "minutes": null}],
    "injury_status": "active|questionable|doubtful|out|unknown", "injury_src": "...", "injury_ct": "...",
    "fair_pct": null, "breakeven_pct": null, "edge_pct": null, "tier": "green|yellow|red",
    "verification": {"sources_count": 0, "status": "VERIFIED|UNVERIFIED|CONFLICT|STALE", "notes": ""}}],
  "injuries": [{"player": "...", "team": "...", "status": "...", "detail": "...", "src": "...", "fetched_ct": "..."}],
  "credits": {"firecrawl_used": 0, "budget": 100, "start_balance": null, "end_balance": null}
}
```

### 4. CACHING AND CREDITS
- Freshness gates (match dfs-parlaypro v4.0): boards 15 min (2 min live), sharp odds 30 min, injuries/lineups 60 min (re-check inside 90 min of lock), weather 3 h, season logs 12 h.
- maxAge: live 0; pregame boards up to 15 min; injuries up to 60 min; season logs up to 12 h.
- One fetch per URL per window; dedupe before batching; firecrawl_job_create for 3+ URLs.
- maxCredits on every agent run; firecrawl_credit_usage before and after; log both in credits.
- On 429 or an error, back off; at most 2 retries per URL, then UNVERIFIED.

### 5. VERIFICATION RULES
1. Every numeric field carries a source URL and CT fetch time. No source = UNVERIFIED.
2. Lines, odds and injury status need 2 independent sources, or 1 official source + GJ's uploaded file. Disagreement = CONFLICT, excluded from ranking.
3. Never infer a line, injury status or result. Missing = null + UNVERIFIED.
4. Player must be on today's slate and active; Questionable = WATCH.
5. Hit rates are recomputed from game logs against today's exact line and side (hits / (games minus pushes); DNPs excluded; under 5 games = SMALL SAMPLE).
6. CT times only; live system date only.
7. Status claims read "(per <source>, checked <time CT>)".
8. Confirm Texas availability of each pick'em app per session.
9. Run the section 7 script's validate command on the snapshot before handing off; fix or tag every problem it lists.

### 6. OUTPUT CONTRACT
- sports_snapshot_MMDDYY_HHMM.json (section 3 schema).
- sports_snapshot_MMDDYY_HHMM.md: slate summary; VERIFIED prop candidates sorted by L10 hit%, then season hit%, then edge; WATCH list; UNVERIFIED / CONFLICT list; credits used (start, end, cap).
- Nothing is posted or sent anywhere else. No bets, no monitors, no logins.

### 7. HELPER SCRIPT (scout_tools.py)
Run it in code execution if you have it. Without code execution, apply the same checks by hand: hit rate window = hits / (games played minus pushes) after dropping DNPs, under 5 games = SMALL SAMPLE; and every check in validate() below.
```python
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
```

v0.1 | 12/23/26 | ALL SEEING EYES (@allsxxingeyes)
