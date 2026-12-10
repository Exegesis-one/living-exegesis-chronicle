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

## Ways of taking an edge (`EDGE.on`, `src/lib/native-edges.ts`)

Request: at least a hundred ways of taking an edge, drawn from scholarship, with problems between people that ratchet even in an easy world.

**Catalogue (generated, not listed).** 37 levers (what is done: short-weighing, passing off, misreporting, free-riding, foot-dragging, pilfering, overdrawing the commons, demand sharing, feigned need, bluff, coercion, gatekeeping, bait-and-switch, defaulting, false promise, credit-claiming, flattery, boasting, slander, shunning, scapegoating, manufactured vouching, divide-and-rule, mate poaching, gifts that bind, lending at a return, patronage, ...) x 12 arenas (swap, share-out, shared work, common stock, lore, standing, courtship, need, band, feast, debt, ground) x 18 dimensions (count, quality, knowledge, obligation, timing, share, access, work, credit, commons, know-how, standing, blame, regard, partner, help, band, store) x concealment modes (open, covert, deniable, through another, later), kept where lever, dimension and arena are compatible: **475 ways** (322 take, 116 esteem, 37 bind), 45 distinct sources attached (Trivers 1971, Akerlof 1970, Whiten & Byrne 1988, Olson 1965, Hardin 1968, Ostrom 1990, Scott 1985/1990, Hawkes 1993, Peterson 1993, Schelling 1960, Boehm 1999, Wrangham & Peterson 1996, Mauss 1925, Sahlins 1972, Graeber 2011, Cialdini 1984, Zahavi 1975, Veblen 1899, Goffman 1952/1959, Dunbar 1996, Girard 1972, Bailey 1969, Wolf 1966, Buss/Schmitt 2001, Hamilton 1964, Arrow 1963, ...). Cited from memory: check against the texts before anything is published.

