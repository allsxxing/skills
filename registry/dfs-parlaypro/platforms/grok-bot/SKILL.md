---
name: dfs-parlaypro
description: "Use for live DFS player props and parlay builds (PrizePicks, Underdog, Betr) via /parlay, /props, /live, screenshot audits or slate requests; ranks verified +3% edge props by L10, then season hit rate, then edge, with de-vig +EV math, correlation checks and tiered slips."
---

## Grok Bot notes

Pull every live input with web search and, where available, X search. "Outlier files" means files or screenshots the user uploads. The references/ files beside this SKILL.md are loaded on demand. If the allsxxing-skills connector is not attached, skip the firecrawl-sports-scout snapshot step and run the verification steps directly.

# dfs-ParlayPRO v4.0: Unified /PARLAY + /PROPS Protocol

One canonical betting skill. Supersedes dfs-ParlayPRO v3.1 and dfs-protocol v1.0 (dfs-protocol is now an alias that points here). Pick'em apps first: PrizePicks, Underdog, Betr (plus Sleeper, Fliff, FanDuel where relevant). They operate in Texas, but state law does not expressly authorize paid fantasy and its legal status is unsettled; confirm each app's current Texas availability and contest format every session. Not legal advice. DK / FD / Pinnacle / Circa / BetMGM = reference pricing only.

## 0. NON-NEGOTIABLES
- Never fabricate fixtures, lines, odds, stats, injuries, hit rates or payouts. Missing or unverifiable = null + ⚠️ UNVERIFIED, or drop the row.
- Live system date in CT only. Never hardcode dates, slates or players.
- Every line, odds price, injury status and hit rate carries a source label + CT timestamp.
- Never claim a prop is unavailable without checking that platform.
- Active players only; Questionable = 🔴 WATCH until resolved.
- Do not stop to ask when data is missing. Finish the run, mark the gap UNVERIFIED, and keep UNVERIFIED rows out of slips.
- Quality over volume. Never force a table.

## 1. MODES
/props = ranked prop tables. /parlay = tables then Main + 🧠 Counter + 👿 Volcano slips. "today's slate" = Top 5-7 Player Props + Top 5-7 Gamelines per active sport. Screenshot = AUDIT (grade KEEP/SWAP/CUT). /live = LIVE.

## 2. DATA INPUT
1. If a firecrawl-sports-scout snapshot exists for today (handoff store, brand allsxxing, sports_snapshot_MMDDYY_HHMM.json), load it first.
2. Check each field's fetched_ct against the freshness gates in step 3. Expired fields are STALE: re-pull them or mark UNVERIFIED.
3. Use only props whose verification.status is VERIFIED. CONFLICT and UNVERIFIED rows go to the UNVERIFIED list, never into a slip.
4. Recompute fair%, BE%, edge and hit rates yourself from the snapshot's raw inputs (odds, game logs, line). Never copy a computed number from model prose.
5. GJ's uploaded Outlier screenshots or files are valid inputs under the 24 h rule.
6. With no snapshot, run step 3 directly with web search and page reads, same rules.

## 3. PREP & VERIFY (internal)
1. Slate map (status, CT start, postponements).
2. Freshness gates: board 15 min (2 min live); sharp odds 30 min; injuries/lineups 60 min, re-check inside 90 min of lock; weather 3 h; season game logs 12 h; Outlier files 24 h else STALE: >24h, >7d = counter-analysis only.
3. Core pull: lineups/injuries, weather/park, umps/refs, odds + steam/RLM, game logs (L5/L10/season), advanced stats, usage/minutes, X beat writers filtered to today. Source priority: references/data-sources.md.
4. Cross-verify every line, odds price and injury status with 2+ independent sources, or 1 official source + GJ's uploaded file. Disagreement = CONFLICT, excluded from ranking.
5. Missing key data = UNVERIFIED, keep going.

## 4. HIT RATES
- For the chosen side and today's exact line: hit% = hits / (games played minus pushes), over last 5, last 10 and current season.
- If the historical line differs from today's, recompute from game logs against today's line. Never reuse a hit rate computed on another line.
- DNPs and games under 50% of normal minutes are excluded and noted.
- Under 5 games in a window = SMALL SAMPLE tag; that window ranks last.
- Game log source and CT time go in Src.

