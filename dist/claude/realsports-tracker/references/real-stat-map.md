# Real stat map

Source: https://docs.realapp.link/basics/real-pro#stat-tracking
plus NBA options and sport tabs observed in the Real tracker UI on
Oct 27, 2026. "Docs" means the docs excerpt lists it. "Observed" means
it was seen in the UI but not in that docs excerpt, so verify it in
the UI again before a new season or a new sport.

## NBA

| Slip stat | Real tracker stat | Source |
| --- | --- | --- |
| Points, Pts | Points | Docs |
| Rebounds, Rebs | Rebounds | Docs |
| Assists, Asts | Assists | Docs |
| Pts+Rebs, PR | Pts + reb | Docs |
| Pts+Ast, PA | Pts + ast | Docs |
| Ast+Reb | Ast + reb | Observed |
| Pts+Reb+Ast, PRA | Pts + reb + ast | Docs |
| 3PM, 3 pointers made | 3PM | Docs |
| Blocks | Blocks | Observed |
| Steals | Steals | Observed |
| Blks+Stls | Blks + stls | Observed |
| Turnovers | Turnovers | Observed |
| FG made | FG made | Observed |
| FT made | FT made | Observed |
| Double-Double | None, SKIP | No option Oct 27, 2026 |
| Any stat with 1Q, 1H, 2H, or other period | None, SKIP | No period selector |

## NFL

| Slip stat | Real tracker stat | Source |
| --- | --- | --- |
| Rec Yards, Receiving Yards, Reyds | Receiving Yards | Docs |
| Rushing Yards | Rushing Yards | Docs |
| Receptions, Rec | Receptions | Docs |
| Passing Yards | Passing Yards | Docs |
| Passing TDs | Passing TDs | Docs |
| Offensive TDs | Offensive TDs | Docs |
| Anytime TDs | Touchdowns, per GJ Nov 15, 2026, UNVERIFIED in UI | Line value unresolved: Oct 29, 2026 Touchdowns defaulted to 1.5 tds with no exact 0.5 line seen. Do not add Anytime TD as Touchdowns 1.5 without verifying in the UI whether the slider can go to 0.5. |

Game trackers, docs: total points, spread.

## Game trackers

| Slip stat | Real tracker stat | Source |
| --- | --- | --- |
| Game Winner | Moneyline | GJ correction Nov 2, 2026, and Real Game tab observed Nov 2, 2026 |
| Total points | Total points | Docs |
| Spread | Spread | Docs |

Recording learned Nov 2, 2026: Real labels a created Game Winner tracker as "HOU ML" for HOU, in the form "BOS @ HOU / HOU ML / Scheduled". Sequence: Trackers > Track for that date > Track stats modal > Game tab > Select game > Moneyline > select the team (HOU shown as HOU-0.5) > Add Win > Track. Before a team is selected, Add Win is disabled and Real shows "No stats available for BOS @ HOU"; after selecting the team, Add Win becomes enabled even though that message still shows, so do not stop at the disabled state. Game Winner maps to Moneyline only, never to Spread or Total points.

## MLB

Pitching strikeouts, total bases, earned runs allowed, hits allowed,
hits + runs + RBIs, hitting strikeouts. Game tracker, docs: total runs.

## NHL

Shots on goal, hits, points, assists, goals, saves, power play points.
Game tracker, docs: total goals.

## Sports with no tracker tab, observed Oct 27, 2026

Tracker tabs observed: NFL, NBA, WNBA, CFB, MLB, NHL, CBB, CWS.
Tennis is not among them, so tennis legs (example: Aces, match winner)
are SKIP, not mapped to another sport.

## Rules that override any table

1. Period must be FULL. A split period is SKIP, never a full-game map.
2. Direction must be OVER or UNDER, with the line unchanged. Do not
   round a line, do not flip a direction, and do not use a discounted
   line's original value. For a discounted line, use the discounted
   line and note the original.
3. If a stat is not in this table, it is SKIP with a reason, not a
   best guess. Add it to this table only after it is verified in the
   Real tracker UI, with the date noted.
