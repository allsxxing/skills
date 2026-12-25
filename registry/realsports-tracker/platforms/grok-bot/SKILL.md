---
name: realsports-tracker
description: "Adds a dropped PrizePicks or other pick'em slip, prop list or promo prop to the Real app stat tracker (realapp.com, account allsxxing) with an optimizer script, stat map, SKIP rules, promo log and sets log. Use when GJ says add these legs to the Real tracker, RealSports tracker or realsports.com tracker. FROZEN since Nov 15, 2026 until GJ says go."
---

## Grok Bot notes

The optimizer script, stat map and examples sit beside this SKILL.md (scripts/, references/, examples/). The browser step needs a browser tool and GJ's saved Real login; without one, stop after the CREATE and SKIP lists and say so. The log files named below live wherever this bot keeps GJ's files. Grok's live web may confirm game times and final box scores, never change a line.

# RealSports Tracker

> FROZEN since Nov 15, 2026: no Real adds until GJ says go in his own words. The standing auto-add rule below is suspended while frozen and must not run on any platform.


Trigger: GJ sends PrizePicks slips, props, or a list of legs and says add them
to the Real tracker, RealSports tracker, or realsports.com tracker.

Standing auto-add rule, set Oct 29, 2026: whenever GJ drops a picture
of a parlay, or shares a link to a sports betting app with props on it,
auto-add the exact legs to the Real tracker for the relevant game dates,
without asking for confirmation first. This rule replaces the old
confirm-first step for those drops. Still report the result after, with
CREATE, already present, and SKIP lists, so GJ can spot a bad map.
The hard limits below still apply: only exact trackers, check All
trackers first, skip unsupported or ambiguous legs instead of
substituting, and never place bets, edit slips, or buy or renew Real
Pro without separate approval.
The app is Real (realapp.com, account allsxxing). The docs call the feature
Stat tracking under Real Pro. Do not confuse it with a PrizePicks bet: the
tracker only notifies when a custom over/under line hits. It does not place
a bet.

Source of truth for what can be tracked:
- Docs: https://docs.realapp.link/basics/real-pro#stat-tracking
- Stat tracking is available from the "Trackers" button in the main menu.
- Web full access is at https://www.realapp.com/

## Step 1: Scrape the input, do not guess

Input can be screenshots, pasted text, or a JSON list. For screenshots,
read top to bottom and transcribe every field, in this order:

1. Header: stake to win payout, pick type (example: 4-Pick Power Play),
   screenshot timestamp.
2. Game header: sport, matchup, start time or countdown.
3. Each leg: player, team and position, direction arrow, line, stat,
   modifier emoji. Demon is the red devil, Goblin is the green devil,
   a crossed-out line is a discounted (taco) line: use the discounted
   line and note the original.
4. Footer: any second game header on the same slip. A slip can span
   NBA, tennis, and NFL in one image.

Validation, before any mapping:
- A 4-Pick slip must yield 4 legs, a 3-Pick slip must yield 3 legs.
  If the count is short, stop and ask GJ which leg is missing. Never
  invent a leg to fill the count.
- Keep the period exactly as shown: FULL, 1Q, 1H, 2H, or unknown.
  Unknown period is not the same as FULL. Flag it, do not assume it.
- Keep the raw stat spelling alongside the mapped name, so a bad map
  can be spotted and fixed.

Transcribe into the canonical JSON shape in
`examples/oct27-2026-slips.json`. One leg object per leg, one slip
object per slip, even if two slips share legs.

## Step 2: Optimize with the script, do not hand-map

Run the optimizer. It is the only mapping step, so two runs on the
same input give the same result:

```text
python3 scripts/optimize_slips.py examples/<input>.json --out-dir /tmp/real-handoff
```

What the script does, in order:
1. Dedupes exact legs across slips. The output lists every source slip
   for a kept leg, so GJ can see why a leg appears once, not twice.
2. Maps slip stat names to Real tracker stat names. See
   `references/real-stat-map.md` for the full table.
