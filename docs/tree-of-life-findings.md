# Tree of life: what complexity needs (simulator `src/lib/tree-of-life.ts`)

Independent LUCA-to-complexity simulator (deterministic, 64 sites, up to 90 lineages, 2400 epochs). Search: `scripts/tree-sweep.ts`; ablation: `scripts/tree-ablate.ts`; validated candidates: `public/prebake/ecology-candidates.json`.

## Round 1 (model v1, 2 candidates x 5 seeds per arm, n=10)
| arm | score | maxC | eukaryote-grade | richness | trophic depth |
|---|---|---|---|---|---|
| intact | 0.752 | 8.0 | 14.4 | 37 | 5.0 |
| no oxygen | 0.782 | 8.7 | 17.0 | 46 | 5.8 |
| no predation | 0.526 | 1.8 | 0.2 | 62 | 2.3 |
| no parasitism | 0.593 | 7.7 | 14.5 | 19 | 2.8 |
| no endosymbiosis | 0.580 | 2.0 | 0.2 | 56 | 4.9 |
| no gene transfer | 0.751 | 8.4 | 21.6 | 40 | 4.9 |
| no seasons | 0.749 | 7.2 | 12.0 | 53 | 5.0 |
| no disturbance | 0.772 | 7.9 | 20.4 | 49 | 5.8 |
| uniform space | 0.725 | 7.1 | 16.8 | 46 | 5.5 |
| half light | 0.728 | 6.5 | 8.8 | 55 | 5.5 |
| half vents | 0.684 | 6.7 | 16.1 | 32 | 4.7 |
| no dispersal | 0.747 | 6.7 | 11.0 | 60 | 5.4 |

Reading: endosymbiosis is the gate to eukaryote-grade complexity; predation is needed for it (in v1 partly because hosts were defined as heterotroph OR predator); parasites hold diversity and trophic depth up (richness 37 -> 19 without them). Energy matters moderately. Seasons, patchiness, disturbance, dispersal barely matter here. Oxygen did NOT matter, which contradicts the energy-per-gene constraint the model was meant to have, so v1 understates oxygen. Validated winners beat the default environment only modestly (0.81 vs 0.745) after shrinking from 0.87 in search. Multicellularity is rare.

## Round 2 (model v2: genome cost 0.025, hosts decoupled from predation)

Search: two shards (28 random environments + 2 hill-climb generations each), top 5 per shard validated on 5 fresh seeds. Control (default environment, same seeds): 0.712. Best validated candidate: 0.805. Advantage is real but modest; the model discriminates weakly between environments.

Ablation, intact environment = 0.763 (10 runs per arm):

| Arm | Score | maxC | euk | rich | depth |
|---|---|---|---|---|---|
| intact | 0.763 | 7.7 | 11.6 | 40 | 4.9 |
| no endosymbiosis | 0.516 | 2.0 | 0.1 | 34 | 4.4 |
| no oxygen | 0.667 | 5.0 | 4.2 | 45 | 4.6 |
| no predation | 0.668 | 5.0 | 3.0 | 51 | 2.9 |
| no parasitism | 0.664 | 8.2 | 19.3 | 24 | 2.7 |
| half vents | 0.662 | 6.2 | 9.0 | 32 | 4.4 |
| no dispersal | 0.677 | 3.9 | 4.9 | 69 | 5.3 |
| half light | 0.700 | 6.7 | 7.8 | 35 | 5.0 |
| uniform space | 0.733 | 6.7 | 7.9 | 38 | 4.6 |
| no disturbance | 0.789 | 8.2 | 14.8 | 41 | 4.8 |
| no seasons | 0.803 | 8.2 | 19.9 | 41 | 5.0 |
| no gene transfer | 0.763 | identical to intact | | | |

Reading:
- Endosymbiosis is the gate: without it complexity never leaves the prokaryote range.
- Oxygen now binds (v1 it did not): removing it roughly halves eukaryote count.
- Predation and parasitism hold up trophic depth and diversity. Parasites also stabilise persistence (0.51 without them).
- Dispersal limits complexity (isolated patches fill with many simple lineages: richness 69, maxC 3.9). Connectivity is needed, not just energy.
- Seasons and disturbance are neutral to slightly harmful here. Do not treat them as requirements.
- Gene transfer shows zero effect, identical to intact. The transfer branch does fire (events log shows it) but its daughters apparently never matter; unresolved, either inert by design or a gap in the model.
- Multicellularity stays near zero in every arm; the model cannot yet say anything about it.

## Bridge test (regime layer, seed 23, 31 years, REGIME=1)

| | hand-set cycle | PRESSURE=1 (candidate 1) |
|---|---|---|
| famine / lean / glut years | 20 / 27 / 38 | 38 / 23 / 52 |
| preparations (hits / false) | 4 (1 / 3) | 6 (3 / 3) |
| missed bad or good years | 297 | 394 |
| hunger deaths, final pop | 2, 48 | 6, 39 |

One seed, so no claim of an effect. The real finding: in both runs people prepare in about 1% of the years they could have, even after 31 years. The bottleneck is the learner (belief needs repeated sign-outcome counts and clearing SURE=0.4), not the environment. Pressure only makes the world harsher here. Next: look at why belief rarely reaches SURE before changing any environment mapping.

## Lagged structure check (does the sim contain patterns people could exploit?)

