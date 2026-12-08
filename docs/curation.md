# Choosing the worlds to ship (2026-12-08)

Aim: 5-10 very robust, deliberately different worlds, not many fair ones. The seed is the whole world, so a curated list is just seeds (and, if chosen, the IAS).

## Scorecard (scripts/curate-seeds.ts, one seed per process; rich tree, CEILING=120, cloud founders on)
Per seed: IAS, cloud (founders, hues, sparkings), materials (burns, edge, a pole with a pullable), tree (plants, animals, decomposers, plant forms, alive kinds, at ceiling, chemistry spread of plants). The crude score in the table is a sum of capped ratios of those parts (a posit, for sorting only; the card is what to read). Data: docs/curation-cards-seeds1-40.json.

## Seeds 1-40
20 of 40 got cloud founders. Score range 6.1-11.2, median 8.3.
Top: 14 (11.2), 1 (10.9), 13 (10.8), 11 (10.6), 31 (10.3), 36 (10.3), 26 (10.3), 40, 3, 9.
- Almost all top-ranked worlds have medium viscous-hydrocarbon: that medium is the one where cloud founders live (low flow). The set would be one flavour unless the other corners are made survivable.
- Different flavours among the better ones: 26 (low-geothermal; 13 decomposers; highest chemistry spread; 6 fuel-like materials; tree below the ceiling), 31 (three colours), 3 (ammoniacal, no founders, tree at the ceiling), 9 (chaotic-flaring and vapor-sparse, small but chemically rich).
- Worlds at the ceiling (plants or animals 120) are cut off by the work bound, so their kinds understate; raise the ceiling for finalists.

## Next
1. Make the other IAS corners survivable for the cloud (vapor-sparse, chaotic-flaring) so a contrasting set is possible.
2. Stage 3: full bake with every layer on for a short list, from scratch, twice (same hash), to town and beyond.
3. Dossier per finalist for reading.
4. Pick the set by difference from each other as well as by score.

## People in the curated worlds (CLOUD=1 ALL=1 INTENT=1 INTENTMAKE=1 FORCE=1 MAXTICKS=6000; ceiling 40)
Seed 14: 223 people, 128 with goals, 291 goals formed (204 met), 309 products (50 elastic, 17 sweet), 59 gives, median life 200 ticks. Seed 26: 201 people, 114 with goals, 244 formed (150 met), 236 products (49 elastic, 11 sweet), 31 gives, median life 240. Neither formed a town by tick 6144. Total effect of made products is negative in both (-26, -29), as in earlier runs.

## Cap off (CEILING=1000, scripts/curate-seeds.ts; finalists)
Every world settles by itself, in 9 to 110 seconds. Before (120) -> after: seed 14 plants 82->84, animals 120->156; seed 26 unchanged (43, 72; it was never at the cap); seed 1 plants 120->160, animals 120->268, alive kinds 303->491; seed 13 plants 120->162, animals 120->209, alive 266->396; seed 11 unchanged (57, 118); seed 31 plants 113->115, animals 120->159.
Worlds that were not cap-bound do not change. Chemistry spread (chain, sweet, toxic sd) stays within a few hundredths, decomposers stay 2-13. So the cap hid up to about a third more plants and more than double the animals in the worlds that hit it, and the natural limit (about 45-165 plant kinds, 70-270 animal kinds) now comes from niche sharing, not the work bound. Cost is small: no reason to cap curated worlds.