3. Sorts CREATE items by game time, earliest first, then sport, then
   player. Urgent games go first. If a game time is unknown, it sorts
   last and is flagged.
4. Flags conflicts: same player, game, stat, and period with a
   different line or direction. Keep both candidates, do not merge
   them, and confirm both with GJ before the browser step.
5. Flags slip count mismatches and any leg it could not map.

What the script never does:
- Never converts an unsupported leg into a close equivalent.
- Never converts a 1Q or 1H leg into a full-game tracker.
- Never converts Double-Double into Points plus Rebounds, or a tennis
  winner into a stat tracker.
- Never drops a leg silently. Every skipped leg appears in SKIP with
  a reason.

## Step 3: Read the optimized output back to GJ, then hand off

Under the standing auto-add rule, do not wait for confirmation before
the browser step. Start the browser step immediately, show the CREATE
list and the SKIP list in the same message as the handoff
confirmation, and report the creation result when it returns, so a
bad map can still be caught. The old confirm-first flow only applies
if GJ explicitly asks to review before adding.

The browser handoff must be self-contained, because the browser agent
cannot see this conversation. Copy the script's "Browser handoff" block
and append the CREATE list, in order, plus the SKIP list. Include:

- Site: realapp.com, account allsxxing, saved login.
- Path: Trackers button in the main menu, then All trackers.
- Pre-create check: if the exact tracker is already in All trackers,
  skip it and report it as already present. Do not duplicate it.
  This happened Oct 27, 2026 with McMillan OVER 42.5 Receiving Yards.
- Verification: after each create, confirm it appears in the Trackers
  list for that date and in All trackers.
- Hard limits: no bets, no PrizePicks slip edits, no Real Pro purchase
  or renewal without approval. If Trackers requires inactive Real Pro,
  stop and report that instead of buying.
- Known sign-in quirk, Oct 27, 2026: the first saved-login attempt hit
  a Cloudflare verification failure, the second attempt succeeded with
  no one-time code. Retry once on that error before reporting a block.

## Supported stats (docs plus observed UI)

Docs, Real Pro Stat tracking:
- NBA players: points, rebounds, assists, PR (pts + reb), PA (pts + ast),
  PRA (pts + reb + ast), three pointers made. Games: total points, spread.
  Game Winner maps to Moneyline in Real (GJ correction Nov 2, 2026).
  Record it as HOU ML, not Moneyline, Win, or HOU Win. Exact sequence
  learned Nov 2, 2026 for BOS @ HOU: Trackers > Track for that date >
  Track stats modal > Game tab > Select game > Moneyline > select the
  team (HOU shown as HOU-0.5) > Add Win > Track. Do not stop at the
  Moneyline tab alone: before a team is selected, Add Win is disabled
  and Real shows no stats available for the game, but after selecting
  the team Add Win becomes enabled even though that message still
  shows. Never map Game Winner to Spread or Total points.
- NFL players: receiving yards, rushing yards, receptions, passing yards,
  passing TDs, offensive TDs. Games: total points, spread.
- MLB players: pitching strikeouts, total bases, earned runs allowed,
  hits allowed, hits + runs + RBIs, hitting strikeouts. Games: total runs.
- NHL players: shots on goal, hits, points, assists, goals, saves,
  power play points. Games: total goals.

Observed in the tracker UI Oct 27, 2026, not in the docs excerpt:
- NBA player options also included Ast + reb, Blocks, Steals, Blks + stls,
  Turnovers, FG made, FT made.
- Tracker sport tabs observed: NFL, NBA, WNBA, CFB, MLB, NHL, CBB, CWS.
  No tennis tab. WNBA, CFB, CBB, and CWS stat lists were not verified
  against the docs, so verify in the UI before creating one.

Known unsupported, from the Oct 27, 2026 run:
- Double-Double: no option.
- 1Q and 1H splits: the player dialog shows only the full-game stat,
  with Overall, Home, and Away history and no period selector.
