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

## Niche width and chemistry sharpness on the finalists (CEILING=1000; scripts/curate-seeds.ts with SIGMA, SHARP)
CHEMISTRY.SHARP=1 at SIGMA 0.35 (seeds 1, 13, 14, 26): kinds and forms identical to SHARP off (the tree is untouched), plant chemistry spread rises: chain sd 0.10->0.32 (seed 1), 0.11->0.28 (13), 0.15->0.31 (14), 0.24->0.28 (26); sweet sd 0.18->0.28, 0.13->0.31, 0.17->0.34, 0.25->0.29; toxic mixed (0.33->0.20, 0.18->0.26, 0.23->0.46, 0.25->0.26). Run times unchanged. (Earlier, at 40 plants, SHARP halved the number of distinct compound sets; not re-measured at these counts.)
Niche width (SIGMA) narrower than 0.35 gives more kinds and costs sharply more: seed 26 at 0.30: plants 43->69, animals 72->110, decomposers 13->24, 16 s. Seed 14 at 0.30 did not finish in 700 s (33 s at 0.35); seed 1 at 0.25 had not finished in 16 minutes. Worlds near a threshold keep filling (as seed 12 did) and never settle.
Reading: SHARP=1 is a free gain in chemistry. SIGMA is a per-world knob with a runaway: use it per world with a large safety cap (a few hundred kinds per niche) and choose, deterministically, the narrowest SIGMA that settles inside the cap; pin the chosen SIGMA with the seed.

## Per-world niche width search (cap 400, 900 s per attempt, SHARP=1)

Widths tried 0.35 -> 0.30 -> 0.25..., stopping at the first that did not settle.

| seed | pinned SIGMA | plants | animals | decomposers | forms | why it stopped |
|---|---|---|---|---|---|---|
| 14 | 0.35 | 84 | 156 | 3 | 74 | 0.30 did not finish in 900 s |
| 26 | 0.30 | 69 | 110 | 24 | 65 | 0.25 did not finish in 900 s |
| 1 | 0.35 | 160 | 268 | 2 | 127 | 0.30 did not finish in 900 s |
| 13 | 0.35 | 162 | 209 | 5 | 137 | 0.30 did not finish in 900 s |
| 11 | 0.35 | 57 | 118 | 4 | 52 | 0.30 reached the cap |
| 31 | 0.35 | 115 | 159 | 4 | 100 | 0.30 did not finish in 900 s |

Reading: narrowing the width helps only one finalist (26). In the other five it runs away rather than settling, so the default 0.35 is already the usable width. Per-world width is not the diversity lever. Pinned values are in `docs/pinned-widths.json`. Caveat: "did not finish" is a time-box, not proof of runaway; a longer limit might settle some.

## Thin decomposers: cause and a switch (RADIATE.DETRITUS, default 0)

Cause: a recycler's benefit was `ingestion * (0.35 + cooling)` with no dependence on what stands to be broken down, so a recycler lineage could not pay more in a lush world than a bare one and sharing thinned it to 2-5 kinds. With `DETRITUS=1` the benefit is multiplied by `(1 + DETRITUS * food)`, food being standing producer biomass (dead matter to work on).

| seed | DETRITUS | plants | animals | decomposers | secs |
|---|---|---|---|---|---|
| 14 | 0 | 84 | 156 | 3 | 51 |
| 14 | 1 | 120 | 154 | 26 | 57 |
| 11 | 0 | 57 | 118 | 4 | 46 |
| 11 | 1 | 166 | 113 | 126 | 80 |

Both settled well under the cap. Plants also rose (57 -> 166 in seed 11), which I have not explained. Engine assumption, not a measurement: it is a stated design choice that dead matter feeds recyclers. Not yet run on the other finalists or checked for hash stability; default off, so existing baked worlds are unchanged.

### DETRITUS=1 across all six finalists (cap 400, 900 s, SHARP=1, SIGMA 0.35)

| seed | plants off -> on | animals off -> on | decomposers off -> on |
|---|---|---|---|
| 14 | 84 -> 120 | 156 -> 154 | 3 -> 26 |
| 11 | 57 -> 166 | 118 -> 113 | 4 -> 126 |
| 31 | 115 -> 226 | 159 -> 266 | 4 -> 38 |
| 1 | 160 -> 107 | 268 -> 201 | 2 -> 3 |
| 26 (SIGMA 0.35) | 69 (at 0.30) / n.a. -> 26 | 110 -> 45 | 24 -> 14 |
| 13 | 162 -> did not finish in 900 s | | |

