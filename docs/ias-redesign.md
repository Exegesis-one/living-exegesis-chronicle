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
