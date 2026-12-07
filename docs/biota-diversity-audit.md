# Biota diversity audit (2026-12-07)

Command: `RICH=1 bun scripts/audit-biota.ts 5 37` (seeds 5..41, rich radiation, `RADIATE.rich`, RETURN 1, SETTLE 60).

## Default (rich=false)
Hard cap of 3 standing kinds per niche (`chosen.length < 3` in trophic-fork.ts), so a world has <= 3 plants, 3 animals, 3 recyclers, 3 microbes. Every earlier baked world was this. Plant chemistry spread is therefore three points.

## Rich
Fitness sharing (SHARE 4, SIGMA 0.35) with no fixed number; `RADIATE.ceiling = 40` only bounds work.
- Makers (plants) and eaters (animals) sit exactly at the 40 ceiling in most worlds (~60% of seeds shown); the others sit at 13-30. So the ceiling, not the ecology, is the binding limit in most worlds.
- Recyclers range 0-30 and microbes are always 1. Decomposers and microbes are thin: nothing in the sharing term gives them room.
- Alive 56-196 of 2400-7700 ever born; 220-490 generations.
- Chemistry spread across makers: sweet sd 0.09-0.39, chain sd 0.05-0.26, toxic sd 0.18-0.39. Eaters: sweet 0.06-0.24, toxic 0-0.31. Enough that a sweet+chain variety exists, but chain sd is low in many worlds (0.05-0.10).
- Trait sd (sum of traits) 0.5-1.6, no faults.

## What this says
1. Diversity is bounded by `ceiling` where it is hit. Raising it costs work; first measure the growth of `chosen` per generation and what the 41st kind would have paid (share-adjusted value `bv`).
2. Rich radiation changes the physics (habitat, size, brain, upkeep), and sapience is only taken on land. It is a different ecology, not just more kinds. Default-off still protects every published baseline.
3. Chemistry (what the people can use) is derived from traits, so spread follows trait spread; chain has the narrowest spread. A scaffold on chemistry is a condition on what compounds can be made, not on outcomes.

## Next (all behind default-off switches)
- Measure `bv` at the ceiling to see whether kinds would persist past 40.
- Give recyclers/microbes room (separate sharing scale per niche).
- Probe whether chemistry spread widens when ceiling is 80.

## Ceiling probe (`CEILING=n RICH=1 bun scripts/audit-biota.ts 12 4`)
| seed | 40 (maker/eater) | 80 | 160 |
|---|---|---|---|
| 12 | 40/40 | 80/80 | 160/160 |
| 13 | 40/40 | 62/80 | 64/114 |
| 14 | 40/40 | 43/67 | 43/67 |
| 15 | 40/40 | 79/80 | 83/148 |

Seeds 13-15 settle on their own (sharing term turns negative); seed 12 never does, kinds keep filling. Cost grows steeply (25s, 70s, 200s for four seeds).
Chemistry spread does not move with the count: maker sweet sd 0.12-0.19, chain sd 0.09-0.15, toxic sd 0.20-0.29 at every ceiling; eater toxic 0-0.20. Four times the kinds adds near-copies in chemistry, not new compounds.

Conclusion: raising the ceiling buys body-trait variety, not chemical variety. The cap on chemistry is the trait-to-compound mapping in organism-phenotype.ts (24 compounds derived from traits), not the number of kinds. Next: read that mapping and check which compounds actually vary and what drives them.

## Why chemistry is flat: the network fills the body (scripts/audit-chem.ts)
Plants (40 makers, rich, seeds 12-17) are chemically all distinct (18-40 distinct compound sets each) but each plant holds 10-19 of the world's 24 compounds. Properties are concentration-weighted shares, so a broad mix averages out: sweet sd 0.13-0.21, chain 0.10-0.14, toxic 0.20-0.29.

Switch `CHEMISTRY.SHARP` (default 0 = unchanged; organism-phenotype.ts): after each reaction round, concentrations are sharpened relative to the top one (cooperative kinetics). Plants then hold ~2 dominant compounds.

| SHARP | compounds per plant | distinct sets (of 40) | sweet sd | chain sd | toxic sd |
|---|---|---|---|---|---|
| 0 | 10-19 | 18-40 | 0.13-0.21 | 0.10-0.14 | 0.20-0.29 |
| 1 | 1.4-2.6 | 9-23 | 0.22-0.41 | 0.20-0.40 | 0.23-0.49 |
| 2 | 1.1-1.9 | 6-11 | 0.18-0.40 | 0.08-0.44 | 0.15-0.41 |

SHARP=1 roughly triples chain and doubles sweet/toxic spread, at the cost of halving the number of distinct chemistries. SHARP=2 loses both. Not a free win; a posit, off by default, baselines unchanged. Downstream (intent make-act, sweet/elastic products) not yet rerun with it.

## Mutation makes new forms; a seed-hair plant becomes thread (scripts/audit-forms.ts, USES.THREAD)
Rich worlds seeds 12-16: 33-40 distinct body forms among 40 plants, 34-40 carry a character changed from the parent. Furred pod/dry-fruit plants (a seed-hair, cotton-like) stand in 4 of 5 worlds and arose from non-furred parents (0-1 lineages alive per world, 36-471 ever born). Nothing read them as a material.

`USES.THREAD` (default off, bake env THREAD=1): a new use 'thread' (soft binding, spun) from seed-hair (0.6), fibrous threads (0.25), furred surface (0.15). ALL=1 THREAD=1 FORCE=1 MAXTICKS=4096 seeds 5/37/3: thread found 3/3/2 times, kept as a practice of a place 3/3/2, always from "the hair of its seed pods". Modest, since seed-hair plants are rare at any place.
Limits: affordance is still a rule on states; softness/length/strength are not continuous; thread is not yet woven into anything (cloth, nets).

## Fibre graded from the genome (FIBRE.on, scripts/audit-fibre.ts)
Fibre length, strength and softness of a maker = sum of its genes' weighted pushes in chance units (the first version, a mean, averaged to 0.5 for every plant, sd 0.00-0.04; the sum gives sd 0.12-0.19). Parent-child step in length: median 0.07-0.22 (seed 14 small, seed 13 large), so a change is not always small.
Thread quality is the seed-hair/fibre rule scaled by length, strength, softness. Typical value 0.31-0.48, hardly above USES.MIN 0.3, so thread is found less often: ALL=1 THREAD=1 FIBRE=1 seeds 5/37/3: 1/3/0 (ungraded 3/3/2). The scale factor (2.2) is a posit and sets how many plants cross the threshold; not tuned to the outcome. Not yet done: a better fibre being sought out or kept over a poorer one, weaving.
