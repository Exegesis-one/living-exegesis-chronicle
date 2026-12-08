# A better IAS (2026-12-07)

IAS = the six-enum Planetary Affordance Vector (energyFlux, fluidMedium, mineralPrecipitation, fluidDensity, inheritanceChannel, dissipationRate): 3072 combinations, picked once from the seed.

## What the IAS does now (scripts/audit-ias.ts, 40 rich worlds, seeds 5-44)
Share of between-world variance in outcome explained by each enum (eta squared; with 4 levels and 40 worlds, chance alone gives about 0.08):

| outcome | energyFlux | fluidMedium | mineral | fluidDensity | inheritance | dissipation |
|---|---|---|---|---|---|---|
| plant kinds | 0.19 | 0.57 | 0.16 | 0.01 | 0.04 | 0.10 |
| animal kinds | 0.15 | 0.30 | 0.25 | 0.00 | 0.01 | 0.05 |
| decomposer kinds | 0.51 | 0.04 | 0.07 | 0.02 | 0.05 | 0.07 |
| distinct plant forms | 0.17 | 0.56 | 0.14 | 0.02 | 0.05 | 0.08 |
| chain-forming spread | 0.18 | 0.07 | 0.06 | 0.01 | 0.11 | 0.01 |
| toxic spread | 0.19 | 0.06 | 0.16 | 0.07 | 0.04 | 0.02 |

- Two fields (fluidMedium, energyFlux) carry most of the effect. fluidDensity has 23 consumers in the code and no measurable effect on the tree; inheritanceChannel has 2 consumers and ~none.
- 99.4% of combinations make a LUCA/LECA (ias-viability.test.ts): the IAS excludes almost nothing and so does not shape which worlds are good.
- All 40 worlds produced an eater with high memory and manipulation: the substrate does not decide whether intelligence arises (crude criterion; to be checked against the real sapience test).
- Conclusion: the IAS is mostly four to six flavours of the same world. More enum values would not fix that.

## Why enums are the wrong shape
A category is a label that downstream code reads; a dynamical state is something that pushes back on what lives in it. Diversity and surprise come from feedback, thresholds and variability, none of which a one-time pick has.

## Design: a seeded substrate that is run, not picked
Deterministic throughout: hash-keyed draws, fixed time step, no clock, no global random, fixed operation order, hash-pinned tests.
1. Parameters (continuous, drawn from the seed; the six enums become a classification of them, so old worlds and tests keep their meaning when the new layer is off): star spectrum (colour), orbital insolation and its cycle, spin, gravity, atmosphere (reduced vs oxidising; pressure), ocean fraction, tides, volatile inventory, bulk composition (iron, silica, carbon, sulphur, salt).
2. A short deterministic run of coupled systems, each chosen because it gives structure or regimes, not for realism:
   - Climate with cloud-albedo feedback (energy balance, a few latitude bands): bistability gives hothouse, snowball and temperate regimes from nearby parameters; seasons from spin and tilt.
   - Reaction-diffusion fields (Gray-Scott-like) for chemical and colour patterns: stripes, spots, voids and clouds of concentration, which become patchy resource and pigment geography.
   - Hydraulics: flow accumulation and erosion already exist (native-map); add storage (lakes, aquifers) and flood pulses.
   - Voids: porosity and cavity networks (caves, vents, fissures) as protected, stable niches.
   - Redox ladder: which couples of reduced and oxidised stuff the planet offers sets which metabolisms pay; ore concentration by hydrothermal gradients gives metals; an iron core with magnetite gives pole and pullable materials; a surplus of stored reduced carbon (productivity beyond decay) gives fuel; atmospheric oxygen above a threshold lets fire exist.
   - Variability on several time scales (1/f), over a patchy map with limited connection: sustains many kinds (storage effect, island effects).
3. Outputs the tree and people read: selection pressures (light, heat, gravity, dryness, salinity, patchiness), energy sources, material stocks with their properties (the materials layer), colour palette (from the spectrum), and seasonality.
4. Regularly good worlds: deterministic rejection sampling. Draw candidate k from hash(seed, k), run the cheap substrate, keep the first that scores on diversity proxies (regimes present, patch contrast, redox range). The seed still fully determines the world; bad corners are skipped in the same way every time.

## What would make the traits we want
Each wanted trait needs a cause the substrate actually supplies:
- fibre and wood: gravity and canopy light competition (tall, dense, light-limited stands)
- fuel and fire: oxidising air, stored reduced carbon, ignition (lightning, vents)
- sweet and elastic products: sugar-rich and chain-forming chemistry, which follows which feedstock compounds the substrate supplies
- metals and magnets: redox gradients, ore concentration, an iron core
- shelter: caves and voids, cold seasons
- travel and trade: hydraulics, patch contrast, seasons
Scaffold conditions, not outcomes: nothing says "make cotton"; the substrate makes seed-hair pay under certain wind and dispersal conditions and the tree finds it.

