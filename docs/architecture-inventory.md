# Architecture inventory: built, unwired, unbuilt

Frozen here means a project contract, not scientific proof. Experimental dynamics stay marked in `docs/README.md`.

## Layers 0-7 (as inventoried from the repo)

| Layer | Built | Unwired / unbuilt |
| --- | --- | --- |
| 0 Planetary affordance | `planetary-affordance.ts` (6-field PAV), `individuation.ts` (two proof cases) | not wired to `materials-science.ts`, `founderGenome` or `capacitiesOf` (would change every seed) |
| 1 Evo-devo | developmental modules, routing, telemetry (6-tier DAG) | two-temperature depth model exists only as audit posits; graph does not feed `living-natural-history.ts`, `trophic-fork.ts` or fauna |
| 2 Ecological strategy, sapience | `ecological-strategy.ts`; `SapienceVector` in `civilization-affordance.ts` | domesticability, mount, tool, textile and hazard metrics not derived; species carry no vector |
| 3 Civilizational basins | six centroid basins; frozen S* = 0.04, contact relief, signatures; `searchSuccessor()` | prosthetic search is a linear ranker; atrophy half-lives and surplus obligations not applied to live lineages |
| 4 Phase states, pressure | `phase-states.ts`, `phase-pressure.ts`, `phase-geography.ts` | decay and route-severance engine only in scratch scripts; geography is telemetry, not map control |
| 5 Historical activation | `phase-activation-audit.ts` | trade ignition savings (+0.01) is an injected parameter; `beginAmnesiac` bypasses the activation engine |
| 6 Replicators, trades | `composed-trades.ts`, lineage branching | universal catalogue trades remain; dialect-coloured titles, ruin salvage, name drift, mirror laws unbuilt |
| 7 Survey, causal genesis | world-survey harness, consultation routing | rounds 2-7; ink-bloom cradle; genesis cinema |

## Agent layer (between layers 5 and 6; wired into live native worlds)

Not in the original inventory. Details and statuses are in `docs/README.md`.

| Piece | Module | Status |
| --- | --- | --- |
| Hunger-driven movement, standing-weighted shares | `native-power.ts` | live, provisional |
| **Takings (visitor takes from host)** | `native-power.ts` | **disabled** (`TAKINGS_ENABLED = false`): they regressed the playable-world survey |
| Craft by copying with error (Henrich 2004), scars, per-site climate | `native-power.ts`, `native-kinship.ts` | live, provisional |
| Attachment, ressentiment, will | `native-psyche.ts` | attachment live; will and ressentiment dormant while takings are off |
| Warning, villain, rejoinder, defence tales | `native-narrative.ts` | live; villains grounded in takings or visit surges |
| Life events, braid knots, contact digest, exact posit regeneration | `native-power.ts`, `braid-prototype.ts` | event recording live; braid and digest are projections, not saved |
| Site to sapience-vector adapter | `native-sapience.ts` | reads agent state into the contract's vector; no feedback to agents; PhasePressure not wired |

## Corrections to earlier readings

- `native-sapience.ts` reads living agents' state (craft, memory, contact success, cohesion, holdings) into the five-part vector. It does not translate affordance signatures into profiles.
- Round 2 of the survey (host-visitor disputes to break same-site camp clustering) overlaps the takings mechanism. Takings were tried and measured: with them on, survey results got worse (below). A new dispute rule should be measured against that result before it is built.

## Survey result that changed the code

Slow-tier survey, 10 seeds (777, 11, 23, 1000, 1097, 1194, 1291, 1388, 1485, 1582), readiness cap 7040 ticks:

| Build | Playable | Rival school (C5) | Grounded school (C6) | Hit tick cap |
| --- | --- | --- | --- | --- |
| Before the agent layer | 2 | 6 | 3 | 4 |
| Agent layer with takings | 0 | 1 | 0 | 9 |
| Agent layer, takings off, founders carry 24 copy generations | 3 | 5 | 3 | 5 |
| Same, founders carry 60 | 3 | 3 | 3 | 7 |
| Same, founders carry the sapient lineage's generation depth (110-160) | 2 | 3 | 2 | 7 |
| Same, theory patience 7000 -> 14000 | 6 | 10 | 6 | n/a (worlds open at 6272-11072 ticks) |
| After Lovable's village growth + inner episodes, witnesses, warnings (now) | 5 | 10 | 5 | n/a (worlds open at 1600-3648 ticks) |

Ten seeds is small, and individual seeds flip with tiny perturbations, so read this as a signal about takings, not a precise rate. Every change to the agent layer should be re-run against this survey before merging.

### Founder genetic spread

Founders used to carry a fixed 24 copy generations of private error, so a high-fidelity lineage gave near-identical founders (mean locus sd 0.02-0.04). They now carry the sapient lineage's own generation depth (`founderGenerations`, an engine posit): the NPC-depth audit's varying dimensions rose on the weakest seed from 9 to 15 of 20. The cost: more founder variation slows readiness (seeds at the cap 5 -> 7 of 10; C5 5 -> 3). Which seeds are playable changes completely with K ({11,23,1485} / {11,1291,1388} / {1291,1388}), so the playable count is within seed noise but the cap and C5 trend is probably real. Chosen for emergence over survey score; revisit if the survey becomes a release gate.

### Waiting longer

Growing the 10 survey worlds past the old gate: rival schools stood in 3/10 at +0 ticks, 9/10 at +3500, 10/10 at +7000; living populations stayed 20-30 and no world collapsed. At +14000 school counts reach 8-94, probably near-duplicate splits, so the wait is capped. `THEORY_PATIENCE` is now 14000 and the survey's C1 limit 14080. Measured chunk size was 500 ticks; batch-size dependence (pre-existing) shifts exact numbers.

### Inner life, witnesses, warnings, lens (`native-inner.ts`)

All draws are hashes of seed, tick and person, so no earlier random choice moves. Measured on seeds 23, 7, 11 at 12,000 ticks (`bun scripts/audit-npc-depth.ts 23,7,11 12000`):

| Measure | Before | After |
| --- | --- | --- |
| Solitary episodes per person (recall, anticipate, brood) | 0 | 60-77, 2.8 of 3 kinds each |
| Contacts seen by a third person (recorded on the contact) | 0 | about a quarter to a half |
| Kinds of language-game use per person (coordinate, repair, repeat, told, warned) | 3-4 | about 5 |
| Lens facets that vary across people (of 8) | n/a | 7-8 |

Recall is reconstructive: rehearsal protects a story, an unrehearsed one can lose its reason or have two units transposed, and a reasonless story is what invents a folk cause. Witnessed beliefs regenerate exactly from the contact digest (tested). Still open: will-to-power and resentment (no takings), second-order beliefs (what X thinks Y thinks), anticipation that changes choices, rehearsal that changes telling. The coefficients (INNER_*, DRIFT, WITNESS_*, WARN_*, lens normalisations) are engine posits.
