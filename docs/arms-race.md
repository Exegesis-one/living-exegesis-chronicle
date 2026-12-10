# Watchfulness that notices more, and the quarrel between takers and guards

## Noticing (`WATCH.SENSE`, default 0; `noticing(p)` in `native-vigilance.ts`)
The place's pressure reads larger to a watchful person, so more of it crosses `TECH.NEED` and she sets about mending it. Tested with SENSE = 1 (TECH + USES on, care + watch, 40 steps, one run per cell), techniques devised per adult: seed 26 1.17 -> 1.01, seed 13 0.97 -> 0.96. No effect. Together with `WATCH.ING` (docs/affordance-audit.md): neither the rate of trying nor the noticing of trouble raises invention per head. Physical problems saturate: once a person's way fits the trouble (`1.1 - fit` falls to nothing) she stops trying, whatever she sees. A world's weather does not push back when she has answered it. Only a problem that answers back keeps being a problem; that is the case for the social quarrel below.

## The quarrel (`src/lib/native-arms.ts`, `ARMS.on`, default off; acts on `native-scheme.ts`)
Each person has WILE (taking unseen) and WARD (keeping what is hers), both learned from what happens to her: wile grows when she gets away with it and more when caught; ward grows when she is taken from, more when she sees it, some when she hears a neighbour was robbed, and being robbed raises her general vigilance (so ingenuity and noticing follow). A taker's chance of being seen rises with the victim's ward over her own wile; what is taken falls with ward; ward costs yield (`COST` 0.15) and a prudent partner pools less. Both fade a little unused, and a child starts at half her parents' skill, which is the ratchet across generations. Betrayal of a pooling (the `turn` of an ally scheme) teaches the betrayed the same way. Hooked on the ward (skimming) and ally schemes only.

First test (seed 26, schemes + advantage on, 40 steps, one run per cell):

| | ARMS off | ARMS on |
|---|---|---|
| ward schemes (dropped / exposed) | 20 / 9 | 17 / 14 |
| taken by ward schemes | 5.68 | 4.84 (0.30 saved by guards) |
| catch rate | n/a | 20% (24 caught, 99 got away) |
| mean ward, mean wile | n/a | 0.06, 0.06 |
| born, died before 15, alive | 386, 36%, 25 | 390, 36%, 19 |

Ward and wile rise by birth cohort (0.03 -> 0.08 and 0.03 -> 0.07 over five cohorts): the direction of a ratchet, tiny in size.

**Why it is tiny**: there is almost no exploitation to ratchet on. 31 ward schemes and 45 ally schemes in 40 steps among about 500 people (a few per thousand people per year), 123 people taken from. The schemes are rare, long, one at a time per person, and only against the person just above. Everyday friction (short-changing in a swap, a larger share at the share-out, a rumour that spoils a rival, keeping back a way from a rival) is not in the engine as many small repeated acts, so there is nothing for defences to answer, and no reason for either skill to climb.

## Next
1. Many small everyday ways of taking an edge, drawn from interactions that already exist (the share-out of a kill, exchanges, teaching, feasts), each with its own take, a chance of being seen, and a defence that answers it.
2. Make ward and wile **techniques** in the technique pipeline (domains `safeguard` and `exploit`), with fit read against the other side's best at that place, so a defence loses fit when the takers improve (a Red Queen), which is what keeps a problem a problem.
