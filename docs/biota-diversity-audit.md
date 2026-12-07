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
