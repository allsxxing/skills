# Data Sources & Tooling Priority

Always prioritize live, current-date data. Never use hardcoded historical dates or inactive sports/players.

## Primary Odds & Lines
- Public boards: DraftKings, FanDuel, BetMGM, Caesars, Pinnacle (via browse_page or web_search "current [prop] odds")
- Aggregators: Action Network, OddsPortal, Covers
- **Enhanced via Context7**: For structured API access or endpoint details, resolve and query:
  - Odds-API.io (`/websites/odds-api_io`) — 265+ books, player props, near real-time
  - The Odds API V4 (`/websites/the-odds-api_liveapi_guides_v4`) — sports keys, event odds, player props via /events/{id}/odds
- Prefer best available price across books. Capture line movement when possible.

## Lineups, Injuries, News
- Rotowire, ESPN injury reports, official league sites, team beat writers
- X (priority Community Lists / verified): from:JeffPassan, from:Ken_Rosenthal, from:Rotowire, team accounts, beat writers. Use since:YYYY-MM-DD (current) + keywords (lineup, scratch, injury, DNP)
- Confirm "active / confirmed" vs probable. Reject if status unclear.

## Advanced Stats & Projections
- **MLB**: Baseball Savant (xBA, xSLG, xK%, pitch tracking), FanGraphs (splits, park factors), UmpScorecards
- **NBA / WNBA**: Usage rates, defensive ratings, advanced box scores, recent form
- **NFL**: PFF grades, Next Gen Stats, target share, red-zone usage
- **Soccer / FIFA**: Opta xG, Transfermarkt injuries/suspensions, set-piece data
- **UFC / MMA**: UFC Stats, Sherdog, finishing rates, significant strikes, cardio metrics
- Weather (outdoor sports): Wind, temp, precip for park factors

## X / Social Intelligence (Critical Edge Source)
- Keyword + semantic searches with current date filter
- Sharp signals: from:ActionNetworkHQ, from:VSiN, from:PFF, "steam", "sharp money", "RLM", "line movement"
- Prop-specific: "best prop today", "sharp on [player] [stat]"
- Min engagement filters for signal quality

## Freshness Rules
- Odds / lineups / news: Prefer <30–60 min old for live or near-start games
- Re-pull if data appears stale
- For live games: Use current score + live markets only if edge persists

## Context7 Usage
When needing precise API endpoints, market keys, or code examples for odds/player props:
1. Call context7___resolve-library-id with libraryName "Odds API" or "The Odds API"
2. Then context7___query-docs with the returned libraryId and a focused query (e.g. "player props markets for baseball_mlb")
Use results to improve browse/web_search targeting or to understand available markets. Do not invent API keys; public tools remain primary.

## Quality Gate
Only output selections that pass the Universal +EV Framework (see universal-ev-framework.md) and are confirmed active on today's slate.