Seed 14 run twice: identical card (same hash). Verdict: the switch is not a uniform improvement. It lifts 14, 11 and 31, hurts 1 and 26 (fewer kinds everywhere), and seed 13 does not settle in the time-box. Seed 26 here is at width 0.35 versus the pinned 0.30 baseline, so that row mixes two changes. Keep default off; turn on per world only where the scorecard says it helps, and pin it with the seed like the width.

### Why DETRITUS looked like it hurt seeds 1 and 26 (`scripts/audit-detritus.ts`)

Kinds standing per generation by niche (H harvester, I ingestor, R recycler):

- Seed 26 off ended at gen 297 (H43 I64 R13). On ended at gen 235 (H26 I41 R14). At the same generation (~230) off stood at about H35 I28 R12, so on is level or slightly ahead per generation.
- Seed 1 off ended at gen 269 (H153 I249 R2). On ended at gen 253 (H106 I194 R3). At gen ~250 off stood at H115 I151, so on is again level or ahead.

So the "harm" is an earlier stop, not fewer kinds per generation: the run ends when a lineage meets the sapience criterion plus SETTLE, and DETRITUS reached it sooner. In these worlds the kind count is still climbing when the run ends (seed 1: ingestors 50 -> 81 -> 151 -> 249 over the last 70 generations), so end-of-run counts compare stop times as much as ecologies. Consequences: (1) the earlier width and DETRITUS tables mix stop time into every difference; (2) the lever for diversity in these worlds is how long the run goes on after sapience (SETTLE), not niche width; (3) comparisons should be read at a fixed generation. Not yet done: rerun the scorecard at fixed generation, and test SETTLE 60 -> 200.

### SETTLE sweep (SIGMA 0.35, SHARP=1, ceiling 1000, 1500 s time-box, DETRITUS off)

| seed | SETTLE | plants | animals | decomposers | forms | secs |
|---|---|---|---|---|---|---|
| 26 | 60 | 43 | 72 | 13 | - | - |
| 26 | 200 | 62 | 177 | 16 | 59 | 146 |
| 26 | 400 | did not finish in 1500 s | | | | |
| 11 | 60 | 57 | 118 | 4 | 52 | 46 |
| 11 | 200 | 157 | 416 | 8 | 134 | 846 |
| 11 | 400 | did not finish in 1500 s | | | | |
| 14 | 60 | 84 | 156 | 3 | 74 | 51 |
| 14 | 200 | did not finish in 1500 s | | | | |
| 14 | 400 | did not finish in 1500 s | | | | |

Reading: running longer after sapience is the real diversity lever (seed 11 animals 118 -> 416, seed 26 animals 72 -> 177, plants up 1.5-2.8x), much more than niche width or DETRITUS. The cost is superlinear time: 46 s -> 846 s for seed 11, and seed 14 passes 25 min at SETTLE 200. SETTLE 400 did not finish for any world inside the time-box. Time-box is not proof of runaway. Practical rule: bake curated worlds once, offline, with a long time limit and SETTLE per world (largest that finishes), then ship the baked tree; players never pay this cost. Not yet done: run SETTLE 200/400 with a multi-hour limit on the finalists, check the hash twice, and rerun people on the richer trees.

### Long SETTLE 200 bakes (ceiling 1000, 3000 s box, two at a time on a 2-core, 7 GB machine)

- Seed 14: finished in 2939 s: 302 plants, 632 animals, 3 decomposers, 238 forms (baseline SETTLE 60: 84 / 156 / 3 / 74).
- Seeds 1, 13, 31: no card. The kernel log shows a memory-cgroup kill of a bun process at about 4.9 GB resident, so two big worlds in parallel exceed memory. Not a time-out and not a runaway proof. Rule from here: one rich bake at a time; memory, not just time, bounds how long a world can run on this machine.

- Seeds 31 and 1 re-run alone at SETTLE 200 (ceiling 1000): neither finished in 3000 s. So at SETTLE 200 only seeds 26 (146 s), 11 (846 s) and 14 (2939 s) have finished. Seeds 1, 13 and 31 are the largest worlds and need either a much longer time limit or a smaller SETTLE (between 60 and 200). Not run yet: seed 13 alone, and SETTLE 100.
