# Cultural integration decision audit

## Scope and main finding

This is a diagnostic replay of the existing 200 holdout seeds in eight matched
arms, not an independent experiment. The simulator's thresholds, behavior,
random draws and action order were unchanged. All 1,600 complete replay
results matched the original archive exactly. Instrumentation recorded every
living person's annual turn, secondary commitments at their occurrence, and
integration outcomes. The compressed records are in the session workspace
under `cascade-integration-audit-v2`; they are not part of this repository.

The bridge is rarely available in the first place. In the durability 50% arm,
only **1,551 of 555,897 scheduled decisions** had a fishing framework. Of
those 1,551, **115** had an individually held unused preservation observation;
**88** also had clay and were eligible. Five selected integration, of which
three succeeded. These are decision counts, not independent people or worlds.
The framework-plus-observation condition occurred in only a small fraction
of framework-bearing turns; this does not establish which intervention would
change that frequency.

## Ordered preservation funnel

Each arm has 200 matched worlds. Scheduled decisions exclude prior
commitments. Each column narrows the previous column: framework, individually
held unused observation, clay, not already mastered, then chosen integration.
No child technique was mastered in this cohort, so the clay and eligibility
counts coincide. Group counts are distinct groups within runs, not people.

| Arm | Scheduled decisions | Framework (worlds/groups) | + owned unused observation | + clay / eligible (worlds/groups) | Selected integration | Success / failure |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Practitioner 20% | 556,345 | 331 (11/11) | 22 | 13 (2/2) | 1 | 0/1 |
| Tradition 20% | 555,804 | 397 (14/14) | 18 | 18 (3/3) | 1 | 0/1 |
| Baseline 20% | 555,980 | 598 (15/15) | 20 | 11 (3/3) | 0 | 0/0 |
| Durability 20% | 555,897 | 1,551 (24/24) | 115 | 88 (7/7) | 5 | 3/2 |
| Reading 20% | 555,947 | 606 (16/16) | 22 | 13 (4/4) | 0 | 0/0 |
| Durability + reading 20% | 555,723 | 2,044 (29/30) | 233 | 188 (11/11) | 6 | 3/3 |
| Baseline 50% | 555,980 | 598 (15/15) | 20 | 11 (3/3) | 0 | 0/0 |
| Durability 50% | 555,897 | 1,551 (24/24) | 115 | 88 (7/7) | 5 | 3/2 |

Across all arms there were **zero scheduled eligible storage or luxury
decisions and zero attempts** for those stages. The parent of storage is
preservation; the parent of luxury is storage. Candidate competition between
children therefore did not occur in these replays.

## Availability and overlapping blockers

These are marginal counts across all living person-year turn snapshots,
including preempted turns; columns overlap. "Record framework" is the
framework actually selected by the simulator, not merely the existence of a
completed record. A living practitioner is preferred when both exist.

| Arm | Person-years | Living fishing practitioner | Completed fishing record | Selected practitioner / record framework | Own unused preservation observation | Group unused | Record unused | Clay >= 0.1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Practitioner 20% | 558,538 | 332 | 0 | 332/0 | 20,983 | 87,603 | 0 | 236,473 |
| Tradition 20% | 559,279 | 399 | 0 | 399/0 | 21,603 | 87,169 | 0 | 236,041 |
| Baseline 20% | 559,429 | 579 | 30 | 579/23 | 23,365 | 91,072 | 9,998 | 230,544 |
| Durability 20% | 559,298 | 1,407 | 193 | 1,407/153 | 25,962 | 100,774 | 26,097 | 229,192 |
| Reading 20% | 559,409 | 587 | 30 | 587/23 | 24,122 | 92,233 | 10,109 | 230,478 |
| Durability + reading 20% | 559,143 | 1,890 | 389 | 1,890/167 | 27,273 | 101,672 | 26,187 | 228,898 |
| Baseline 50% | 559,429 | 579 | 30 | 579/23 | 23,365 | 91,072 | 9,998 | 230,544 |
| Durability 50% | 559,298 | 1,407 | 193 | 1,407/153 | 25,962 | 100,774 | 26,097 | 229,192 |

