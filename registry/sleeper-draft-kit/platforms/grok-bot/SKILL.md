---
name: sleeper-draft-kit
description: Prepare a personalized Sleeper fantasy football draft strategy and pick-ordered cheat sheet using live LeagueLoom league data plus consensus projections and ADP. Triggers on draft prep, draft strategy, draft cheat sheet, pre-draft plan, keepers and ADP, positional tiers for my league, my draft slot plan, or similar.
---

## Grok Bot notes

This copy runs in Grok Bot as a skill. Tool names below (fx_*, skills_*, leagueloom___, Firecrawl, Context7) work only if that connector is connected here. If one is missing, say so in one line and never fake its result.

# Sleeper Draft Prep

## Overview

Run a complete pre-draft preparation workflow for the user's Sleeper NFL league. Always start with live LeagueLoom data for scoring, roster construction, prior draft, current roster (if dynasty/keepers), and trending adds. Ask the user only for the few facts LeagueLoom cannot supply. Research current-season consensus projections and ADP, then deliver scoring-adjusted tiers, a slot-specific plan, values/fades, keeper impact, and a ready-to-use cheat sheet ordered by pick.

## Instructions

### 1. Pull live LeagueLoom data first

Never invent or recall league settings, last year's draft, or current roster. Use the tools:

- `leagueloom___fantasy_get_my_setup` if the active leagues are unclear.
- `leagueloom___fantasy_get_league_info` (sport=NFL, season= current year e.g. 2026) for scoring settings, roster slots, team count, keeper/dynasty flags, and other rules.
- `leagueloom___fantasy_get_draft` with the prior season (e.g. 2025) for last year's draft results (rounds, picks, players, auction prices if any).
- If the league is dynasty, has keepers, taxi squads, or ongoing rosters, call `leagueloom___fantasy_get_my_team` or `leagueloom___fantasy_get_rosters` (with team_query) for the user's current roster.
- `leagueloom___fantasy_get_trending_players` (sport=NFL, direction=add) for platform-wide market heat.

Use league_query when multiple leagues exist. Prefer the primary or most relevant Sleeper NFL league (often the long-running 10 FOR $10X style league). State clearly that these facts come from LeagueLoom.

### 2. One short round of questions for gaps only

After the LeagueLoom pulls, ask the user in a single concise message only for information the tools cannot provide:

- Draft format - snake, auction, or rookie-only?
- Draft slot (overall pick or round/position) or auction budget?
- Keepers - which players (if any) and at what cost or round penalty?
- Any house rules that materially change draft strategy?

Do not re-ask for scoring, roster size, number of teams, or last year's draft. Wait for the answers before building the final plan if the missing details are critical (especially slot and keepers).

### 3. Research current-season consensus projections and ADP

Search the web for the current season (2026) fantasy football projections and ADP from:

- ESPN
- Yahoo
- RotoWire
- CBS Sports
- FantasyPros (especially consensus rankings and ADP)

Build a practical consensus. Explicitly call out the biggest disagreements across sources (players or positions with the widest rank spreads). Label every projection, ADP, or ranking that originates from this research - never present it as LeagueLoom data.

### 4. Synthesize against the real league scoring and settings

Combine the LeagueLoom scoring/roster rules with the consensus:

- Positional tiers adjusted for the actual scoring (full-PPR, half-PPR, TE premium, etc.).
- Round-by-round (or auction value) plan tailored to the user's specific draft slot.
- Values (players who should be available later than ADP relative to this scoring) and fades (players ADP overrates for this league).
- How any keepers change the board and what positional needs remain.

### 5. Deliver a draft-day cheat sheet

End with a clean, pick-ordered cheat sheet the user can keep open during the draft. Include target ranges by round/slot, key values and sleepers, clear fades, trending notes, and any dynasty/keeper-specific reminders. Make it scannable.

### 6. Source transparency (non-negotiable)

- League settings, prior draft, current roster, trending adds → "from LeagueLoom".
- All projections, ADP numbers, expert rankings, and consensus → clearly marked as research (name sites when useful).
- If LeagueLoom returns incomplete data (pre-draft state, no prior season draft, empty roster), say so and continue with available information plus the user's answers.

### Tone and output

Direct, practical, strategy-focused. Use clean markdown with clear section headers so the user can jump to the cheat sheet or the slot plan. Prefer actionable language over long analysis. If the league is still in offseason or pre-draft, note the status and focus on preparation.

Do not answer from memory or prior conversation knowledge about the league - always re-pull LeagueLoom data for a fresh session.
