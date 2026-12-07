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

## Regime layer rerun with a 240-tick year (125 years per bake, 5 seeds)

A person lives ~3500 ticks; the earlier 960-tick year gave her ~4 seasons. At 240 ticks she gets ~15 and the bake spans 125 years. Totals over 5 seeds:

| | hand-set cycle | web | causal models | causal models + stock |
|---|---|---|---|---|
| preparations | 1607 | 3789 | 719 | 669 |
| hits | 473 (29%) | 1295 (34%) | 390 (54%) | 319 (48%) |
| hunger deaths | 12 | 30 | 32 | 23 |
| final population (sum) | 89 | 121 | 124 | 110 |

Causal models act less often and far more accurately (54% against 34%), and they copy where others look (531 copies, 589 held links in seed 23). No gated link was ever held (gated 0), so the deepest tier is still unfound. Survival is not better: hunger deaths are equal to the web arm. The hand-set cycle's lower hunger deaths are not comparable, since its years are milder than the web's. So accuracy has risen but acting on it still does not pay enough.

## Multicellularity: stalled, and why (counterfactual probe, 6 runs per arm)

In the three candidates that produced a multicellular lineage, none ever exceeded 0.5 population: stillborn mutants, with no predators alive. Probe:

| change | multicellular alive | max mc |
|---|---|---|
| as is | 0 | 0.13 |
| cost x0.5 / x0.25 | 0 / 0 | 0.14 / 0.14 |
| size uptake +0.2 / +0.5 / +1.0 | 0.17 / 0.17 / 0 | 0.19 / 0.18 / 0.13 |
| uptake +0.5 and cost x0.5 | 0.33 | 0.30 |
| no predation (with or without uptake) | 0 | 0.12-0.13 |

No single change flips it. Cost and uptake together help a little, and removing predation hurts. The missing midpoint is probably not a cost or a benefit but how a new lineage gets started: a mutant begins at ~0.05 of a patch and has to invade a resident competitor. Next probes: how mutants are seeded, and a facultative (cheap, reversible) stage.

## Invasion probe (multicellularity), after fixing how the mutant is founded

At epoch 1500 a mutant of the commonest eukaryote with the given `mc` is founded as 3% of the parent in every patch it occupies (founding it in one patch made even an exact clone shrink 7%/epoch, a source-sink artefact). Mean final lineage size relative to founding, 3 seeds, one candidate:

| arm | clone | mc 0.2 | 0.4 | 0.6 | 0.9 |
|---|---|---|---|---|---|
| as is | 0 | 0 | 0 | 0 | 0 |
| uptake +1.0, cost x0.25 | 0 | 0 | 0 | 0 | 6.1 |
| uptake +2.0, cost x0 (2 runs) | 0 | 0 | 0 | 12.8 | 30.3 |

Two findings:
1. **Even an exact clone goes extinct** over 900 epochs (it settles near a fifth of its founding size within 100 epochs, then erodes). This model has no neutral drift: a new lineage persists only with a decisive advantage over everything already there. That is a general bias against novelty, and probably why only 6-8 lineages survive in any run.
2. **Multicellularity has a slope only at extreme settings:** large bodies win only when the size advantage is huge and the cost almost nil. Cost and uptake tweaks are not the missing midpoint.

Candidate midpoint: a niche only large bodies can use (size-structured resources: attached or deep resources, large particles), so a multicellular lineage competes with a smaller set of rivals instead of the whole community. This is how real size-structured ecosystems let large and small coexist. Next: add it behind a switch, then rerun the invasion probe.

## Size-structured niche (bigNiche): negative result

Invasion probe with a pool only bodies past size ~2.5 can use (supply 0.6 per patch), alone and with cost x0.5, mc 0.2-0.9, 3 seeds: every lineage, including the clone, ends extinct (growth 0 in all 15 cells). The niche does not rescue multicellularity as built. Reading: a multicellular mutant shares its parent's niche trait, so it competes head-on with the parent whatever pool it can also use; new lineages in this model persist mostly by moving into an empty niche bin (niche mutations), not by a body-size step. Next bisection: pair the mc step with a niche shift (a step that is half "bigger", half "elsewhere"), and test whether the model needs weak neutral drift or rare-type advantage at all.

## Ladder test: eukaryote -> eukaryote in an empty niche -> multicellular (invasion probe, 3 seeds)

| arm | clone | mc 0.2 | 0.4 | 0.6 | 0.9 |
|---|---|---|---|---|---|
| same niche | 0 | 0 | 0 | 0 | 0 |
| empty niche | 2.1 | 0 | 0 | 0 | 3.1 |
| empty niche + big pool | 20.0 | 3.9 | 0.7 | 11.5 | 6.6 |

Hop 1 passes: an exact clone moved to the least-occupied niche establishes (grows 2x; 20x with the big pool). So the niche route is real and the probe discriminates. Hop 2 fails: with no rivals, multicellular bodies do worse than the non-multicellular clone at every step (relative 0.03-0.58, medians 0). Reason: multicellularity is dominated by the plain `size` trait. Size reaches the same predator refuge and big pool for 0.006/step per unit, while multicellularity costs about double for the same size. Single cells face no limit on size, so nothing is left for multicellularity to do. Missing physics: surface to volume. A single cell cannot feed a large interior by diffusion, so its upkeep must rise steeply with size, and a body with internal transport escapes that. Added as TUNE.diffLimit (default 0, off); next run tests it.

## Diffusion limit (single-cell size upkeep, relieved by multicellularity): first test

Empty niche + big pool, invasion probe, growth relative to the exact clone (2-3 seeds, one candidate; noisy):

| diffLimit | mc 0.2 | 0.4 | 0.6 | 0.9 |
|---|---|---|---|---|
| 0 | 0.20 | 0.03 | 0.58 | 0.33 |
| 0.02 | 0.89 | 0.26 | 0.00 | 0.95 |
| 0.05 | 0.69 | 1.44 | 0.37 | 0.27 |