- Tennis: no tab, so no Aces tracker and no match-winner tracker.
- A leg that is unsupported stays in SKIP. It is not a failure of the
  workflow, it is the workflow working: a wrong tracker is worse than
  no tracker, because it would notify on the wrong line.

## Promo picks tracking, added Nov 3, 2026

When a leg is marked as a promo, log it in
`~/workspace/your_files/Promo-Free-Picks-Tracker.md` in addition to
the normal Real tracker work. Promo markers include: taco icon or
crossed-out discounted line, a label that says promo, boosted, free,
or Taco Tuesday, or a line clearly discounted from a higher original
line. Scope is PrizePicks, Underdog, Betr, FanDuel, DraftKings,
Fliff, and other popular apps GJ uses, for promo props of similar
stature. For a discounted leg, use the discounted line in Real and
record both the discounted line and the original line in the promo
log, plus the Real status: Created, Already present, or Skipped with
a reason. Record Participation as Played, Passed, or Not stated,
and never assume Played just because GJ dropped it. The point,
per GJ Nov 3, 2026, is how promo props perform regardless of
whether he participated, so log and score promo props even if he
passed on them. After a game is final, score the promo prop Hit
or Miss against the promo line, using the Real tracker final value
or a verified box score, and update the running tally in the promo
log. Do not guess a result, and leave it Pending until the final
stat is verified. This does not auto-pull promo props from an app
on its own: the trigger is still GJ dropping a screenshot or link,
and then logging and tracking happen automatically, with no bet
placed and no slip edited. A Tuesday reminder asks him to drop
that day's promo props, played or not.

## Naming

- Call it the Real tracker or RealSports tracker in chat, matching GJ.
  The site is realapp.com, the docs are docs.realapp.link, and the
  account is allsxxing. Do not invent a separate realsports.com account.
- GJ's slip conventions: Demon emoji marks Demon props, Anchor marks
  Goblin props in his #parlay output. In tracker input, keep the
  modifier as a note only. It does not change the Real line.
- No em dashes or en dashes, ever, in chat or in workflow output.
  Use a hyphen for ranges and for line breaks in prose.

## Sets log, added Nov 7, 2026

When GJ sends a batch (a slip, a post, a list) with multiple legs, log
the whole batch as one set in `~/workspace/your_files/Real-Tracker-Sets-Log.md`,
in addition to the normal Real tracker work. A set entry records the
source, the date, each leg with its Real status (Created, Already
present, or Skipped with a reason), the per-leg result, and the set
tally. A single-leg drop is still logged as a set of one. Score each
leg after its game goes final and update the set tally.

## Sets in Real, verified Nov 7, 2026

A set is also one multi-leg tracker card in Real, not separate
single-leg cards. Verified Nov 7, 2026 by read-only exploration:
the Nov 5, 2026 All trackers list shows real multi-leg cards (a
two-leg card and a three-leg card, each one card with stacked leg
rows, no combined win/loss status, only per-leg totals). The Track
stats modal supports it: Add Over / Add Under per leg accumulates
legs in a list under the "Individual" header, each removable with
its trash icon, and one Track submit creates the whole list as one
card. So for a set, add every leg from one slip to the modal list
in a single session and submit once. One submit per slip. The
optimizer's handoff block now carries this instruction. Mixed-league
exception, verified Nov 9, 2026: the modal is scoped to ONE league
per session, its player picker only searches that league's players
(verified repeatedly: searching an NFL player in the NBA picker
returns only NBA players, and vice versa), and closing the modal
discards the draft. So a set mixing leagues cannot be one card; it
becomes one card per league (Nov 9, 2026: an NFL 3-leg card plus an
NBA 3-leg card for the 6-leg Monday Night Mix). Log that split in
the Sets Log. Note: sets
already added as singles must be deleted and re-created as grouped
cards to become sets in Real; do that only on GJ's explicit go-ahead.