Group unused observations are the union of living members' and record
observations minus the union of integrated evidence; they do not imply that
the current actor personally holds one. Record unused is relative to that
record's integrated evidence. Neither is the integration predicate. A
completed parent record can supply a framework without a practitioner, but
none of the eligible scheduled preservation decisions used a record
framework in this cohort.

For durability 50%, the 14,266 selected integration actions included 14,261
with no eligible child. At those 14,261 decisions, preservation blockers
were:

| Simultaneous preservation blockers | Decisions |
| --- | ---: |
| No framework, no owned unused observation, no clay | 8,537 |
| No framework and no owned unused observation | 5,026 |
| No framework only | 532 |
| No framework and no clay | 126 |
| No owned unused observation and no clay | 22 |
| No owned unused observation only | 17 |
| No clay only | 1 |

Thus 14,221/14,261 of these selections lacked a preservation framework,
usually alongside other blockers. This is not a prediction that providing a
framework alone would make those actions succeed. The complete per-arm,
per-stage blocker combinations are in `summary.json` and `detail.json`.

## Action budget and outcomes

Among the 88 eligible scheduled preservation decisions in durability 50%,
32 were forced fishing, 39 exploratory choices and 17 exploitative choices.
Five selected integration; 83 selected another action, including 59 fishing
actions (32 forced and 27 otherwise). There were 3,401 total prior
commitments in this arm, but none involved a preservation-eligible actor at
commitment. In the combined arm, 79/188 eligible scheduled decisions were
forced fishing and 6/188 selected integration. Three additional eligible
people were committed before their scheduled turn: one to trade and two to
teaching. Commitment-time and skipped-turn snapshots are recorded separately.

These actions show what happened, not intent to integrate, counterfactual
time shortages, or the causal effect of removing a competing activity. The
five durability 50% attempts match the earlier pathway audit: three
successful and two failed random rolls. The same seed across arms is a matched
history, not an independent replication.

## Examples

- Seed 17000, practitioner 20%, year 3, group 1, actor 10 selected
  integration without a candidate: no preservation framework, no personally
  held unused observation and insufficient clay. No integration event was
  emitted.
- Seed 17006, combined arm, year 125, group 0, actor 48 had an eligible
  preservation candidate, but fishing was forced. The framework came from
  practitioner 39's fishing skill `event:131`.
- The same seed and actor were eligible at a year-127 trade commitment
  initiated by actor 41. This snapshot precedes the later skipped turn.
- Seed 17043, durability 20%, year 88, actor 27 attempted preservation using
  observation `0:preserve:66:27` and framework `event:94`; stochastic failure
  is recorded in `event:97`.
- Seed 17095, durability 20%, year 107, actor 33 successfully integrated
  `0:preserve:73:33` using fishing framework `event:107`; the integration is
  `event:117`.

## Integrity and limitations

The replay checked the original archive SHA-256, frozen source and
preregistration hashes, scenarios, arm settings, complete 200-by-eight
coverage, the existing compact summaries, and full structural equality of
each instrumented result. The independent verifier reread and hashed every
compressed chunk, reconciled person-years, preemptions, action totals,
candidate sets and event provenance against the original results, and matched
the prior pathway audit's action and integration counts. The detailed
funnel was separately calculated from those hashed chunks.

The prior audit's 198/200 worlds with preservation observations is a
world-level count at any time, not evidence that an eligible individual held
one when a framework was available. These results locate observed mismatches
in the existing histories; they do not determine causality, prove recovery is
unimportant, or show whether a changed policy would improve discovery.

The generated manifest, detailed funnel and verification files have SHA-256:

- `summary.json`: `a39d1f3e090beb910509bdd49b603cceefd598928cdabf3f3c906de9bc6464c2`
- `detail.json`: `895fd04aedd58ad89755326669de9350b541c9195207cd27b4228246950d36ea`
- `verification.json`: `e96cb41d892cdb1087949226e370af05a20dc68a7a214bcc9d0438c11b6a66ac`