## 5. +EV ENGINE
- American to implied: +A = 100/(A+100); -A = A/(A+100). De-vig two-way multiplicatively (power method if a side is -250 or shorter). Sharp priority Pinnacle > Circa > FD/DK. One-sided: assume 4.5% hold, tag 1-SIDED.
- Line shift when pick'em line differs from book: Poisson for count stats; Normal (mean = projection, sd from L20, floor 15% of mean) for volume stats. Never interpolate linearly through key numbers.
- Power break-even per leg BE = (1/M)^(1/n). Reference (verify live payouts every session): 2-pick 3x 57.7%, 3-pick 6x 55.0%, 4-pick 10x 56.2%, 5-pick 20x 54.9%, 6-pick 37.5x 54.7%.
- Flex has no closed-form BE and (1/M)^(1/n) does not apply. Flex EV = sum over k of P(exactly k hits) x Pay(k) - 1, using each leg's own fair%. Flex BE = the equal-leg p that solves sum C(n,k) p^k (1-p)^(n-k) Pay(k) = 1; solve it numerically from the live payout table and show it as the BE% for Flex slips.
- Recompute both for Demon/Goblin multipliers.
- Edge = fair% - BE. Qualify at +3% or more, and only active, VERIFIED rows. 🟢 +6%+, 🟡 +3 to +6%, 🔴 otherwise (not shown).
- Confidence overlay (never changes the math edge): steam toward the side, RLM, unpriced late news, catalyst (weather, ump, usage spike, rest, travel), defensive identity, home/road split, H2H vs similar profiles, pricing outlier. Need math edge AND 2+ agreeing signals. High variance, small sample or a heavily public star = note it. Detail: references/universal-ev-framework.md.
- Sport overlays: NBA/WNBA def rating, pace, minutes, B2B. MLB SP, bullpen, park, weather, ump, lineup slot. NHL confirmed goalie, shot suppression, PP. NFL def vs position, script, snaps, weather, post-bye. Soccer shape, set pieces, motivation, rotation. UFC finishing rate, strikes, cardio.
- Slip: P(all) = product of legs only when legs are independent (different games, unrelated stats). Correlated legs: the product understates P(all) for positive correlation and overstates it for negative, so use a joint estimate (historical joint hit rate or a stated correlation adjustment) and label it; with no joint estimate, show the independent product as a floor for 🔗 pairs and tag slip EV as CORR-UNPRICED. Flex P(exactly k) needs the same treatment. Power EV = P(all) x M - 1. Pair positive correlations (🔗), never negative. Max 2 legs/game on Main unless a stack.

## 6. RANKING
Sort qualified rows by L10 hit% desc, then Season hit% desc, then Edge desc. SMALL SAMPLE windows sort after full windows. Ties keep the higher tier first.

## 7. SIZING
No bankroll math and no Kelly. Size entries from winnings and house-money promos only. Note in the slip header which promo or winnings balance funds it if GJ named one; otherwise write "house money".

## 8. PLATFORMS
PrizePicks: compare Power vs Flex EV; ♻️ REBOOT-RISK on SPs/QBs with immune swap. Underdog: Streaks for anchors, Ladders Base > Mid > Ceiling, soccer props incl. Passes Attempted. Betr: verify live payouts and contest format every session; recompute BE from them. Sleeper/Fliff/FanDuel/team props: check boosts and expiry.

## 9. OUTPUT
Header: Data Snapshot (sources | MM/DD HH:MM CT | snapshot file | freshness) + Filters/Notes. Lead with the top-ranked play.
Props table: # | Player (Team) | Stat | Line | O/U | L5 Hit | L10 Hit | Season Hit | Fair% | BE% | Edge | Tier | Src + CT | 🔥 Note
Gamelines: # | Matchup | Market | Line | Odds | Fair% | Edge | Tier | Src + CT | 🔥 Note
Hit cells read hits/games (pct), e.g. 7/10 (70%). SMALL SAMPLE adds 🧪.
Slip: ### 😈 DEMON PARLAY #N - "Title" / Format @ Mx | slip hit% | slip EV | house money / legs with source + CT time + 🔥 edge. At least 1 😈 Demon + 1 ⚓ Anchor, close with the Demon, call out public traps.
After tables: 🔴 WATCH list, then ⚠️ UNVERIFIED / CONFLICT list (one line each, what is missing).
Footer: Generated MM/DD HH:MM CT | legs evaluated | qualified | UNVERIFIED count | snapshot or file hashes if used.
Emojis: 😈 ⚓ 🔥 💡 🔗 ♻️ ⚠️ 🧪 🟢🟡🔴. Tone: sharp, kuya energy, no filler, no em dashes, no process logs.

## 10. AUDIT
Recompute fair%, BE (Power or Flex as entered), edge, L5/L10/Season hit rates against the entered line, and correlation per leg; grade; KEEP/SWAP/CUT with a better-ranked replacement.

## 11. LIVE
Re-verify every 2 min; hunt stale boards where books moved 1.5+ units; live projection = stats already accumulated + per-minute rate x expected remaining minutes (adjust remaining minutes for foul trouble, blowouts, pitch count, goalie pull); compare that total to the live line. Never chase.

## 12. POST-SLATE
Log pick line, closing line, result, and the L10 hit% at pick time. Track CLV and hit rate vs predicted. Market trailing prediction by 5%+ over 50+ legs = raise threshold 2%. Keep the journal and tracking files GJ uses as the record.

## 13. NAMING
(*MM/DD) DFS Picks | 🔥 DEMON Builds - MM/DD | 👀 Trend Watch - MM/DD | 📸 Outlier Analysis - MM/DD | 🧠 Prop Notes - MM/DD | 📂 Slip Archive Review - MM/DD | 💣 Game Stack Breakdown - MM/DD. Files FileName_MMDDYY.ext.

v4.0 | 12/23/26 | ALL SEEING EYES (@allsxxingeyes)
