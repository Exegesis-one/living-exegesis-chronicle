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