## Critical notes
- Richer dynamics does not by itself give emergence; coupling does. The audit shows the tree barely reads six of the current fields. Wire pressures into the tree (habitat, size, dispersal, upkeep) first; a bigger IAS that the tree ignores is a bigger label.
- Cost: a short substrate run must stay cheap (seconds). Use coarse grids and few bands.
- Tuning risk: bistability and criticality are easy to over-fit. Measure across 100+ seeds: variance of outcomes explained by substrate parameters (target: most parameters matter, not two), share of worlds with each regime, share with sapience (should not be 100%).

## Steps (all default-off)
1. Continuous parameter vector derived deterministically beside the enums (enums computed from it for old callers). Audit its spread.
2. Climate with cloud feedback and seasons; check regimes appear across seeds.
3. Redox and atmosphere; feed materials (fuel, ore, pole) and metabolisms.
4. Reaction-diffusion and voids as patch and niche geography.
5. Couple to the tree (pressures) and re-run the eta-squared audit; the number to move.
6. Deterministic rejection sampling of candidates.

## Clarification (Tony): the aim is a new big-bang event per seed
Today's opening is glob-cascade.ts: one glob divides unevenly, pieces push each other under conservation, the IAS fixes the constants, and the most contained glob becomes the biological seed (scripts/audit-cascade.ts, 60 runs each):
- Same IAS, 60 seeds: the handed-over glob varies a little (heat sd 0.10, spin sd 0.52, held-rounds sd 0.9). One seed, 60 IAS values: heat sd 1.43, density sd 0.39: the IAS moves it more than the seed does.
- What comes out is one point: a handful of scalars (mass, heat, spin, held, density, viscosity). It has no space in it: no gradients, patches, voids or neighbours. Everything spatial later (map, minerals, patchiness) is built separately and does not descend from it.

Reading: the cascade is a good story for individuation and keeps conservation checkable. It cannot supply geography or chemistry, and interference of fractal fields can, but only with feedback.

### Notes on the fractal-interference idea
- Superposed fields are linear: the sum of waves adds, it does not create. Complexity comes from what is done to the sum: a threshold (condense where the sum passes a level), a product or modulation (one field sets another's frequency or phase), or feedback (a field's value moves the parameters that make it). Thresholded interference of several fractal fields gives a web of nodes, filaments and voids; cross-modulated fields give regime changes and defects.
- Chemistry fits as the second stage: a reaction network (random catalysis, autocatalytic sets) run in each condensed node, with the node's composition as feedstock. The world's compounds (today a hash draw in organism-phenotype) then descend from the node.
- Clouds, hydraulics, colour: planetary-stage fields once a node is a world; the same coupled-field machinery, different parameters.

### Proposed architecture (each stage deterministic; the cascade stays and is fed by the field stage)
1. Field stage: K fractal fields (different dimension and scale) drawn from the seed, cross-modulated, summed; nodes where the sum passes a threshold, voids where it stays low. Output: nodes with mass, heat, spin, composition, neighbours.
2. Cascade stage: runs per node (the current rule, now with several starting globs, not one posited glob).
3. Chemistry stage: reaction network in the winning node(s); output replaces the hash-drawn compounds.
4. Planet stage: climate, hydraulics, voids from the same field machinery.
5. Selection: deterministic rejection sampling on structure measures.

### How to tell it helps (before wiring anything)
Prototype stage 1 alone and compare with the cascade on: (a) how many distinct nodes and what scale range; (b) void fraction and filament length; (c) spread between seeds of what is handed on (several nodes with properties, not one glob); (d) whether cross-modulation adds regimes that plain superposition does not.

## Prototype: coloured clouds (scripts/proto-cloud-life.ts, seeds 1-60, 96x96, 6000 steps)
One clear substrate and three hues; each hue feeds on the substrate (U + 2V -> 3V), spreads, is lost at its own rate (the seed draws feed F 0.015-0.065, loss k 0.045-0.075 per hue, spread 0.04-0.12) and drifts slowly into the next hue (mixing).
Outcome by seed (crude classification on blob count and area): 37 fill the field (one hue wins), 6 one body, 5 die, 6 few spots, 1 many spots, 5 replicating spots (blob count keeps rising from 4 seeds to 20-30+ and stays). So persistent bounded structures in 12 of 60 (20%), replication in 5 of 60 (8%).
Not measured: whether offspring resemble parent (heredity), whether hue variants persist and compete, whether metabolism or boundary is anything but the pattern itself. Only a pattern-level answer: such a field does make self-maintaining, dividing spots, and a seed-drawn condition set gives them in a minority of worlds, so a deterministic retry (seed, attempt) would make them regular. Crude and a posit: a generalised Gray-Scott, not a model of cosmos.

