# Data Sources and Tooling Priority

Live, current-date data only. Never hardcoded dates, inactive sports or players.

## Tier A. Official stats (game logs, box scores, schedules, injuries)
ESPN, NBA.com, NFL.com, MLB.com / Baseball Savant, NHL.com, WNBA.com, official league injury reports.

## Tier B. Stats and research (L5/L10/season splits, matchup data)
Outlier.bet, Realapp.io, Stathead, FanGraphs, Rotowire, Covers. Public pages only; a gated page = UNVERIFIED, fall back to Tier A.
- MLB: Baseball Savant (xBA, xSLG, xK%), FanGraphs splits and park factors, UmpScorecards.
- NBA / WNBA: usage, defensive ratings, advanced box scores, minutes trends.
- NFL: Next Gen Stats, target share, red-zone usage, PFF grades where public.
- Soccer: Opta xG, Transfermarkt injuries and suspensions, set-piece data.
- UFC: UFC Stats, Sherdog, finishing rates, significant strikes.
- Weather for outdoor parks: wind, temp, precip.

## Tier C. Reference pricing (de-vig base, line movement, steam/RLM)
Pinnacle, Circa, DraftKings, FanDuel, BetMGM, Caesars, Action Network, OddsPortal.
Structured odds docs (optional, for targeting only, never invent keys): Odds-API.io and The Odds API V4 via Context7 where that tool exists.

## Tier D. Pick'em boards (targets)
PrizePicks, Underdog, Betr, plus Sleeper, Fliff, FanDuel where relevant.

## Tier E. News (late scratches, lineups)
Rotowire, team sites, verified beat writers on X (current-date since: filter). Sharp signal accounts and "steam", "RLM", "sharp money" searches are confidence signals, not proof.

## Freshness
Board 15 min (2 min live), sharp odds 30 min, injuries/lineups 60 min (re-check inside 90 min of lock), weather 3 h, season logs 12 h, Outlier files 24 h.

## Quality gate
Only output rows that pass references/universal-ev-framework.md and are confirmed active on today's slate.
