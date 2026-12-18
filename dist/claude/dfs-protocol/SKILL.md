---
name: dfs-protocol
description: Unified DFS betting protocol for today's sports slate. Combines full /PARLAY and /PROPS workflows with live data verification, the Universal +EV framework, and AGENTS.md table formats. Use on /parlay, /props, parlay protocol, props protocol, today's props, DFS slate, player props, build a slip, or similar requests for +EV analysis and picks.
---

# DFS Protocol (Unified /PARLAY + /PROPS)

**Authoritative source**: Align all analysis and output to the PrizePicks DFS Betting Analyst Workspace rules in AGENTS.md (if it is in context). Dynamic current-date slate only. Never hardcode dates, sports, or inactive players.

**Mode Detection**:
- `/props`, "player props", "today's props", "props protocol" → **Props Mode** (Player Props tables primary; include Gameline tables if data supports)
- `/parlay`, "build a slip", "parlay protocol", "execute parlay", generic "today's slate" with no specifics → **Parlay Mode** (tables first, then offer or build Demon/Goblin slips)
- Default for any slate request: Top 5-7 Player Props + Top 5-7 Gameline Props per active sport, ranked by +EV

## STEP 1: PREP & VERIFY (INTERNAL ONLY, NEVER OUTPUT)

Execute in parallel tool batches. Do not emit tables, slips, or process notes until Step 2.

1. **Map Active Slate**
   - Determine current date (system time) and active sports/games via web search and page fetch (ESPN, league sites, "MLB schedule today", etc.).
   - Include only sports with live or upcoming games and deep prop markets. Skip inactive or low-volume.
   - Note start times, status (pre/live), doubleheaders, postponements.

2. **Core Data Pull**
   - Lineups / injuries / scratches: Rotowire, ESPN, official sources, X beat writers (current-date filter).
   - Weather (outdoor): park-specific wind/temp/precip.
   - Umpires/refs where relevant (MLB ump tendencies, etc.).
   - Odds & movement: DraftKings, FanDuel, Pinnacle, Action Network. Capture best price + any steam/RLM.
   - Player props focus by sport (Ks/hits/HR/total bases MLB; points/rebounds/PRA WNBA/NBA; method/strikes UFC; goals/shots soccer; etc.).
   - Advanced stats & projections: Baseball Savant, FanGraphs, Opta, UFC Stats, usage rates, xStats.
   - X Intelligence: keyword + semantic searches with current-date `since:` filter. Prioritize verified / high-signal accounts for injuries, steam, sharp money, usage changes. (Claude has no native X search: use web search targeting X posts and the named accounts, and say when X coverage is thin.)
   - Full source priority list and Context7 Odds-API guidance are in the Data Sources section below.

3. **Apply Universal +EV Framework**
   - Follow the Universal +EV Framework section below exactly.
   - Compute True Prob → de-vig Implied → Base Edge → Adjustments → Qualify only >+3-4% with verification.
   - Rank all qualified selections highest Adjusted +EV → lowest.
   - Flag correlations for potential same-game parlay construction (internal).

4. **Quality Gate**
   - Active players only. Reject scratches, DNPs, inactive sports.
   - Cross-verified ≥2 sources. Fresh data preferred.
   - If data missing or ambiguous on a key market, pause and ask user for clarification before Step 2.

## STEP 2: GENERATE OUTPUT (DIRECT & CLEAN)

**No internal logging.** Lead directly with tables or slips. Sharp analyst tone. Emojis only as structural cues (🧠 Demon, 🤖 Goblin).

### Primary Deliverable: Prop Tables (Default)

For each active sport:

### 🏅 Top 5-7 Player Props: [Sport Name]
*(Ranked Highest to Lowest +EV)*
| Rank | Player (Team) | Market / Stat | Line | O/U | +EV% | Edge/Note 🔥 |
|:---:|:---|:---|:---:|:---:|:---:|:---|
| 1 | ... | ... | ... | ... | ... | ... |

### 🏟️ Top 5-7 Gameline Props: [Sport Name]
*(Ranked Highest to Lowest +EV)*
| Rank | Matchup | Market | Line | Odds | +EV% | Edge/Note 🔥 |
|:---:|:---|:---|:---:|:---:|:---:|:---|
| 1 | ... | ... | ... | ... | ... | ... |

- Rank strictly by Adjusted +EV descending.
- Use best available odds.
- Keep columns concise for mobile.
- If a sport has fewer than 3 qualified, still show verified ones or omit the table. Never force.

### Secondary: Parlay / Slip Mode (`/parlay` or explicit slip request)

After tables (or directly if pure slip request), build:

### 🧠 DEMON / 🤖 GOBLIN PARLAY #[#] - "[Custom Slip Name]"
- Format: [#] Pick Power Play (e.g. 3 Pick = 5x, 4 Pick = 10x)
- Must mix ≥1 🧠 Demon Prop (sharp edge / high-upside) + ≥1 🤖 Goblin/Anchor Prop (safe, sneaky value)

#### 🎯 Picks Format:
1. **Player Name (Team)** - [Stat Type] Over/Under [Line] 🧠 / 🤖
   - 🔥 Note: [Framework-driven edge: trend, injury, matchup, steam, etc.]

#### ➕ ADD-ONS (offer as toggles)
- 💡 Optional Swaps: safer pivots
- 🧠 Counter Build: higher floor alternate
- 😈 Volcano Mode: max-risk correlation stack

**Platform overlays** (PrizePicks reboot risk on SP/QB, Underdog streak/ladder, Sleeper team totals, etc.) apply when building slips.

### Chat Naming
Default: `(*MM/DD) DFS Picks` using current date. Variants: `🔥 DEMON Builds - MM/DD`, `👀 Trend Watch - MM/DD` as appropriate.

## Execution Notes
- Always run full Step 1 internally before any output.
- Prefer parallel tool calls (web search, page fetch, Context7 for Odds API docs when helpful).
- Quality over volume. Better 3 rock-solid +EV than 8 marginal.
- Evolve sources via updates; never invent data.
- Follow AGENTS.md style rules strictly for final response formatting.

---

# Reference: Data Sources & Tooling Priority

Always prioritize live, current-date data. Never use hardcoded historical dates or inactive sports/players.

## Primary Odds & Lines
- Public boards: DraftKings, FanDuel, BetMGM, Caesars, Pinnacle (via page fetch or web search "current [prop] odds")
- Aggregators: Action Network, OddsPortal, Covers
- **Enhanced via Context7**: For structured API access or endpoint details, resolve and query:
  - Odds-API.io (`/websites/odds-api_io`): 265+ books, player props, near real-time
  - The Odds API V4 (`/websites/the-odds-api_liveapi_guides_v4`): sports keys, event odds, player props via /events/{id}/odds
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
- Odds / lineups / news: Prefer <30-60 min old for live or near-start games
- Re-pull if data appears stale
- For live games: Use current score + live markets only if edge persists

## Context7 Usage
When needing precise API endpoints, market keys, or code examples for odds/player props:
1. Call the Context7 resolve-library-id tool with libraryName "Odds API" or "The Odds API"
2. Then the Context7 query-docs tool with the returned libraryId and a focused query (e.g. "player props markets for baseball_mlb")
Use results to improve fetch/search targeting or to understand available markets. Do not invent API keys; public tools remain primary.

## Quality Gate
Only output selections that pass the Universal +EV Framework (below) and are confirmed active on today's slate.

---

# Reference: Universal +EV Analysis Framework

Apply this framework to EVERY candidate prop or gameline before ranking or outputting.

## 1. True Probability Estimation
Blend ≥2 independent sources/models:
- Advanced metrics (xStats, usage rates, defensive ratings, finishing rates, park/ump factors)
- Recent form + situational splits (home/away, rest, travel, weather, matchup history)
- Projection systems (Steamer, ZiPS, Opta xG, etc.) where available
- Adjust for confirmed lineup/role changes, injuries, or usage spikes

Example (MLB pitcher K): (recent K/9 + xK% + opponent wRC+/K rate vs L/R + park factor + ump historical K tendency) → blended true prob.

## 2. Implied Probability & Vig
- Convert best available American odds to implied probability.
- Subtract estimated vig/overround (typically 4-6% for player props; lower for main lines at sharp books like Pinnacle).
- Use the sharpest available line (Pinnacle / Circa preferred when present; otherwise best of DK/FD/MGM).

Formula (American odds):
- Positive odds: implied = 100 / (odds + 100)
- Negative odds: implied = |odds| / (|odds| + 100)
- Then de-vig by distributing the overround proportionally or using power method if multi-way.

## 3. Base Edge %
Base Edge = (True Prob − De-vigged Implied Prob) × 100

## 4. Adjustments (add or subtract edge points)
| Signal | Adjustment |
|--------|------------|
| Steam / sharp money toward the side (especially from Pinnacle or known sharp books) | +1 to +3 |
| Reverse line movement (public on one side, line moves opposite) | +2 to +4 |
| Late injury / scratch / news not fully priced in | +2 to +5 |
| Confirmed catalyst (weather, ump, usage spike, revenge, travel, rest) | +1 to +3 |
| High variance market or small sample | −1 to −2 |
| Public narrative / star player heavily overbet | −1 to −2 fade |
| Conflicting data or stale sources | Reject |

## 5. Qualification Threshold
- Adjusted Edge > +4% (or > +3% with ≥2 confirming independent signals)
- Data cross-verified from ≥2 independent sources
- Player/team must be active on the current slate (no DNPs, scratches, inactive)
- Prefer pre-game; for live, only if current game state + live odds still support the edge

## 6. Ranking
Sort all qualified selections highest Adjusted +EV → lowest. Group by sport for output tables.

## 7. Platform Overlays (PrizePicks / Underdog / Sleeper)
- PrizePicks: Flag SP/QB for DNP/reboot risk; prefer reboot-immune alts when edge exists.
- Underdog: Prioritize low-variance for streaks; ladder structure for progressive.
- Note correlation for same-game parlays (e.g., pitcher K Over + team Under total).
- Never force volume. Quality > quantity.