**Mechanics.** Every 40 steps a person looks at a few people near her. For each way she weighs the stake (a share of the other's store, scaled by how far the arena is really in play between them) x yield, against the chance of being seen x loss, the lever's cost, her conscience (kin, friends) and what that way has paid her before (`q`), with a little exploration. Take: goods move (20% friction). Bind: she gives, a debt falls due later with interest, repaid or not. Esteem: hearers' affinities shift for or against. If seen: grudge (`slight`), affinity drop, the victim retaliates by taking back, bystanders hear (40%).
**Ratchet.** Per lever, each person has a *ward* (seeing it done) and a *wile* (doing it unseen). Caught: ward up for the victim and for hearers, wile up for the taker. Not caught: wile up a little. Detection = lever visibility x mode x (1 + 1.5(ward - wile)) x vigilance. Skills fade 0.9995 per step and the young start at half their parents' (EDGE.KIN). Rates are posits.

**First results** (seeds 26 and 13, 40 steps, one run each):
- 4,900-5,000 edge acts per world among ~500 people, 11-13% seen; 294 of 475 ways and 36 of 37 levers used (seed 26).
- Ward and wile sums by birth cohort rise then level: seed 13 ward 1.03 -> 1.85 -> 1.74 -> 2.24 -> 2.00, wile 0.79 -> 1.28 -> 1.20 -> 1.43 -> 1.28; seed 26 ward 1.17 -> 1.64 -> 1.81 -> 1.76 -> 1.55. A ratchet over the first cohorts, a plateau after (forgetting and half inheritance cap it). Ward leads wile, so takers are, on the whole, being caught up with.
- **Concentration: three ways (short-weighing a count "later", bait-and-switch "later", pilfering a share) are 70-80% of acts.** Best-by-expected-value choice piles onto the cheapest, least visible way; wards do not yet shift takers enough to spread them. Not tuned. Likely fixes (untested): make the victim's ward cut the yield, not only the detection; a frequency penalty (a way stales when many use it); drop the single "best" for a softmax.
- Population effects not claimed: seed 26 alive 36 with edges vs 18 control; seed 13 alive 29 (no control run). Single runs, same inconsistency as JOY.
- Not yet: wards/wiles as techniques in the technique pipeline (so defences gain and lose fit against the counterpart's best); arena-specific stakes for lore/standing are crude; no kin/partner dimension for `mate` beyond sex difference.

### Reputation and emergent politics (EDGE, same module)

Added: (1) **repute** = mean regard of the people she lives among; (2) **reputation cost** in the choice of a way: P(seen) x blame (open 1, deniable .4, through another .5, later .8) x what she has to lose (friends) — so concealment pays; (3) **repair**: with repute < 0, esteem/bind ways (flatter, vouch, show-gift, bind-gift) gain value; (4) **access**: others refuse dealings with those they dislike (swap, share-out, aid...); (5) **politics** (`stepPolitics`): where the lowest-repute person is below -0.06 and a quorum (30% of the site, min 2) of those with negative regard for her exists, they take 25% of her store between them, shun her 200 ticks, and bond to one another and to the best-regarded of them (the leader). Factions = components of mutual regard > .12. Sources (from memory, to check): Boehm 1999, Wiessner 2005, Wrangham 1999, Dunbar 1996.

Results (seeds 26, 13, one run each, 40 steps):
- Subterfuge dominates: of ~5,000-7,000 acts, "later" ~45-55%, "through another" 15-25%, covert/deniable ~5%, **open ~2%**. But this was already so before reputation was added (the cheapest/least visible way won on expected value alone), so the reputation term has not been shown to cause it.
- **Reputation does not yet punish aggression.** corr(acts, repute) = +0.41 / +0.39 (active people are better regarded); caught share ~unrelated to repute. Reasons: only 11-13% of acts seen; regard is positive on the whole (mean ~0.3-1.4), so the -0.06 threshold is rarely crossed; many acts are also in trading arenas that raise regard. n is small (24-26 survivors with skills).
- Politics emerged unevenly: seed 26 107 sanctions, 49 distinct leaders (a leader at most 13 times), 14 quorum failures, factions ~0.9 per site (largest 9); **seed 13 only 3 sanctions**. Not a general result.
- The 'refusedDeals' counter (32k/24k) counts refusals per evaluated way, not per act: inflated, ignore.
- Not yet done: suspicion (a deniable act that is never proved still costs a little), regard measured against each person's own baseline, a notoriety that spreads beyond the site, rank/prestige feeding sanctions, taker-side concealment skills priced into the choice, and a no-reputation control arm (REP=0, POLITICS=false) to measure the effect.

### Reputation, second pass: suspicion, relative regard, control arm

Added `EDGE.SUSPECT` (an unseen take is still suspected by the victim, sometimes, and the suspicion is gossiped at half weight), regard measured as a z-score against the place (`relRepute`), supporters = those who like her less than they like others, and `NOREP=1` (REP, REPAIR, POLITICS, ACCESS, SUSPECT all off) as the control. Seeds 26 / 13, one run each, with vs without:

| | corr(acts, repute) | sanctions | repairs | suspected | taken | alive |
|---|---|---|---|---|---|---|
| 26 reputation | +0.13 | 394 | 829 | 897 | 328 | 26 |
| 26 control | +0.57 | 0 | 0 | 0 | 420 | 36 |
| 13 reputation | +0.34 | 637 | 837 | 1701 | 1369 | 44 |
| 13 control | +0.65 | 0 | 0 | 0 | 930 | 29 |

- Reputation now costs the aggressive: the link between acting and standing drops from +0.57/+0.65 to +0.13/+0.34 (still not negative), and in the world with it the most active quarter is less well regarded than in control. Repair acts (esteem/bind while down) rise ~9x (92 -> 829 in 26).
- Open acts stay ~2%; concealment (later / through another) is not reduced by reputation. Takers keep taking: seed 13 took *more*.
- Population differs in opposite directions (26 vs 36 lower, 13: 44 vs 29 higher): not a clean effect, single runs.
- **Flaw: the politics fire constantly.** 394 and 637 sanctions, 115 and 177 distinct leaders, ~1 faction per site. A z-score always has a lowest person below -1 in a small group, so someone is sanctioned whenever a quorum exists. This is a trigger-happy levelling, not a response to wrongdoing. Fix next: require an absolute fall (suspected/seen acts against the group) as well as the relative one, a cooldown per site, and a cost to the sanctioners.

### Politics, third pass: gated sanctions

A sanction now needs the relative fall AND an absolute record (`wrongs` >= 1.5: seen takes 1, seen esteem acts .5, suspected .3, scaled by mode blame, decaying x0.9 per check), a per-site cooldown (400), and costs each backer 3% of her store. Seeds 26 / 13, one run each: sanctions 394 -> 21 and 637 -> 30; distinct leaders 115 -> 20 and 177 -> 28 (no one leads more than twice); no quorum failures. Corr(acts, repute) +0.45 / +0.18 (control +0.57 / +0.65): active people are still, on the whole, no worse regarded in seed 26; in 13 the penalty is clear. Those caught more often are worse regarded (caught-share vs repute -0.31 / -0.19; worst-regarded quarter caught 26% / 21% vs 12-13% for the most active). Population alive 38 / 35 (control 36 / 29): no effect claimed. Still single runs; open acts ~2%.

### Seven-seed comparison (reputation on vs `NOREP=1`, one run each)

corr(acts, repute) with / without, alive with / without: 26 +0.45/+0.57, 38/36; 13 +0.18/+0.65, 35/29; 48 +0.33/+0.50, 39/35; 53 -0.02/+0.25, 12/6; 38 +0.12/+0.53, 5/5; 17 -0.96/+0.85, 5/5 (n tiny); 31 0/0, 1/1 (a one-person world). Sanctions with reputation: 21, 30, 27, 9, 3, 10, 0. Taken: higher with reputation in 13, 48, 53, 17; lower in 26, 38; equal in 31.
Reading: in all five worlds with enough people to correlate (26, 13, 48, 53, 38) the link between acting and standing is lower with reputation than without (by .1 to .5); in 17 it flips sign but n is a handful. Population alive is higher with reputation in 4 of 7 (48, 53, 13, 26) and equal in 3: weak evidence it does not hurt, no claim that it helps. Takers do not take less. Seeds 17, 31 and 38 are small worlds (<=5 alive) and carry little. Still one run per cell.

### Defences and ruses as crafts (`EDGE.CRAFT`)

Not put into the physical technique pipeline (`native-technique.ts`: materials, forms and problems are specific to things made from matter); instead the edge skills get the same life cycle inside `native-edges.ts`: **devised** (being caught: victim's ward and taker's wile each jump .15 with prob DEVISE x ingenuity), **refined** (the small gains from hits and misses, as before), **copied** (a defence from any neighbour with a better one, freely, 25%/check; a ruse only from one she trusts, 15%/check, 70% of the gap) and **told**, and **made obsolete**: effective ward = ward / (1 + .8 x best ruse at the place), effective wile = wile / (1 + .8 x best ward there) (van Valen 1973; Dawkins & Krebs 1978). `NOCRAFT=1` is the control. Seeds 26 / 13, one run each:

| | ward-sum by cohort | wile-sum by cohort | seen | top-3 lever share (quarters) | alive |
|---|---|---|---|---|---|
| 26 craft | 2.0 4.2 6.0 7.3 7.1 | 1.4 2.6 3.3 3.2 2.8 | 16% | .76 .69 .70 .68 | 40 |
| 26 control | 1.1 1.6 2.2 1.9 1.7 | 0.9 1.3 1.8 1.5 1.5 | 11% | .73 .75 .73 .79 | 38 |
| 13 craft | 2.0 4.4 6.5 7.3 7.3 | 1.4 3.2 4.3 4.2 3.6 | 17% | .81 .84 .84 .84 | 29 |
| 13 control | 1.2 1.8 2.2 2.1 1.8 | 0.9 1.3 1.6 1.5 1.5 | 12% | .80 .85 .84 .82 | 35 |

- **A real ratchet appears**: defences accumulate to ~3.5x the control and ruses to ~2x, and keep rising over four cohorts before levelling. Wards outrun wiles by about 2:1, so the defenders are winning; the taker still takes (taken equal in 13, -16% in 26) but is seen more (16-17% vs 11-12%).
- **The concentration did not break**: three ways still make 70-84% of acts; in seed 13 the Herfindahl index rises .33 -> .51 over time. Takers have no cheap alternative to move to, and the victim's per-lever wards are not strong enough to push the dominant lever below its rivals. Next: let a ward on one lever partly cover its near levers (a guard against short-weighing also checks passing-off), and make a lever's yield fall as its ward spreads across the place.
- Reputation numbers moved with it (corr(acts, repute) +.24/+.57, control +.45/+.18): not stable across seeds. Population not claimed.

### Related levers and saturation (`EDGE.RELATED`, `EDGE.SAT`)

Seven families of near-kin levers (measure: short-weigh/pass-off/bait-and-switch/misreport/hoard/exaggerate; theft: pilfer/overdraw/grab/free-ride/foot-drag/sabotage; coercion; word/esteem; concealment; promise; bind). A ward or wile on one lever counts at COVER .5 on its relatives (a guard against short-weighing also watches pass-off; a practised hand carries over), and a lever's yield falls by SAT .5 x the mean defence at the place. Controls: `NORELATED=1`, `NOSAT=1`. Seeds 26 / 13 vs the previous craft run:

| | top-3 lever share by quarter | Herfindahl | taken | seen | ward-sum, last cohorts | alive |
|---|---|---|---|---|---|---|
| 26 related | .67 .35 .40 .52 | .20 .08 .08 .12 | 179 | 15% | 9.8-11.8 | 23 |
| 26 craft only | .76 .69 .70 .68 | .32 .19 .22 .28 | 375 | 16% | 7.1-7.3 | 40 |
| 13 related | .78 .48 .43 .62 | .26 .11 .10 .19 | 375 | 17% | 11.9-12.5 | 25 |
| 13 craft only | .81 .84 .84 .84 | .33 .32 .41 .51 | 1285 | 17% | 7.3 | 29 |

- **The concentration broke**: the top three ways drop from 70-84% of acts to 35-62%, the Herfindahl from .2-.5 to .08-.2; acts spread to divide, shun, slander, withhold, renege, feign, overdraw, kin-favour, lend (and so politics, kin tilting and credit come in through the same acts).
- **Cost: much less is taken** (-52% and -71%) because the yield falls where defences spread; the cheap ways are used up. Population is lower in both (23 vs 40; 25 vs 29), which I did not expect from taking less; not explained (single runs; the change also alters the order of events). Not claimed either way. Ward-sums now 10-12 against ruses of 6-8.
- Unattributed: which of RELATED and SAT did the spreading (run `NORELATED=1` and `NOSAT=1` apart).

### Which of the two spread the acts (ablation)

| | top-3 lever share (quarters) | taken | seen | alive |
|---|---|---|---|---|
| 26 both | .67 .35 .40 .52 | 179 | 15% | 23 |
| 26 `NORELATED=1` (saturation only) | .68 .32 .32 .44 | 221 | 15% | 28 |
| 26 `NOSAT=1` (relatives only) | .73 .74 .79 .79 | 374 | 14% | 19 |
| 13 both | .78 .48 .43 .62 | 375 | 17% | 25 |
| 13 `NORELATED=1` | .75 .33 .41 .61 | 568 | 18% | 41 |
| 13 `NOSAT=1` | .81 .86 .81 .87 | 1214 | 16% | 33 |

- **Saturation does the spreading.** With it alone the top three fall to 32-44% (26) and 33-61% (13); relatives alone leave the concentration at .73-.87, as before. Relatives add a little extra (both: slightly higher defences) but little spread.
- **Saturation also does the taking-less**: taken falls 374 -> 221 and 1214 -> 568.
- **Population does not line up with either switch**: alive across the three arms is 28/19/23 (26) and 41/33/25 (13), orderings that differ between seeds. With one run per cell this is the size of the noise; the earlier "population falls" reading is withdrawn.
- Default recommendation if these ever go into a profile: keep SAT, treat RELATED as optional.

### Replication on eight more worlds (edges on vs no edges)

Seeds 1, 3, 5, 11, 15, 16, 19, 21, full edges (reputation, craft, saturation, related) vs the same run with no edges. **Only 15 and 19 have a population worth comparing**: 3 and 5 gave no output; 1, 11, 16 and 21 end with one person alive in both arms (too small a world for exploitation to matter; edge acts 59-242).
- Seed 15: alive 31 with edges vs 42 without (born 530 vs 724).
- Seed 19: alive 20 with edges vs 14 without (born 465 vs 337).
Opposite signs, so no population claim. Counting the earlier worlds (26, 13, 48, 53 reputation-on vs reputation-off), there is still no consistent effect of edges on population in either direction; what can be said is that edges are about what people do to one another (what is taken, who is seen, what spreads), not about the size of the population. A real answer needs more large baked worlds (~10) and several runs per cell.