## Clouds laid over the IAS (scripts/proto-cloud-ias.ts; 60 seeds, 4000 steps, MODE=base|ias|dm)
IAS constants set the cloud field (each a posit): fluidMedium sets spread (vapor-sparse widest, viscous least), mineral which hue keeps best, energyFlux how the feed arrives (steady, periodic, flaring, or vents), dissipation an extra loss, inheritance how faithfully a hue is copied, fluidDensity how strongly the hidden mass pulls (dm mode).
Verdicts: base 5 replicating, 12 structured of 60, 38 fill; ias 15 replicating, 32 structured (53%), 24 died, 3 fill. Hue coexistence (two or more hues in a structured world): base 9 of 12, ias 29 of 32.
Caution: ias mode also narrows feed and loss to a band near where such spots are known to live (feed 0.03-0.042, loss ~0.062), so part of the gain is that band, not the IAS. The IAS effect is separate and visible: share of between-world variance in "structured" explained by fluidMedium 0.51, energyFlux 0.32, mineral 0.12 (base 0.01-0.05 each). Corners kill: vapor-sparse 13 of 14 died, chaotic-flaring 14 of 16 died. That is a real IAS window, narrower than the 99.4% viability of the old tree, and the setting of its width is a posit (the flaring amplitude, the spread scale).

### Hidden mass field (MODE=dm, 60 seeds)
A fixed fractal field D that does not react and is not seen; visible cloud drifts toward its high places (conservative, strength set by fluidDensity). Verdicts: 15 replicating, 18 few, 2 many, 10 one body, 14 died, 1 fills; structured 35 (ias alone 32), died 14 (ias alone 24), two or more hues in 31 of 35. Visible cloud follows the hidden field weakly (correlation 0.17). Effect of the coupling strength (fluidDensity) on outcome: none measurable (variance share 0.00).
Reading: as built the hidden field mainly helps worlds survive (fewer die), not diversity or structure; it does not yet shape where structure gathers strongly. Untested: a field that evolves with the cloud (feedback), a stronger or more peaked field, or one that sets the feed rate where it is dense. The 3-point fluidDensity map is a posit and may simply be too weak.

### Evolving hidden field and self-gravity (seeds 1-30, 4000 steps)
dm2: the hidden field D slowly gathers mass where cloud is (0.004 x (cloud - 0.1) per ten steps), pulls 2.5x harder, and raises the feed where it is dense. dm3: the cloud's own weight (blurred) adds to the pull.
| mode | structured | replicating | died | visible-hidden correlation |
|---|---|---|---|---|
| ias | 16 | 8 | 11 | - |
| dm (static, weak) | 18 | 7 | 7 | 0.17 |
| dm2 (evolving, strong) | 8 | 2 | 18 | 0.64 |
| dm3 (self-gravity) | 2 | 0 | 28 | 0.08 |
dm2 makes structure trace the hidden field (0.64) but at a cost: most worlds die (18 of 30; the pull concentrates cloud faster than it can feed). dm3 is far too strong: 28 of 30 die.
Heredity (dm2 only; counters added to the script, not yet run for the other modes): 39 split events in the last 1000 steps; in 93 of 95 daughter-parent pairs the daughter's dominant hue matched its parent's, 2 differed. So the spots are heredity-with-rare-variation at the level of colour, but this is expected from a drift rate (mu) that is tiny, and the test does not show that anything beyond hue is inherited.
Reading: the hidden field is a real lever (it can organise where life gathers) but the useful strength lies between dm and dm2, and a pull that outruns the feed kills worlds. Next: sweep pull strength and feed bias on a finer grid; run the heredity counters on ias and dm for comparison.

