# Universal +EV Framework (merged into v4.0)

Apply to every candidate prop or gameline before ranking.

## 1. True probability
Blend 2+ independent inputs: advanced metrics, recent form and splits (home/away, rest, travel, weather, matchup), projection systems where available, confirmed role or usage changes. For lines that differ from the book, shift with Poisson (counts) or Normal (volume) per SKILL.md section 5.

## 2. Implied probability and vig
Convert the sharpest available price (Pinnacle > Circa > best of DK/FD/MGM) to implied probability and de-vig multiplicatively (power method at -250 or shorter). One-sided markets: assume 4.5% hold, tag 1-SIDED.

## 3. Edge
Edge = fair% minus break-even% for the entry format (Power or Flex, see SKILL.md). Qualify at +3% or more. There is no +4% bar.

## 4. Confidence signals (do not change edge)
| Signal | Effect |
|---|---|
| Steam or sharp money toward the side | supports |
| Reverse line movement | supports |
| Late injury or news not priced in | supports |
| Confirmed catalyst (weather, ump, usage spike, rest, travel, revenge) | supports |
| High variance market or small sample | caution note |
| Public narrative or overbet star | caution note |
| Conflicting or stale data | reject (CONFLICT / STALE) |
A row needs the math edge AND 2+ supporting signals to qualify.

## 5. Gate
Cross-verified from 2+ independent sources, active on today's slate, hit rates computed against today's exact line.

## 6. Ranking
L10 hit% desc, then Season hit% desc, then Edge desc. Grouped by sport.

## 7. Platform overlays
PrizePicks reboot risk on SP/QB; Underdog streaks low-variance, ladders progressive; Betr live payouts; Sleeper boosts and team totals. Flag positive correlation for stacks; never pair negative correlation.
