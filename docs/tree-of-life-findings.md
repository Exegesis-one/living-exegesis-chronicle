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
