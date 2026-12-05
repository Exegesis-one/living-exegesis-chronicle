# Dependency-cascade experiment

## Development and design

This isolated lab tests whether more durable records improve evidence-assisted
return after a year-end practitioner gap when practical reconstruction is more
costly, and whether recovered knowledge can contribute to later discoveries.
It does not introduce intelligence mechanics or guarantee a cascade.

The authored chain is fishing -> preservation -> trade storage -> luxury,
with respective thresholds of 5, 15, 30 and 45 distinct observations. Fishing
and preservation retain their existing resource recipes. Storage uses the
former pottery recipe (0.3 clay and 0.3 fuel per vessel); luxury uses the
former specialty recipe (0.4 preserved fish and one vessel). Salt and fire
remain auxiliary roots. A record is a framework, not a practitioner or a
producer. Each child-progress action needs a living parent practitioner or
an accessible completed parent record.

General observations are produced by an `observe` action costing 0.1 clay,
with 0.6 success probability, independently of parent availability. A separate
`integrate` action costs another 0.1 clay, succeeds with probability 0.6, and
requires an unused held observation and an available parent framework. Copies
retain their identities; child-specific evidence cannot be newly credited
without a parent. Existing credited evidence is not erased when a parent
disappears. Full completion still requires the threshold, while a copied
completed blueprint permits costly, uncertain practical reconstruction.

Development initially put general child research in competition with root
experiments; this produced no fishing discoveries in 60 probed worlds.
Before preregistration, `observe` was made a separate action. A separate
100-world probe then produced fishing discoveries in 20 worlds. These probes
are development evidence, not holdout estimates. In off-cohort seed 19195,
preservation integration succeeded in year 127 using a living fishing
practitioner; this confirms a mechanism, not a population-level result.

The final eight-seed development cohort (16000-16007, all eight arms) was
replayed and verified. Depending on the arm, one or two worlds discovered a
technique; no assisted first returns or child integrations were observed and
the maximum dependency depth was one. The development cohort is too small to
characterize rates; no filtering or holdout-based tuning follows.

The first local preregistration was frozen before the project type-check
completed. That check identified three new type errors in blueprint-option
and test-fixture declarations. Before any holdout run, those declarations
were corrected without changing simulation behavior; development was rerun
and replayed, and a second preregistration was frozen against the corrected
source hashes. The first preregistration is retained for audit.

## Design and interpretation

All 200 holdout seeds (17000-17199) receive all eight arms for 240 years,
including extinct worlds. Shared keyed exogenous inputs are matched, while
behavior and mortality can diverge. The six previous memory conditions run at
20% reconstruction effort; institutional baseline and durability also run at
50%. Successful-training thresholds are 1/3/6/9 and 3/8/15/23 respectively,
with failed attempts consuming inputs and actions.

The primary comparison is durability minus baseline at 50%, in the proportion
of all worlds with at least one evidence-assisted first living return after an
observed year-end gap. An independent return is a competing outcome. Assisted
returns include completion with transferred partial evidence as well as
completed-blueprint reconstruction. The 20% contrast and its interaction with
50%, dependency depth and recovery-linked child discoveries are exploratory.
Because the graph and action rules changed, 20% results are not a direct
replication of the earlier recovery study.

A recovery-linked child discovery requires a contributing integration whose
parent skill is a qualifying recovered skill or explicitly descends through a
copied completed blueprint and practical reconstruction. A contemporaneous
recovery or pre-existing record alone is insufficient. This establishes
traced model provenance, not a counterfactual causal effect. Annual snapshots
miss within-year practitioner gaps, and all-world prevalence is not a
conditional recovery probability. Seeds are reproducible model samples, not
random samples of real societies.

## Holdout results

The full cohort and its 1,600 exact replays completed. Every run passed source
and raw hashes, scenario and matched-input checks, resource and action
accounting, event/snapshot reconciliation, provenance checks and recomputed
analysis. The preregistration SHA-256 is
`9a9efb0cb4785a4d41fa2a44b965dffc84b3d6a6b9728f59cbcb6492a2ecc46c`;
the raw JSONL SHA-256 is
`ea986ddaf268034af797a7e2d0b088a47b1120b1cedef13720e1693befc41e60`.