Per-lineage abundance traced over the last 40% of a run (POPTRACE), differenced, lagged cross-correlation between lineages that persist (lags 4-32 epochs), top two validated candidates, one seed each.

- Persisting lineages with usable traces: 7 and 6.
- Pairs x lags with |cc| > 0.35: 0 of 210, and 1 of 150 (cc 0.84 at lag 32, most likely a daughter tracking its parent, not a food-web link).

Conclusion: late-run populations are close to equilibrium. The sim says what an environment needs for complexity to arise; it does not produce the rich, lagged cause-and-effect dynamics that would reward strategic reading. Those patterns have to be built at human scale (a seeded food web with chained, lagged, conditional links), using this sim's findings only as constraints (connected patches, trophic depth, parasite load).

## Human-scale food web (src/lib/native-web.ts, default off) — first learnability test

`bun scripts/web-learn.ts 40`: 40 seeded webs (9 nodes, depth 3, 35% conditional links, observation noise 0.35), ridge regression predicting next year's food and hazard from N years of blurred readings. R² by model depth (0 = weather only, 1 = every species' last reading, 2 = last 3 years, 3 = plus pairwise products):

| | depth 0 | depth 1 | depth 2 | depth 3 |
|---|---|---|---|---|
| food, 8 yrs | 0.13 | 0.20 | 0.43 | 0.42 |
| food, 64 yrs | 0.17 | 0.47 | 0.45 | 0.25 |
| hazard, 8 yrs | -0.24 | -0.19 | 0.04 | 0.07 |
| hazard, 64 yrs | -0.01 | 0.31 | 0.31 | 0.06 |

Reading: reading more of the web beats reading only the weather, and lags help when history is short, so modelling pays and is neither trivial (R² 0.3-0.5, not 0.9) nor hopeless. Depth 3 overfits at long history (too many product terms) and does not target the threshold gates, so the gated links are still undiscovered by these learners: that is the deepest tier. Not yet wired to any world.

## Web as the source of the signs (REGIME=1 WEB=1, seed 23, 31 years)

| | hand-set cycle | food web |
|---|---|---|
| preparations (hits / false) | 4 (1 / 3) | 31 (9 / 22) |
| missed bad or good years | 297 | 350 |
| cache actually used | 0.5 | 6.2 |
| hunger deaths, final pop | 2, 48 | 2, 42 |

One seed. People act on the signs about eight times as often, because the signs now have causes they can learn, but 71% of preparations are false alarms and most years are still missed. No survival gain yet (hunger deaths equal). Next: why belief stays below SURE for most years, and whether the false rate falls with more years or only with a better learner.

## Teaching the signs (REGIME=1 WEB=1 TEACH=0.7, seed 23, 31 years)

Why: each person learned the signs alone, and with ~400 deaths in 31 years most never lived long enough to learn them. An idealised learner with full attention and 20 years of evidence prepares in 26% of years and catches 59% of lean years (precision 46%); the bake's people prepared in about 2% of person-years. TEACH passes a share of the best-evidenced elder's sign counts to others at the place.

| | no teaching | TEACH=0.7 |
|---|---|---|
| preparations (hits / false) | 31 (9 / 22) | 186 (74 / 112) |
| precision | 29% | 40% |
| missed bad or good years | 350 | 242 |
| cache actually used | 6.2 | 30.5 |
| hunger deaths | 2 | 1 |

One seed. Knowledge that outlives a person is what lets the web be learned at all. Hunger deaths are too few here to say foresight saves lives yet.

## Five seeds, three arms (31 years each; seeds 23, 13, 17, 26, 2)

| | hand-set cycle | web | web + TEACH 0.7 |
|---|---|---|---|
| preparations | 11 | 58 | 329 |
| hits | 1 | 14 | 128 |
| precision | 9% | 24% | 39% |
| hunger deaths | 29 | 38 | 36 |
| final population (sum) | 114 | 105 | 97 |

Preparation and precision rise with the web and again with teaching, in 4 of 5 seeds (seed 13 stayed tiny, pop 4 with teaching). Survival does not improve: hunger deaths are equal or higher, and populations are small (4-42), so the signal is weak. The learning side works; the payoff side does not yet reward it. Prime suspects: the cache only partly offsets a bad season, a false alarm costs effort, and starvation here is driven by things the web does not touch (local scarcity, wounds).

## Located stock (STOCK=1 on top of WEB=1 TEACH=0.7; same five seeds)

Food can be set down at a place, spoils at the place's rate, and anyone there can take it. Nothing names it; use is learned from being fed or not.

| | web + TEACH | + STOCK |
|---|---|---|
| hunger deaths (5 seeds) | 36 | 22 |
| final population (sum) | 97 | 75 |
| seed 23: left / taken / fed / came up empty | | 742 / 239 / 749 / 2796 |

Use is near universal (in seed 23, 294 of the world's people left food and 257 took some), so it is picked up. Hunger deaths fall, but final population is lower, and about two thirds of what is left spoils before anyone takes it (742 left, 239 taken); a hungry person who looks finds nothing 79% of the time. So it behaves like leaking communal storage, not an efficient granary: leaving is chance-driven and not tied to need or season, so nothing yet makes people store ahead of a lean year. One run per arm, noisy (seed 13 collapsed to a population of 2). Not a win yet.
