# Seed 23: telemetry-first consultation experiment

## Execution
Telemetry was built and the unchanged Brownian engine run for 5,000 ticks before replacing selection. The post-change explicit Brownian run reproduced that entire metrics report exactly. Both modes ran in fresh processes with identical initial people, sites and receipts (fingerprints checked). This is the actual `growNativeCivilization` engine, not a reimplemented toy simulation.

## Results
| Measure | Brownian | Index |
|---|---:|---:|
| Executed contacts | 4,944 | 5,000 |
| Whole-run routing Gini | 0.280 | 0.251 |
| Recorded copy-edge density | 0.198 | 0.126 |
| Recorded copy edges with contact | 83 | 48 |
| Traffic/yield divergence proxy | 0.113 | 0.129 |
| Post-death anchor retention proxy | 0.693 | 0.587 |
| Births | 13 | 12 |
| Deaths | 7 | 3 |
| Living at finish | 14 | 17 |

The strongest pair remained proto-agent:3 ↔ proto-agent:6; Brownian directed counts were 233/231, index counts 209/221. Routing changes history and demography, but this seed does **not** establish stronger prestige concentration, apprenticeship chains, or institutional crystallization. The whole-run Gini includes unequal lifetimes; the reports also contain separate 500-tick windows. Fewer deaths are observed, not evidence of a general survival advantage.

## Model and boundaries
- Tony's 0.5 trust + 0.3 competence + 0.2 kinship weights. A separate 15% uniform exploration mixture is an explicit uncalibrated assumption. With no evidence, choice is fully uniform.
- Trust uses the chooser's successful direct coordinated contacts / direct non-play contacts. Competence uses productive demonstrations by the candidate directly witnessed by the chooser. It is not global productivity, genotype or secondhand omniscience. Kinship uses actual parents, siblings and active chosen bonds.
- Actor → listener is an executed contact, not an explicit advice request. Actors frequently teach listeners; incoming traffic is therefore not proven authority. No institution, lens, ideology, cargo-cult or English-arrival rule was added.
- Betweenness is directed, unweighted Brandes centrality, normalized; repeated contacts count as traffic but not shorter paths.
- Copy edges are existing recorded `copied` relationships, retrospectively intersected with contacts in each window. The old engine does not timestamp copying, so these are not dated apprenticeship appointments or proof of transfer at that contact.
- Post-mortem reports follow the same surviving callers over 500 ticks each side of actual deaths. Exclusive anchor precedence: child, copied model, recorded contact site, other. Site persistence may simply reflect co-presence constraints. Aggregate retention is a candidate institution proxy, not an institutionalization verdict. Partial death windows are excluded; artifacts and workshops are not selectable listener nodes.
- New worlds select index routing. Old saves missing a mode remain Brownian, with all historical receipts unchanged. Explicit Brownian remains available to the comparison runner.
- Each index-selected receipt saves pre-contact feature values and exploration status; sites are stamped at contact time rather than inferred from later homes. The index itself is rebuilt from receipts, not saved as duplicate history.

## Live check
Fresh Seed 23 entered the inhabited world, advanced 100 ticks (12,288 → 12,388), exported telemetry and reloaded with exactly the same resulting tick/contact totals. Desktop and mobile inspection passed with no page errors. Growth is a deliberate 100-tick action: the previous inhabited view had no autonomous growth, so this avoids silently adding unrequested continuous-time behavior. Reading views do not advance the world.

## Reproduction
`bun scripts/compare-consultation.ts brownian`

`bun scripts/compare-consultation.ts index`

Raw reports: `.lovable/consultation-brownian.json` and `.lovable/consultation-index.json`. These are private project diagnostics; use the Consultation export for a user-facing run file.

Root architecture rule could not be saved: existing protected AGENTS.md content already exceeds its size budget. No protected rules were shortened.