Medians of the lineages go from 0 (all extinct) to 8-13 at the stronger limits. The limit moves multicellularity from always dominated to competitive and, in one cell (limit 0.05, mc 0.4), ahead of the clone. The pattern across mc is not smooth, so with 2-3 runs per cell this is a pointer, not a result. Needs more seeds and a second candidate before the limit is accepted as the missing midpoint.

## Diffusion limit: confirmation (two candidates, 9-12 runs per cell, empty niche + big pool)

Growth of the founded lineage; relative to the exact clone in brackets.

| diffLimit | clone | mc 0.4 | mc 0.9 |
|---|---|---|---|
| 0 | 28.1 (median 11.5) | 6.8 [0.24] (median 0) | 9.6 [0.34] (median 0) |
| 0.05 | 8.1 (median 4.7) | 61.7 [7.6] (median 13.4) | 8.4 [1.04] (median 2.3) |
| 0.1 | 18.4 (median 15.2) | 2.6 [0.14] (median 0) | 2.7 [0.14] (median 0.01) |

At limit 0.05 a multicellular body at mc 0.4 beats the clone (median 13.4 against 4.7) and mc 0.9 matches it. At 0 and 0.1 it loses. So there is a window: too weak a limit and size is free, too strong and bodies cannot grow. The mean at 0.05 is skewed by a few large lineages, so the median is the safer figure. A real but narrow effect; the limit is a physical constant the substrate should fix, not a dial to tune per run. Next: a full natural run (no injection) with the limit and the big pool, counting multicellular lineages alive at the end, since that is the original stall.

## End-to-end: natural runs from scratch, multicellular lineages alive at the end (2 candidates x 6 seeds)

| arm | runs with a multicellular lineage | max mc | eukaryotes | score |
|---|---|---|---|---|
| as is | 0/12 | 0.13 | 13.8 | 0.75 |
| diffusion limit 0.05 | 0/12 | 0.14 | 8.5 | 0.69 |
| limit 0.05 + big pool | 2/12 | 0.23 | 8.8 | 0.72 |

The first multicellular lineages that persist without injection appear, in 2 of 12 runs, with both the limit and the big-body pool. It is not robust, and the limit costs the earlier rung: eukaryote counts fall by a third (the limit also penalises large single-celled eukaryotes). Next: size-dependent selection (running in the invasion probe), and a limit that bites only past eukaryote size.

## Size-dependent selection (invasion probe, two candidates, 6-8 runs per cell, limit 0.05 + big pool)

Growth relative to the exact clone (median growth in brackets):

| size selection | clone | mc 0.4 | mc 0.9 |
|---|---|---|---|
| 0 | 1 (12.7) | 3.5 (16.7) | 1.1 (5.6) |
| 0.02 | 1 (6.3) | 0.33 (0.1) | 0.54 (0) |
| 0.05 | 1 (2.9) | 1.3 (0) | 2.9 (19.4) |

