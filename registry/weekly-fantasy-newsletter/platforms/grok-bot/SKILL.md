---
name: weekly-fantasy-newsletter
description: Write the user's weekly fantasy football newsletter from live LeagueLoom data across every team. Triggers on weekly newsletter, fantasy rundown, my week, league digest, weekly recap, or similar. Always pull fresh data via LeagueLoom tools. Never answer from memory or prior knowledge.
---

## Grok Bot notes

This copy runs in Grok Bot as a skill. Tool names below (fx_*, skills_*, leagueloom___, Firecrawl, Context7) work only if that connector is connected here. If one is missing, say so in one line and never fake its result.

# Weekly Fantasy Newsletter

## Overview

Generate a personalized weekly fantasy newsletter for the user by querying live data from LeagueLoom across all their configured leagues and teams. Cover records, current matchups/scores, injury/questionable alerts, top waiver adds per league, and one clear recommended move.

## Instructions

1. **Always start with live data.** Call `leagueloom___fantasy_get_my_setup` if needed to confirm leagues, then immediately call `leagueloom___fantasy_get_weekly_digest` with `include_waivers=true` and `include_moves=true`. Prefer this single call for the core newsletter content.

2. **Never invent or recall numbers.** Every record, rank, score, injury status, and waiver recommendation must come from the tool response. If the digest notes "between seasons" or empty matchups, state that clearly (e.g., preseason / pre-draft status).

3. **Structure the newsletter:**
   - Header with date/week context and at-a-glance summary (number of teams, alerts, leading/trailing).
   - Per-league / per-team section:
     - Team name, league name, rank + record, points for (if available).
     - This week's matchup and score (or "No matchup - league is pre-draft / offseason").
     - Roster alerts: list any injured, IR, questionable, or out players that need attention.
     - Best waiver-wire add(s) for that league (top 1-3 from the digest).
   - Closing: **The one move you should make this week** - a single, bold, actionable recommendation based on the alerts and waiver data (e.g., "Drop X for Y" or "Monitor Waller and have a TE backup ready").

4. **Enrich only when useful.** If the digest is thin (preseason), follow up with `leagueloom___fantasy_get_my_team` for the primary league to surface full roster + injury details, or `leagueloom___fantasy_get_available_players` for deeper waiver context. Do not over-fetch.

5. **Tone.** Conversational, commissioner-style, slightly irreverent. Reference the user's team names and league names exactly as returned. Call out the primary league (usually the one marked primary or the 10 FOR $10 league) more prominently.

6. **Citations / sources.** LeagueLoom data is live and authoritative for the user's teams. Do not mix in external rankings unless the user asks; keep the newsletter grounded in their actual roster and league state.

7. **Edge cases.**
   - Pre-draft or between seasons: still produce the newsletter, note status, focus on IR/Questionable checks and early waiver targets or draft prep notes.
   - Empty roster: report it and recommend focusing on draft or free-agent adds once the draft opens.
   - Multiple sports: filter to NFL unless the user specifies otherwise.

Output the newsletter in clean markdown ready to copy/paste or send to league mates.