### Overlays: hydraulics and nuclear (OVER=h,n over MODE=ias; seeds 1-30, 4000 steps; heredity counters on all four)
Hydraulics: nutrient and cloud drift downhill over a fractal terrain (cloud at half the rate); the medium sets the rate (aqueous 0.8 ... viscous 0.2, x3). Nuclear: patchy ore (top of a fractal field); decay heat adds feed (0.012), radiation adds loss (0.006) and copying error (0.004), all fading with a half-life drawn from the seed (800-26000 steps).
| overlay | structured | replicating | died | daughters whose hue differs from the parent's | worlds with a hue change |
|---|---|---|---|---|---|
| none | 16 | 7 | 11 | 4 of 837 (0.5%) | 1 |
| hydraulics | 10 | 2 | 18 | 50 of 436 (11.5%) | 5 |
| nuclear | 15 | 7 | 11 | 4 of 807 (0.5%) | 1 |
| both | 10 | 2 | 18 | 41 of 435 (9.4%) | 4 |
- Hydraulics changes the character: more worlds die (flow strips nutrient from highlands) but lineages that survive vary far more (hue changes in a tenth of divisions instead of 0.5%).
- Nuclear as built does nothing measurable: the ore patches are small and fade, and life mostly lives elsewhere. It was not tuned to the outcome. Strength and placement are posits and can be varied, but a bigger effect here would be a choice, not a finding.
- Reading: nuclear physics' real consequences are not at this scale. Radiogenic heat (long-lived, planet-wide), heavy-element inventory (ore, magnetic and dense materials) and mutation rate belong at the planet and materials stage, where they feed vents, the materials layer (fuel, pole, edge) and copying error globally.

## Bridge: cloud spots as founding lineages (src/lib/cloud-field.ts, CLOUD.on default off; scripts/audit-biota.ts with CLOUD=1)
The cloud field (IAS-set constants, hydraulics, 64x64, 2400 steps, up to 4 sparkings per world) is run per seed; each persistent spot (up to 6) starts a further lineage beside the first cell: its colour sets how much light it takes (harvest up, ingestion down in step, by a band drawn per seed) and the ground under it sets its starting habitat. No spots: the tree is unchanged (checked: the 8 no-founder worlds are identical to off; seed 12 unchanged, 6622 born, 99 alive).
Seeds 1-16, rich radiation. 8 of 16 worlds got founders (the other 8 died out four times running, which is a limit of the IAS corners). Among those 8, off -> on: alive kinds 112 -> 123 (mean), plant kinds 28.4 -> 30.6, animal kinds 33.5 -> 37.2, distinct plant forms 27.5 -> 29.5, decomposer kinds 2.8 -> 1.5.
By world: four worlds that were below the ceiling rose (plants 13 -> 20, 12 -> 16, 15 -> 40, 34 -> 40; animals 22 -> 40, 25 -> 40, 21 -> 40), four were already at the ceiling and so cannot show a gain (kinds capped at 40), one collapsed (seed 9: alive 89 -> 34, plants 33 -> 9). Chemistry spread: chain sd moved up in 5, down in 2; toxic sd mixed. Decomposers fell in 5 of 8.
Reading: several starts help a world that was thin, and can hurt one (seed 9, more founders = more competition early). The ceiling (40 per niche) hides any gain in the other worlds; a ceiling probe on the same seeds is needed to see whether founders make more varied kinds or the same number. Not yet: habitat differences between founders feeding the tree's pressures beyond the starting value; hue variants as heritable variation; decomposers fell, which needs a look.

### Bridge, corrected (habitat mapping fixed; ceiling raised to 120; scripts/audit-biota.ts, 8 worlds that got founders)
Bug: founder habitat was 1 - ground, so cloud on low wet ground began on dry land and died in the first generation (founders showed extinctAt 1; only the first cell's line survived). Habitat is now the ground height itself (0 low and wet, 1 high and dry), the same scale as the tree's habitat. The off/on comparison above (ceiling 40) was run with the bug and is superseded.
Off -> on, mean of the 8 (seeds 1, 2, 5, 9, 11, 13, 14, 16), CEILING=120: alive kinds 149 -> 213; plant kinds 37.5 -> 69.8 (7 worlds up, 1 down); animal kinds 61 -> 87; distinct plant forms 34 -> 63; decomposers 2.9 -> 3.5. Chemistry spread across plants: chain sd 0.11 -> 0.136 (up in 6 of 8), sweet 0.17 -> 0.176, toxic 0.28 -> 0.26.
Biggest: seed 11 plants 15 -> 57, animals 21 -> 118; seed 16 plants 37 -> 120, animals 77 -> 120; seed 13 plants 64 -> 120. One world worse: seed 9 (alive 94 -> 69, plants 33 -> 20, decomposers 6 -> 1).
Reading: several founders on different ground give far more kinds and forms, not the same number: the gain is real once the ceiling is raised and the habitat is right. Chemistry spread moves only a little, which fits the earlier finding that chemistry is set by the compound network, not by the number of kinds. 8 of 16 worlds still got no founders (the IAS corners kill the cloud) and are unchanged; their tree is the old one. Seed 9 and the decomposer count remain to look at.
Caveat: only 8 worlds, ceiling 120 is itself a work bound, and several worlds hit it (plants 120 in 4 of the 8 with founders), so the true gain is understated there.