With no selection the window at mc 0.4 replicates (3.5x the clone). With strong selection (0.05) the advantage moves to the larger body (mc 0.9, median 19.4 against the clone's 2.9), as expected if selection for size favours more multicellularity. The middle strength loses for both. Selection moves where multicellularity pays; it does not clearly widen the window. Small numbers.

## End-to-end ladder with the limit's start moved (2 candidates x 6 seeds, natural runs)

| arm | runs with a multicellular lineage | max mc | eukaryotes | score |
|---|---|---|---|---|
| limit 0.05 from 1.5 + big pool | 2/12 | 0.23 | 8.8 | 0.72 |
| limit 0.05 from 3.0 + big pool | 1/12 | 0.20 | 11.3 | 0.77 |
| limit 0.1 from 3.0 + big pool | 0/12 | 0.18 | 13.7 | 0.78 |
| limit 0.05 from 3.0 + big pool + size selection 0.05 | 0/12 | 0.13 | 10.4 | 0.77 |

No setting gives robust multicellularity. Moving the limit to bite only past eukaryote size keeps eukaryotes (11.3 vs 8.8) but the window shrinks to 1/12; stronger limit or size selection gives 0/12. The trade-off is real: what makes large bodies pay also costs the earlier rung. Next bisection: a facultative/clonal stage (a half step between single cell and body), or pairing the mc step with a niche shift.

## Facultative colony half step (switch `TUNE.facultative`, default off; 2 candidates x 6 seeds, natural runs)

A body-forming lineage is colonial only while the big-body pool pays more than the colony costs (fraction of time u = sigmoid(margin / facultative)); colony cost, diffusion relief and pool share scale with u.

| arm | runs with a multicellular lineage | eukaryotes | score |
|---|---|---|---|
| control (limit 0.05 from 1.5 + big pool) | 2/12 | 8.8 | 0.72 |
| facultative 0.01, from 1.5 | 1/12 | 10.8 | 0.73 |
| facultative 0.03, from 1.5 | 1/12 | 11.2 | 0.73 |
| facultative 0.01, from 3.0 | 0/12 | 9.0 | 0.72 |

Result: the facultative stage repairs the eukaryote cost (8.8 to about 11) but does not raise multicellularity (1/12). Cheap colony form removes the penalty without creating a reason to commit to the body. Negative for the robust-multicellularity goal. Eight arms across the diffusion limit, size selection and facultative form now agree: the gap is in what a body *gains*, not what a single cell loses.

## Gape limit: a benefit only bodies can reach (switch `TUNE.gape`, default off; 2 candidates x 6 seeds, natural runs)

Prey past the big-body threshold are shielded from attack by a fraction `gape` unless the attacker is itself big.

| arm | runs with a multicellular lineage | max mc | eukaryotes | score |
|---|---|---|---|---|
| gape 0.5 + limit 0.05 from 1.5 | 0/12 | 0.16 | 11.2 | 0.70 |
| gape 0.9 + limit 0.05 from 1.5 | 2/12 | 0.22 | 8.9 | 0.69 |
| gape 0.9 + facultative 0.01 + limit | **4/12** | **0.37** | 9.8 | 0.72 |
| gape 0.9, no limit, no pool | 0/12 | 0.15 | 18.9 | 0.77 |

Best so far: 4/12, with the highest multicellularity (0.37). The three ingredients stack (pressure on single cells, a prize only bodies reach, a cheap facultative route); none works alone (the last arm: 0/12, and it has the most eukaryotes, 18.9). Still not robust. Next: stronger gape/pool prize with facultative form; more seeds on the best arm to see whether 4/12 holds.

## Confirmation, 24 runs per arm (2 candidates x 12 seeds, natural runs)

| arm | runs with a multicellular lineage | mean alive | max mc | eukaryotes |
|---|---|---|---|---|
| gape 0.9 + facultative 0.01 + limit 0.05 from 1.5 | **8/24** | 1.08 | 0.37 | 10.1 |
| gape 0.97 (same otherwise) | 3/24 | 0.58 | 0.24 | 11.9 |
| gape 0.9 + pool supply 1.0 | 6/24 | 1.42 | 0.33 | 9.9 |

The 4/12 result holds (8/24, one run in three) and eukaryotes stay near 10. A gape of 0.97 is worse (a total refuge removes the pressure that pushes lineages toward bodies); a richer pool is no better. This is the first setting that gives multicellular lineages at a stable rate without an injection. Still a minority of runs, and the setting is tuned to this model, so it is a scaffold: next, hold it fixed and climb to the next rung, with a from-scratch rerun at each step.

## Mitochondria rung check (`scripts/tree-mito.ts`; best multicellular setting, 24 natural runs)

8/24 runs with a multicellular lineage (same as before). Of 26 multicellular lineages alive at the end, 22 (85%) carry an endosymbiont (sym >= 1); of 242 eukaryote lineages, 240 (99%) do. So the mitochondrion rung is passed: eukaryotes here essentially always descend from an endosymbiosis, and the bodies sit on top of it. Caveat: the fact that nearly every eukaryote carries one means it is close to a precondition of the model's eukaryote definition (cmp > 0.5) rather than an independent finding; the sharper test is whether eukaryotes without an endosymbiont can persist (an ablation with `esym` 0).

## Endosymbiosis ablation (`scripts/tree-esym0.ts`; best multicellular setting, 24 natural runs)

| env.esym | runs with a multicellular lineage | eukaryotes | score |
|---|---|---|---|
| as candidate | 8/24 | 10.1 | 0.72 |
| 0 | 0/24 | 0.46 | 0.49 |

With endosymbiosis off, eukaryotes nearly vanish (10.1 to 0.46), bodies vanish and the score drops from 0.72 to 0.49. So the mitochondrion rung is a genuine dependency of the model, not a labelling artefact: nothing above it exists without it. This also closes the caveat in the previous section.

## Sexual reproduction rung (`TUNE.sex`, default off; `scripts/tree-sex.ts`; best multicellular setting, 16 natural runs per arm)

Sex is a heritable propensity `sx` (eukaryotes only, starts at 0, drifts by mutation, upkeep 0.015 * sx); a daughter of a lineage with sx > 0 is a recombinant with a co-occurring eukaryote partner when one exists. Nothing says it pays.

| arm | runs with body | eukaryotes | eukaryotes with sx > 0.3 | recombinant lineages | score |
|---|---|---|---|---|---|
| sex off | 7/16 | 11.6 | 0 | 0 | 0.73 |
| sex on | 7/16 | 12.6 | 2.1 | 1.3 | 0.71 |
| sex on, no parasites | 6/16 | 16.2 | 1.8 | 1.6 | 0.70 |
| sex off, no parasites | 5/16 | 19.3 | 0 | 0 | 0.71 |

Result: sex arises (about one eukaryote in six carries it) and persists at its cost, but does not spread, and it is not parasite-dependent (1.8 without parasites vs 2.1 with): no Red Queen signal. Sex does not raise the score. Honest reading: this model is species-level, with no variation inside a lineage, so the real benefit of recombination (shuffling standing variation, purging mutations) has nothing to act on. Recombination here only mixes two lineages' trait vectors, which is closer to horizontal transfer, and that has been inert throughout. This rung cannot be passed in this model without adding within-lineage variation, a structural change, not a parameter. Flagged: a mechanism, not a condition; deferred.

## Making a bad year bite, and whether foresight pays (human scale; seeds 101-103, 30,000 ticks, REGIME + WEB + MODEL + STOCK, year 240)

Baseline check first: with the regime layer on and 41 famine years in 125, deaths were 177 age, 7 wounds, 1 hunger. The world did not let hunger kill, so foresight could not matter. New default-off switches: `native-yield.ts` (`CUT=lean,famine`: foraging yield falls in the hard season of a lean or famine year), `REGIME.BLIND` (control: nobody prepares), `REGIME.CACHEMAX`, `SURPLUS_X`, `DRAWX`, `DRAINX`.

- Drain multiplier alone (x3, x6): hunger deaths 1 and 6. Stores refill from foraging; draining them does not kill.
- Yield cut (0.5/0.9 and 0.8/1.0): hunger deaths 9 and 10 in one seed (from 1). This is what made a bad year bite.

Hunger deaths over seeds 101-103, with the yield cut 0.8/1.0 (model = people read the web and prepare; blind = nobody prepares):

| cache setting | model | blind |
|---|---|---|
| as built (cache 3, draw 0.3) | 28 | 19 |
| cache 12, surplus x2 | 33 | 19 |
| cache 12, surplus x2, draw 4 | 29 | 19 |

Cache use rose from about 1 to 21-40 units, so the stored food is really being eaten, yet preparers do not die less. Hunger kills only 2-10% of deaths in any arm; age still dominates. Preparing carries a cost (effort and store), and a reader of a false sign pays it for nothing (48-53 false alarms against 28-42 hits in earlier runs). Foresight has no net payoff here: the gap between reading the year and not reading it is not yet large enough to outweigh its cost. Honest status: a negative. Not yet diagnosed: who actually dies of hunger (young, unplaced, or the preparers). Next: record the state of each hunger death (was she ready, had she cache, how old) before changing more.

## Why foresight did not pay, and the condition that makes it pay (human scale, seeds 101-109)

Diagnosis: all hunger deaths in the earlier arms were people who had not prepared (none ready, none with cache). Counting person-famine-years (`expReady`/`expNot`) showed preparers were only 6-9% of exposures, and those who did prepare died at the same rate as those who did not (3/113 ready vs 24/642 not, with the care channel on). The cause was arithmetic, not belief: the preparation window (cue to hard season, 60 ticks) holds one or two regime steps (every 40 ticks), each moving at most 0.25 * SURPLUS of store to the cache, so a preparer cached about 1 unit against a famine need of about 10, and the draw rule (top up to 0.3 per step) could not spend it fast enough anyway. A famine drains stores faster than a cache sized for the old rules can supply.

With the cache sized to the famine (cache cap 12, transfer per step 6 via `SURPLUS_X=24`, draw to 4 via `DRAWX=4`, care channel on, yield cut 0.8/1.0), cache use rose to 190-290 units per world and hunger deaths per famine exposure fell:

| | person-famine-years | hunger deaths | rate |
|---|---|---|---|
| prepared | 125 | 3 | 2.4% |
| not prepared | 1182 | 77 | 6.5% |

Rate ratio about 2.7 (if the rates were equal 8 deaths would be expected among the prepared; observed 3, p about 0.04 by a Poisson count). Seven seeds, one setting, small counts, and preparers may differ from non-preparers in other ways (older, better placed), so this is suggestive, not shown. It is the first setting where foresight has a measurable payoff. Costs: the harsh setting shrinks worlds (final populations 2-23; seed 104 did not finish), and the sizes of the cache, transfer and draw are posits matched to the famine size, i.e. conditions scaffolded to make saving possible, not outcomes. The worlds are now on the edge of collapse, so the next step is to find the milder cut at which worlds persist and foresight still pays.

## Milder yield cut: worlds persist and foresight still pays (seeds 101-105, 4 worlds finished per arm; cache 12, transfer x24, draw 4, care on)

| yield cut (lean, famine) | mean final population | prepared: famine exposures, hunger deaths | not prepared |
|---|---|---|---|
| 0.5, 0.9 | 20.2 | 79, 0 | 990, 45 (4.5%) |
| 0.65, 1.0 | 16.8 | 58, 1 | 887, 38 (4.3%) |

Pooled, the prepared die of hunger at 1/137 (0.7%) against 83/1877 (4.4%) for the unprepared: if the rates were equal about 6 deaths would be expected among the prepared, and 1 was seen (Poisson p about 0.02). Together with the previous section, foresight now pays in 15 worlds across three cut levels, and the milder cuts keep populations near 17-20 instead of 2-23. Caveats unchanged: the prepared may be older or better placed (selection), counts are small, the sizes of cache, transfer and draw are scaffolds matched to the famine, and one world per arm failed to finish (a recorded failure, not excluded). Next: check whether preparers differ at the start (age, store, site), then rerun the whole chain from scratch with these as the default-on settings for a bake candidate.

## Is the protection just age? (cut 0.5/0.9, six seeds, five finished; age bands at the famine exposure)

Selection was real: the people who prepared were older (mean age 2590 ticks against 1297) and held less store (0.52 against 1.21, the cost of preparing). Within the older band (2000+ ticks) the comparison is fair:

| band | prepared: exposures, hunger deaths | not prepared |
|---|---|---|
| 2000+ ticks old | 75, 0 | 228, 12 (5.3%) |
| under 2000 | 9, 0 | 781, 25 (3.2%) |

Among adults of the same age, 12 of 228 unprepared died of hunger and none of 75 prepared (about 4 expected if equal, p about 0.02). So the protection is not only age. The young almost never prepare (9 of 790 exposures): foresight in this model is a thing the old have, because a person needs years of watching to hold a model (the year is 240 ticks, a life about 3500). The 10 further deaths ("not?") are people never banded in a famine. Next: how to let the young inherit foresight earlier (teaching, imitation of a prepared neighbour) without scripting it; `imitate` already copies attention and hypotheses, and its rate is the lever to test.

## Hearing past years from elders (`MODEL.RECALL=12`, default off; cut 0.5/0.9, five worlds finished)

A person who has fewer than 12 years of her own record, when she looks at a well-fed neighbour, also takes that neighbour's last 12 years of readings and outcomes (never conclusions) and tests her hypotheses on them as on her own.

| band | prepared: exposures, hunger deaths | not prepared |
|---|---|---|
| 2000+ ticks | 70, 1 | 250, 7 |
| under 2000 | 18, 0 | 801, 16 |

The young who prepare doubled (9 to 18) but remain 2% of young exposures. So the missing years of evidence were not the main brake on the young: either most of the young are children who take no part in reading the year, or the adoption threshold (score above 2 with a penalty on gated links) is rarely met even with 12 years, or the neighbour they look at holds little worth copying. Honest status: small effect, left in as a default-off switch. Next: separate children from adults in the exposure count and log why a young person with a record does not adopt a link.

## Why the young could not prepare, and what recall of attention plus record does (cut 0.5/0.9, five worlds finished each)

Adoption of a model by years of record (four seeds, no recall, `MODEL.STATS.byLen`):

| years of her own record | held a link / fitted |
|---|---|
| 6 | 0 / 641 |
| 7 | 204 / 556 (37%) |
| 8 | 277 / 442 (63%) |
| 9 | 240 / 318 (75%) |
| 10 | 152 / 182 (84%) |

The brake is evidence: the threshold (|r| * sqrt(n - 2) above 2) cannot be met with six years, and a life holds only 7-12 years of usable record, so most people never hold a model while it would still serve them. The first recall (taking only the neighbour's readings on percepts both watch) rarely applied, because two people seldom watch the same four things. `MODEL.RECALL` now copies what the elder watches along with the last 12 years of readings and outcomes, never what to conclude, and she still tests her own hypotheses on it:

| | no recall | recall 12 |
|---|---|---|
| prepared person-famine-years, young / old | 9 / 75 | 184 / 165 |
| share of exposures prepared | 10% | 31% |
| mean final population | about 20 | about 21 |
| hunger deaths per exposure, prepared vs not (young) | 0/9 vs 25/781 | 3/184 (1.6%) vs 9/634 (1.4%) |
| hunger deaths per exposure, prepared vs not (old) | 0/75 vs 12/228 | 3/165 (1.8%) vs 4/156 (2.6%) |

Preparing tripled, but the protection is no longer visible: prepared and unprepared die at about the same low rate (hunger kills about 3% of famine exposures, against 4-5% before). Readings: with most people prepared, sharing (care, stocks) may protect the rest, or a shared record spreads one misreading to everyone (a monoculture: false alarms were not counted this time), or the earlier gap was partly selection. Not separated. What is established: shared evidence, not individual cleverness, is what lets foresight spread, and what limits it is the years of record a life holds. Next: count false alarms and hunger deaths by whether the person's model matches the web's real driver, and test a world where the elders' record is wrong.

## Are the models right? (held top link vs the web's real structure; cut 0.5/0.9, three finished worlds per arm)

Each person-year with a held model is classed by whether her strongest link points at a species that is food or upstream of food in the web (a real cause), against a chance level taken from 200 random webs (32% of the watchable species are upstream).

| arm | person-years upstream | unrelated | share upstream | hunger deaths | mean final population |
|---|---|---|---|---|---|
| no recall | 783 | 187 | 81% | 21 | 25.0 |
| recall 12 | 2943 | 507 | 85% | 21 | 22.7 |

Held models are real causes far above chance (81-85% against 32%): the people find the web's actual drivers from unlabelled readings and their own years, and shared records do not spread false models (85% with recall, no worse). Recall multiplied the person-years with a model by 3.5 with the same hunger deaths and similar population. The earlier worry of a monoculture of wrong models is not borne out. "Upstream" is a coarse test (it does not say the right lag or gate); gated links are still never held.

## Longer shared records make conditional links reachable (`RECALL=24`, cut 0.5/0.9, three finished worlds of four)

| seed | final pop | fits | held a link | person-years with a gated link | held top link upstream / unrelated |
|---|---|---|---|---|---|
| 101 | 10 | 876 | 756 | 2 | 649 / 122 |
| 102 | 24 | 1214 | 1121 | 25 | 1145 / 11 |
| 103 | 33 | 1835 | 1605 | 377 | 1568 / 68 |

Gated links ("A drives B only when C is high") were never held in any earlier run. With elders handing on up to 24 years of record, they are held in all three worlds (2, 25 and 377 person-years), the share of person-years holding any model is 86-91%, and the held top link is a real cause 85-99% of the time (chance 32%). So the conditional structure of the web is learnable once records accumulate across generations: individual lives are too short for it, culture (a handed-on record) is not. Open: whether holding a gated link changes outcomes (hunger deaths, preparation) was not measured here; world 103 holds the most gated links and has the largest population (33).

## Does culture-supported foresight change the world? Paired test (recall 24 vs nobody prepares, seeds 101-106, five paired worlds finished)

| seed | recall: pop, hunger deaths, exposures | blind: pop, hunger deaths, exposures |
|---|---|---|
| 101 | 10, 10, 180 | 16, 1, 157 |
| 102 | 24, 14, 315 | 13, 6, 266 |
| 103 | 33, 5, 441 | 40, 4, 488 |
| 105 | 10, 10, 197 | 6, 22, 115 |
| 106 | 17, 1, 30 | 20, 0, 26 |
| pooled | 3.4% hunger deaths per famine exposure, mean pop 18.8, hunger 3.9% of deaths | 3.1%, mean pop 19.0, 3.3% of deaths |

No population-level benefit: the two arms are the same on hunger rate, on population and on how much of mortality hunger accounts for. Per seed the sign changes (105 favours foresight, 101 and 102 favour the blind), so the earlier within-world gap between prepared and unprepared (0/75 vs 12/228) was real but did not add up to a better world: preparing costs store and effort, and hunger is only 3-4% of deaths in any arm. Honest status of the central goal (strategic problem solving matters): people now find the real structure of the web, hand it on, and the best prepared are protected, but in this environment it does not change how well a population does, because hunger is not what limits it (old age is), and a lean year does not reach births or children. The next lever is not stronger famine; it is a payoff foresight can reach: child survival and fertility tied to the store (the audit's "child health" item), so that a prepared family raises more children. To test with the same paired design.

## Tying births to the store: foresight now reaches the population (`FERTILE=1 FERTSURP=3`, recall 24 against nobody preparing, five paired worlds, seeds 101-106)

`FERTILE` (an existing switch) makes conception depend on how well fed the pair is; `FERTSURP=3` widens that term so a well-fed pair conceives up to about four times as often as an empty one. Everything else as the previous paired test.

| seed | recall: people ever born, final pop | blind: people ever born, final pop |
|---|---|---|
| 101 | 222, 21 | 244, 20 |
| 102 | 303, 30 | 230, 14 |
| 103 | 367, 32 | 340, 31 |
| 105 | 188, 13 | 165, 12 |
| 106 | 349, 37 | 297, 28 |
| mean | 285.8, 26.6 | 255.2, 21.0 |

With births tied to the store, the foresight world is ahead in final population in all five pairs (equal or higher; one by a wide margin) and in people ever born in four of five, +12% born and +27% living on average. Hunger deaths are the same (57 and 56), so the gain is through births, not fewer deaths. This is the first population-level benefit of foresight and it comes through the payoff the audit said was missing (children raised by those who are fed). Caveats: five pairs, one fertility setting chosen by me (a scaffold on how much food counts for conception), the margin in two pairs is one person, and the blind arm is a crude control (nobody prepares at all). Not yet tested: FERTSURP at 1 (the default) with the same pairs, and more seeds.

## Replication of the fertility-linked benefit (six new pairs, seeds 107-112, same settings)

| seed | recall: people ever born, final pop | blind: people ever born, final pop |
|---|---|---|
| 107 | 117, 4 | 126, 3 |
| 108 | 77, 2 | 68, 3 |
| 109 | 67, 2 | 77, 3 |
| 110 | 284, 31 | 201, 17 |
| 111 | 311, 23 | 361, 31 |
| 112 | 397, 33 | 336, 32 |

Means: 208.8 born against 194.8 (+7%), final population 15.8 against 14.8. The population is at least as high with foresight in 3 of 6 pairs; three seeds (107-109) are worlds that shrank to 2-4 people in both arms. Pooled over all eleven pairs: more people born with foresight in 7 of 11, final population at least as high in 8 of 11. So the first result (+27% population) was mostly luck of five seeds; the honest size of the effect is small and positive (roughly +5 to +10% born), not established at 11 pairs (a sign test on 7 of 11 gives p about 0.27). The reading: foresight pays a little through births, but this world is too thin (final populations 2-37) for any strategy to show reliably. The environment still lacks the room and the numbers for intelligence to matter, which is the standing finding from earlier: groups are tiny, nothing is shared at scale, there is no space between sites.

## Room to grow: capacity scale (`CAP.scale`, default 1; `CAPSCALE`) at 30,000 ticks

A place feeds about 2-6 people at the default (capacity = 2 + 4 * richness), so a world of a few places cannot exceed a few dozen: the tiny-groups finding was this formula. At `CAPSCALE=5` (paired, recall 24 vs nobody prepares, with fertility tied to the store, seeds 101-103):

| seed | recall: ever born, pop | blind: ever born, pop |
|---|---|---|
| 101 | 314, 29 | 329, 37 |
| 102 | 308, 30 | 338, 44 |
| 103 | 548, 58 | 570, 64 |

Populations reach 29-64, and hunger deaths are zero in every world (deaths all age or wounds): with room, the famine yield cut no longer bites, because people are far below capacity at 30,000 ticks, and foresight shows no benefit (the blind arm is slightly ahead in all three). Room and scarcity are one lever: a world needs its population to grow into its capacity before hunger returns, which takes longer runs, not a lower capacity. Testing `CAPSCALE=3` at 90,000 ticks next.

Result at `CAPSCALE=3`, 90,000 ticks: three of four bakes did not finish inside the 50-minute limit (the arms that hold models are slower), so no pair. The one that finished (blind, seed 101) reached 908 people ever born, a final population of 29 and no hunger deaths in 90,000 ticks (873 deaths of age, 5 wounds). So a longer run did not make hunger return at triple capacity; the population plateaus near 30 for a reason other than food (births, mating or site limits are the next suspects). Conclusion of this stretch: scarcity as the thing that limits population and so makes strategy matter has not been made to hold at a size where it can be measured; it needs a density-dependent limit that does not depend on a fixed capacity.

## Cross-check against Tony's checkpoint branch (`origin/work/tree-rung-checkpoints`; `scripts/tree-crossenv.ts`; scaffold as before, 24 from-scratch runs per row, seeds 53001-53024 unless noted)

His branch ran the scaffold in one hand-set environment and found a qualifying multicellular lineage (tot > 0.3, cmp > 0.4, mc > 0.4) in 1/24 at epoch 1600 and 2/24 at 4000. The same scaffold on this branch's engine, counting any live lineage with cmp > 0.4 and mc > 0.4 ("any") and with his abundance rule added ("tot"; the roster field is `pop`):

| environment | epochs | runs with a body, any | runs with a body, tot > 0.3 | eukaryotes |
|---|---|---|---|---|
| his (hand-set) | 2400 | 1/24 | 1/24 | 3.7 |
| his (hand-set) | 4000 | 2/24 (seeds 53007: 7 lineages, 53016: 3) | 2/24 | 6.0 |
| my candidate 0 | 2400 | 3/24 | 3/24 | 16.2 |
| my candidate 1 | 2400 | 7/24 | 7/24 | 10.6 |
| my candidate 1 | 4000 | 9/24 | 9/24 | 14.8 |
| my candidate 0, seeds 50001-50024 | 2400 | 0/24 | 0/24 | 9.0 |

Correction: an earlier version of this table had a tot column of all zeros. That was a bug (the script read a field that does not exist, so every comparison was false); it led me to say bodies "stay rare". They do not: the two counting rules agree in every row, and the lineages are abundant (candidate 1 at 4000 epochs: 9 seeds, top lineage abundances 18 to 507, up to 20 qualifying lineages in one seed).

What stands: (1) this engine reproduces his result in his environment exactly (seeds 53007 and 53016 with 7 and 3 lineages at 4000), so the engines agree. (2) The scaffold is environment-sensitive: 2/24 in his, 9/24 in candidate 1, 0-3/24 in candidate 0 depending on the seed block. (3) Persistence grows with time in the environments where bodies appear: candidate 1 goes from 7/24 at 2400 to 9/24 at 4000, his from 1/24 to 2/24, and no seed that had a body at 2400 lost it in his environment. The earlier "8/24" was a mix of two environments on one seed set; the honest statement is that bodies arise and persist in a minority of runs, at a rate set by the environment (about 8% to 38% in the three environments tried). Status stays a scaffold hypothesis, not a pass. Open: what environments such as candidate 1 share that his lacks (candidate 1 also has three times the eukaryotes).

## What in candidate 1 lets bodies arise? (`scripts/tree-envswap.ts`; Tony's environment with one parameter group moved to candidate 1's values; seeds 53001-53024, 2400 epochs; body = mc > 0.4, cmp > 0.4, pop > 0.3)

| group moved | runs with a body | body lineages | eukaryotes |
|---|---|---|---|
| none (his environment) | 1/24 | 3 | 3.7 |
| light, vent (energy) | 3/24 | 15 | 9.5 |
| supply, patch (space) | 1/24 | 5 | 5.2 |
| season amplitude, period, noise | 0/24 | 0 | 3.8 |
| disturbance 0.03 to 0.14 | 5/24 | 25 | 6.2 |
| mutation, endosymbiosis, transfer (mu, esym, hgt) | 5/24 | 35 | 9.1 |
| oxygen sink, dispersal | 4/24 | 10 | 4.8 |

No single group reproduces candidate 1 (7/24 at the same seeds); four groups each add two to four runs (energy, disturbance, mutation and endosymbiosis, gases) and the season group adds none. The effects look additive rather than one switch. Disturbance and mutation rate are the plausible levers for a mechanism reason: disturbance removes the incumbent and opens empty niches (the invasion probe showed bodies need an empty niche), and mutation supplies the innovations. Next: combine the three most effective groups (energy, disturbance, mutation) and check that moving all of them gives about 7/24.

| combined | runs with a body | body lineages | eukaryotes |
|---|---|---|---|
| all groups moved (check: should equal candidate 1) | 7/24 | 28 | 10.6 |
| energy + disturbance + mutation/endosymbiosis together (six parameters) | **9/24** | **67** | **15.9** |

The check passes (moving everything gives 7/24, as candidate 1 did). The three effective groups together do better than candidate 1 itself (9/24, 67 body lineages, 15.9 eukaryotes against 10.6): the other parameters (space, season, gases) are not needed and the season group even looks harmful alone. Condition for bodies in this model, in plain terms: plenty of energy, frequent disturbance that clears the incumbent, and a high supply of new variation and endosymbiosis. A world without them (Tony's hand-set environment) gives bodies about one run in twenty. This is a condition, not an outcome: it says what the environment must offer for the scaffold to work, which is the kind of finding the ladder is for. Not yet done: a from-scratch search around these six parameters (the original candidate search did not know about them), and the same swap on candidate 0, which behaves differently on different seed blocks.

## Search over the six parameters that matter for bodies (`scripts/tree-envsearch.ts`; other parameters Tony's hand-set values)

30 random settings of light, vent, disturbance, mu, esym, hgt (ranges 0.8-3, 0.5-2.5, 0.01-0.25, 0.03-0.15, 0.004-0.03, 0-0.02), 8 seeds each (54001-54008), 2400 epochs: 23 of 30 gave at least one body run, on average 1.3 of 8. The best settings cluster at high energy, disturbance and variation supply (light 1.8-2.4, vent 1.45-1.85, disturbance 0.12-0.17, mu 0.11-0.14, esym 0.02-0.027). The top three, validated on 24 fresh seeds (55001-55024) that the search never saw:

| setting | runs with a body | body lineages | eukaryotes |
|---|---|---|---|
| 1: light 2.37, vent 1.45, disturb 0.131, mu 0.143, esym 0.023, hgt 0.012 | 6/24 | 27 | 10.4 |
| 2: light 2.25, vent 1.67, disturb 0.118, mu 0.136, esym 0.0215, hgt 0.015 | 6/24 | 62 | 16.5 |
| 3: light 1.76, vent 1.85, disturb 0.165, mu 0.109, esym 0.0266, hgt 0.011 | 7/24 | 43 | 15.3 |

On unseen seeds the winners hold at 25-29% of runs, below what they scored in the search (setting 1: 5/8 there, 6/24 here, a selection effect). Eukaryote counts of 15-16 per run in settings 2 and 3. So the search finds the same region as the swap test but does not beat candidate 1 by much: bodies in about one run in four at 2400 epochs is what this scaffold gives in the best environments tried.

## How far up does a single unaided run get? (`scripts/tree-rungs.ts`; 24 fresh seeds 56001-56024, 4000 epochs, sex switch on; rungs counted among lineages with pop > 0.3)

| environment | eukaryote | mitochondria | body | sexual body (body with sx > 0.3) | highest rung reached: mito only / body / sexual body |
|---|---|---|---|---|---|
| Tony's hand-set | 20/24 | 18/24 | 1/24 | 0/24 | 17 / 1 / 0 |
| setting 3 (light 1.76, vent 1.85, disturb 0.165, mu 0.109, esym 0.0266) | 24/24 | 24/24 | 11/24 | 4/24 | 13 / 7 / 4 |
| setting 2 (light 2.25, vent 1.67, disturb 0.118, mu 0.136, esym 0.0215) | 24/24 | 24/24 | 14/24 | 12/24 | 10 / 2 / 12 |

Share of lineages carrying sex (sx > 0.3), the control for "is sex selected in bodies or just present":

| environment | all eukaryotes | non-body eukaryotes | body lineages |
|---|---|---|---|
| setting 3 | 22% | 22% | 15% |
| setting 2 | 45% | 36% | 57% |

Reading: in the good environments every run reaches a eukaryote with a mitochondrion; 46-58% reach a body at 4000 epochs (up from 25-29% at 2400, so bodies keep arriving and persisting); and in setting 2, half the runs reach a body that also carries sex. The sex result is the weak part: 22% to 45% of all eukaryotes carry it (more than the one in six seen before, in these richer environments) but it is not consistently enriched in bodies (setting 3: 15% in bodies against 22% outside; setting 2: 57% against 36%), so the "sexual body" count is mostly two common things co-occurring, not evidence that sex is selected with bodies. The top rung of this model is a body, with or without sex. Above it there is nothing in the tree model: no nervous system, no mind. That is where the connection to the human-scale layer would have to start.

## A rung beyond the body? (`scripts/tree-beyond.ts`; setting 2, 12,000 epochs, eight seeds 57001-57008; the second batch hit the time limit and is not reported)

Posited from the traits a lineage already has, with nothing added or favoured: a motile body (mot > 0.4), a predatory body (pred > 0.3), a large body (size > 3), a body high in the food chain (trophic level > 3).

| | runs of 8 |
|---|---|
| body | 6 |
| motile body | 0 |
| predatory body | 0 |
| body with size > 3 | 2 |
| body with trophic level > 3 | 6 |

Bodies persist (6 of 8 runs at 12,000 epochs) and can be large, but none is motile or predatory: they are sessile bodies sitting at a high trophic level (reaching it by size and heterotrophy, not by hunting). Nothing beyond the body emerges unaided over this horizon. That fits the model's economics: motility (0.02 upkeep) and predation (0.015 upkeep) pay a body nothing it does not already get from the big-body pool and the gape refuge, which we scaffolded to make bodies pay. The scaffold that makes bodies pay does not make animals pay. So the next rung needs its own condition (something only a mover or hunter can reach), which is what a nervous system would be for.

## A nervous system (sensing that steers movement; `TUNE.sense`, default off; `scripts/tree-sense.ts`; setting 2, 12 seeds per cell, 4000 epochs)

A heritable sensing capacity `sen` (starts at 0, any lineage) biases where movers go toward patches where the lineage has been growing best; upkeep `senseCost * sen * (1 + 0.3 size)`. Nothing says it pays. Share of lineages (pop > 0.3) with sen > 0.3, abundance-weighted mean sen in brackets; the control sets the gain to 0.0001 (sensing carried but useless), which separates selection from drift:

| upkeep | seeds | real gain (6) | control (no gain) |
|---|---|---|---|
| 0.02 | 58001-58012 | 51% (0.32) | 24% (0.185) |
| 0.02 | 58013-58024 | 32% (0.172) | 31% (0.174) |
| 0.05 | 58001-58012 | 13% (0.10) | 14% (0.063) |
| 0.10 | 58001-58012 | 0% (0.045) | |

Sensing persists at low upkeep and vanishes as upkeep rises, but with or without a benefit it is carried to the same extent: the second seed block is identical to its control (0.172 against 0.174), and the first block's difference (0.32 against 0.185) did not repeat. So at the default dispersal this is neutral drift, not selection. Why it cannot pay: the benefit acts only through dispersal (a lineage moves 0.08 * (0.2 + mot) of its population per epoch, under 2% when it is not motile), and no persistent lineage is motile (zero runs with a sensing lineage that also has mot > 0.3). Sensing steers a movement that is almost absent. Honest status: a nervous system has not emerged; the condition that would let it pay (movement that matters, and a spatial pattern worth steering by) is not in the world. Next: raise dispersal and see whether the gain starts to matter.

Dispersal raised to 0.4 (five times the default), same cost 0.02: block 58001-58012: real gain 48% of lineages sensing (abundance-weighted 0.315), control 26% (0.114); block 58013-58024: real gain 30% (0.202), control 43% (0.335). The first block favoured sensing, the second the control, so there is no consistent selection (pooled 0.26 against 0.22). Movement alone does not make sensing pay; what is missing is a spatial pattern that persists long enough to steer by (growth differences between neighbouring patches here come from random disturbance and shifting competition, which sensing last epoch's growth cannot anticipate). Next: raise the patchiness of resources (`patch`) so some patches are reliably better than others.

Patchiness raised to 0.95 (with dispersal 0.4, cost 0.02, seeds 58001-58012): real gain 40% of lineages sensing (abundance-weighted 0.167), control 31% (0.227): again no advantage for sensing that works. Four tests across dispersal and patchiness give four different signs, so sensing here is neutral. A plausible reason, not tested: the benefit is competed away (movers pile into the best patch, which lowers its growth: an ideal free distribution), and the lineages' niche trait already puts them where they do best, so a growth-following mover has little left to find. Status of the rung: a nervous system as posited (sensing that steers movement, with upkeep) does not emerge or spread under any condition tried; it is carried only as free-riding drift when cheap. Not tried: sensing that acts on predation (detecting prey or predators, where the payoff does not get competed away as a patch fills), which is how the first real nervous systems plausibly paid. That needs mobile predators in the model, and no persistent lineage is motile or predatory yet (see the beyond-body result), so the order of the ladder matters: the motile hunter must come first.

## Bodies came at the cost of predators (setting 2, seeds 59001-59004, 3000 epochs, roster of the 40 most abundant lineages)

The highest predation trait in any roster lineage was 0.10-0.14 and the highest motility 0.10-0.19: no predator (pred > 0.3) and no motile lineage (mot > 0.3) in any run, at any abundance. The environments that gave bodies (high light, vent, disturbance and mutation) give a flat ecosystem: producers and consumers, bodies among them, no hunters. The search that found them rewarded bodies only. So the ladder has a trade-off the earlier "deep patterns in the ecosystem" goal cares about: the body scaffold is not compatible with predators as set. The earlier v2 chain (where predation mattered for eukaryotes) had them. Next: repeat the six-parameter search with an objective that needs both a body and a persistent predator in the same run.

## Search for body plus predator (30 settings x 6 seeds, seeds 60001+, 3000 epochs)

Predators (pred > 0.3, pop > 0.03) appear in at most 1 of 6 runs in any setting, and only three settings (k=15, 16, 20 of the second draw) had a run with both a body and a predator, one run each. Predators and bodies are not strongly exclusive but their joint rate is about 1 in 6 at best, with no setting standing out; the estimate is noise-level at 6 seeds. Consequence for the nervous-system rung: a sensing test needs a hunter in the run, so it can only be run on those rare runs or after a predator-favouring scaffold is found (predation as a separate switch, not an environment search). Not tested yet: the 3 settings at more seeds.

## Decision: tree of life frozen at the body rung (2026-12-07)

Bodies emerge from the scaffold (diffLimit, diffFrom, bigNiche, facultative, gape) in a minority of runs set by environment, and the mitochondria rung is a real dependency. Above the body, sex, sensing and predation each ended in "needs a different substrate" (no within-lineage variation; sensing is drift; body-friendly environments give almost no hunters). Further rungs would be a separate research project that does not feed the game, so the tree stays as documented findings and the work returns to the human-scale layer. Open if revisited: a default-off predation switch (hunting pays without assigning hunters), and within-lineage variation for sex.
