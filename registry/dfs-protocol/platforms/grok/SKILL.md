---
name: dfs-protocol
description: Unified DFS betting protocol for today's sports slate. Combines full /PARLAY and /PROPS workflows with live data verification, Universal +EV framework, and AGENTS.md table formats. Activate on /parlay, /props, parlay protocol, props protocol, today's props, DFS slate, player props, build a slip, or similar requests for +EV analysis and picks.
---

# DFS Protocol (Unified /PARLAY + /PROPS)

**Authoritative source**: Align all analysis and output to the PrizePicks DFS Betting Analyst Workspace rules in AGENTS.md. Dynamic current-date slate only. Never hardcode dates, sports, or inactive players.

**Mode Detection**:
- `/props`, "player props", "today's props", "props protocol" → **Props Mode** (Player Props tables primary; include Gameline tables if data supports)
- `/parlay`, "build a slip", "parlay protocol", "execute parlay", generic "today's slate" with no specifics → **Parlay Mode** (tables first, then offer or build Demon/Goblin slips)
- Default for any slate request: Top 5–7 Player Props + Top 5–7 Gameline Props per active sport, ranked by +EV

## STEP 1: PREP & VERIFY (INTERNAL ONLY — NEVER OUTPUT)

Execute in parallel tool batches. Do not emit tables, slips, or process notes until Step 2.

1. **Map Active Slate**
   - Determine current date (system time) and active sports/games via web_search / browse_page (ESPN, league sites, "MLB schedule today", etc.).
   - Include only sports with live or upcoming games and deep prop markets. Skip inactive or low-volume.
   - Note start times, status (pre/live), doubleheaders, postponements.

2. **Core Data Pull**
   - Lineups / injuries / scratches: Rotowire, ESPN, official sources, X beat writers (current-date filter).
   - Weather (outdoor): park-specific wind/temp/precip.
   - Umpires/refs where relevant (MLB ump tendencies, etc.).
   - Odds & movement: DraftKings, FanDuel, Pinnacle, Action Network. Capture best price + any steam/RLM.
   - Player props focus by sport (Ks/hits/HR/total bases MLB; points/rebounds/PRA WNBA/NBA; method/strikes UFC; goals/shots soccer; etc.).
   - Advanced stats & projections: Baseball Savant, FanGraphs, Opta, UFC Stats, usage rates, xStats.
   - X Intelligence: keyword + semantic searches with current-date `since:` filter. Prioritize verified / high-signal accounts for injuries, steam, sharp money, usage changes.
   - See `references/data-sources.md` for full priority list and Context7 Odds-API guidance.

3. **Apply Universal +EV Framework**
   - Load and follow `references/universal-ev-framework.md` exactly.
   - Compute True Prob → de-vig Implied → Base Edge → Adjustments → Qualify only >+3–4% with verification.
   - Rank all qualified selections highest Adjusted +EV → lowest.
   - Flag correlations for potential same-game parlay construction (internal).

4. **Quality Gate**
   - Active players only. Reject scratches, DNPs, inactive sports.
   - Cross-verified ≥2 sources. Fresh data preferred.
   - If data missing or ambiguous on a key market, pause and ask user for clarification before Step 2.

## STEP 2: GENERATE OUTPUT (DIRECT & CLEAN)

**No internal logging.** Lead directly with tables or slips. Sharp analyst tone. Emojis only as structural cues (🧠 Demon, 🤖 Goblin).

### Primary Deliverable — Prop Tables (Default)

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

### Secondary — Parlay / Slip Mode (`/parlay` or explicit slip request)

After tables (or directly if pure slip request), build:

### 🧠 DEMON / 🤖 GOBLIN PARLAY #[#] – “[Custom Slip Name]”
- Format: [#] Pick Power Play (e.g. 3 Pick = 5x, 4 Pick = 10x)
- Must mix ≥1 🧠 Demon Prop (sharp edge / high-upside) + ≥1 🤖 Goblin/Anchor Prop (safe, sneaky value)

#### 🎯 Picks Format:
1. **Player Name (Team)** – [Stat Type] Over/Under [Line] 🧠 / 🤖  
   - 🔥 Note: [Framework-driven edge: trend, injury, matchup, steam, etc.]

#### ➕ ADD-ONS (offer as toggles)
- 💡 Optional Swaps – safer pivots
- 🧠 Counter Build – higher floor alternate
- 😈 Volcano Mode – max-risk correlation stack

**Platform overlays** (PrizePicks reboot risk on SP/QB, Underdog streak/ladder, Sleeper team totals, etc.) apply when building slips.

### Chat Naming
Default: `(*MM/DD) DFS Picks` using current date. Variants: `🔥 DEMON Builds – MM/DD`, `👀 Trend Watch – MM/DD` as appropriate.

## Execution Notes
- Always run full Step 1 internally before any output.
- Prefer parallel tool calls (web_search, browse_page, x_keyword_search, x_semantic_search, Context7 for Odds API docs when helpful).
- Quality over volume. Better 3 rock-solid +EV than 8 marginal.
- Evolve sources via updates; never invent data.
- Follow AGENTS.md style rules strictly for final response formatting.