The primary durability(50%) minus baseline(50%) contrast was **+0.5
percentage points** (1/200 vs 0/200 worlds; paired bootstrap 95% interval
0 to +1.5 points). There was one positive and no negative discordance. This
is a very sparse result, not strong evidence of a practically important
advantage. The 20% contrast was also +0.5 points (95% interval 0 to +1.5);
the interaction was 0 (bootstrap interval 0 to 0). The degenerate interaction
interval reflects identical observed paired outcomes, not proof of no cost
effect. There were no completed-blueprint first returns in any arm; the
observed returns used transferred partial evidence, a pathway not governed by
the reconstruction-cost factor.

| Arm | Fishing discovery worlds | Gap worlds | Assisted return worlds | Successful child integrations |
| --- | ---: | ---: | ---: | ---: |
| Practitioner 20% | 11/200 | 13/200 | 0/200 | 0 |
| Tradition 20% | 14/200 | 18/200 | 0/200 | 0 |
| Institutional baseline 20% | 15/200 | 20/200 | 0/200 | 0 |
| Durability 20% | 24/200 | 31/200 | 1/200 | 3 |
| Reading 20% | 16/200 | 22/200 | 0/200 | 0 |
| Durability and reading 20% | 29/200 | 36/200 | 3/200 | 3 |
| Institutional baseline 50% | 15/200 | 20/200 | 0/200 | 0 |
| Durability 50% | 24/200 | 31/200 | 1/200 | 3 |

These are matched arms, not independent samples to pool. Gaps and returns can
also involve auxiliary techniques, not just fishing. In the 50% baseline
there were 20 gap episodes, all unresolved by the horizon; in 50%
durability there were 32 episodes, one partial-evidence return and 31
unresolved. No independent first returns were observed. The Wilson 95%
interval for 0/200 is 0% to 1.88%, and for 1/200 is 0.09% to 2.78%.

No preservation, storage or luxury discovery occurred in any arm; maximum
completed chain depth was one. Thus there were no dependent or
recovery-linked child discoveries. The observed 0/200 in each arm does not
establish that those discoveries are impossible. In the durability 50% arm,
3,242 general observations were created; only five integration attempts
occurred, three successful. The action budget recorded 14,266 selected
integration actions, but most had no eligible candidate or required material:
selection itself consumes the action. That distinction identifies a
potential opportunity bottleneck for later investigation, not a proven cause
or a post-hoc change to this experiment.

### Traced examples and limitations

In seed 17015, group 0 first discovered fishing in year 94, had a year-end
practitioner gap in year 119, and had an evidence-assisted return in year 212.
The trainee read three partial observations from a record and added two
independent observations. Crucially, the three inherited observations arose
in years 170, 171 and 175, **after** the gap and are not among the original
year-94 discovery's observations. The preregistered broad assisted-return
definition counts this case, but it does not demonstrate survival of the
original discovery across the gap.

In seed 17095, a fishing practitioner integrated one preservation observation
in year 107. In seed 17106, another integrated two in years 207 and 213. These
are progress events, not completed preservation or a recovery-linked cascade.

For descriptive context, the median time to first year-end fishing
practitioner loss among discovered group-technique episodes was 8 years
(15 episodes) in baseline 50% and 12 years (24 episodes) in durability 50%.
These condition on discovery and should not be read as a treatment effect;
the full risk tables and censoring are in the summary. Median person-years
per entrant were 32.14 in both 50% arms. No world was wholly extinct at the
final snapshot. Record loss counts and material/action ledgers are in the
summary; they are not estimates of a record's survival distribution.

The raw archive and compact summary are retained in the session workspace as
`cascade-holdout.jsonl` and `cascade-holdout.summary.json`, not committed to
the repository. Reproduction from the lab worktree uses:

[Command example omitted from this records-only copy.]

The project-wide TypeScript check remains unsuccessful due to existing errors
outside the cascade files; it reported no cascade-file diagnostics. The
focused cultural suites passed 18 tests, and cascade lint and formatting
checks passed.
