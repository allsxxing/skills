# Universal +EV Analysis Framework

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
- Subtract estimated vig/overround (typically 4–6% for player props; lower for main lines at sharp books like Pinnacle).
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
