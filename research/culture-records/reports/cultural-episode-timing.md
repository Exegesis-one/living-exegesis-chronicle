# Integration timing and observation continuity

## Scope and interpretation

This archive-only audit reexamines the 200 holdout seeds in each of eight
matched arms. There is no simulator replay or intervention. An integration
episode is one actor and one unused preservation-observation ID within a
world and group, beginning at the first *observed* eligible sample. The
episode may have become possible earlier; elapsed years are not continuous
eligibility or research time. Multiple episodes can share an actor or an
observation, and matched arms share seeds. Do not pool them as independent
replications.

The durability-50% terminal partition is **three exact-ID integrations and
ten actor deaths**, not nine deaths and an additional outcome. Nine of the
ten death-ended episodes had no exact-ID attempt; the other had a failed
attempt. No episode in any arm was horizon-censored or unresolved-censored.

The outcome-specific distributions below describe only episodes with the
indicated recorded outcome. They cannot establish that death prevented an
integration that would otherwise have happened, or that extending an
episode would cause success. Death and integration are competing terminal
outcomes.

## Observed episode timing

Cells show `count; median (minimum-maximum)` in calendar years from first
observed eligibility; a dash means there were no observations. Episode
follow-up includes dormant time. For a failed attempt followed by success,
the first-attempt and success columns refer to different events.

| Arm | Episodes / worlds | Episode follow-up | First attempt | Integration success | Terminal actor death | Horizon / unresolved censoring |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Practitioner 20% | 2 / 2 | 2; 16.5 (8-25) | 1; 1 (1-1) | - | 2; 16.5 (8-25) | 0 / 0 |
| Tradition 20% | 4 / 3 | 4; 6 (4-25) | 1; 1 (1-1) | - | 4; 6 (4-25) | 0 / 0 |
| Baseline 20% | 4 / 3 | 4; 4 (1-25) | - | - | 4; 4 (1-25) | 0 / 0 |
| Durability 20% | 13 / 7 | 13; 6 (1-26) | 4; 7.5 (3-21) | 3; 12 (6-21) | 10; 4 (1-26) | 0 / 0 |
| Reading 20% | 5 / 4 | 5; 4 (1-25) | - | - | 5; 4 (1-25) | 0 / 0 |
| Durability + reading 20% | 24 / 11 | 24; 11 (1-32) | 5; 3 (1-21) | 3; 12 (6-21) | 21; 11 (1-32) | 0 / 0 |
| Baseline 50% | 4 / 3 | 4; 4 (1-25) | - | - | 4; 4 (1-25) | 0 / 0 |
| Durability 50% | 13 / 7 | 13; 6 (1-26) | 4; 7.5 (3-21) | 3; 12 (6-21) | 10; 4 (1-26) | 0 / 0 |

The horizon-censored fraction is zero over the episode count shown for
each arm; unresolved censoring is a separate category. All eight arms
include 200 worlds, including those without an episode. The 20% and 50%
labels are reconstruction-cost settings.

For durability 50%, the first-attempt delays were 3, 3, 12 and 21 years.
Successful episode durations were 6, 12 and 21 years; death-ended durations
were 1, 4, 4, 4, 4, 4, 11, 11, 25 and 26 years. These are small, selected
and dependent groups, not a comparison of how long success requires versus
how long an unsuccessful episode could have needed.

The archive also records death after an episode has already succeeded.
All 13 durability-50% episode actors eventually had a recorded death, with
entry-to-death median 11 years (range 1-34), counting episodes rather than
unique actors. This includes the actors of all three successful episodes;
two of those episodes share one actor. The successful episodes ended at
integration, not at the later death. Across all arms, every episode actor
had a recorded death by the run's end; therefore no actor-death follow-up
was censored. This does not imply that the episode remained active after
success.

## Copies at death and later ID-bearing events

These are episode-weighted counts. Other holders and records can overlap.
The source-specific record was reconstructed from ordered archive and
record-loss events; another living holder was reconstructed from observation
creation or successful study and subsequent death events. The analysis
checks the complete event count and IDs, final actor status, transfer
sources and source-record membership. Personal observation deletion is not
modeled. A record copy or another holder is evidence of information, **not**
proof of an unused observation, a framework, an available opportunity, or
continuous institutional survival.

| Arm | Death-ended episodes | Distinct world-observation IDs | Other living holder at death | Record containing ID at death | Later successful transfer | Later separately observed episode |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Practitioner 20% | 2 | 2 | 0 | 0 | 0 | 0 |
| Tradition 20% | 4 | 4 | 0 | 0 | 0 | 0 |
| Baseline 20% | 4 | 4 | 0 | 0 | 0 | 0 |
| Durability 20% | 10 | 9 | 1 | 3 | 3 | 1 |
| Reading 20% | 5 | 5 | 0 | 0 | 0 | 0 |
| Durability + reading 20% | 21 | 17 | 4 | 8 | 5 | 2 |
| Baseline 50% | 4 | 4 | 0 | 0 | 0 | 0 |
| Durability 50% | 10 | 9 | 1 | 3 | 3 | 1 |

In durability 50%, the three death episodes with a later successful transfer
include two deaths associated with the same observation ID. No later
exact-ID integration attempt or success was recorded after any of the ten
death-ended episodes. A later episode requires an entry in a later year;
same-year entries would be reported separately as order-uncertain.
Zero observed later attempts is not evidence that copies were inaccessible
or that integration was impossible.

### Two bounded traces

- **Seed 17043, group 0, `0:preserve:66:27`.** Actor 27's episode ended at
  death in year 96 (`event:103`); record `0:preserve:83:27` still contained
  the ID, based on archive `event:90` and record-loss ordering. Actor 30
  read that record in year 98 (`event:107`) and entered a separate
  integration episode in year 99. Actor 36 acquired the ID in year 102
  (`event:114`). Actor 30 died in year 103 (`event:116`), when actor 36 and
  the record still held copies. Actor 39 later read the same record in year
  115 (`event:133`). Neither actor 27 nor actor 30 integrated that ID in
  their episodes. Actor 30's later episode demonstrates a sampled
  opportunity for a different actor, not uninterrupted eligibility.
- **Seed 17190, group 0, `0:preserve:177:63`.** Actor 63 died in year 210
  (`event:218`) while record `0:preserve:188:63` contained the ID, archived
  by `event:189`. Actor 69 read that record in year 213 (`event:221`) and
  archived the ID in a different record in year 227 (`event:234`); actor 78
  read the latter in year 230 (`event:238`). No later integration episode or
  attempt for this ID was observed. The trace establishes those transfers
  and archives, not a continuous integration opportunity.

## Reproducibility and limits

The versioned session output contains each episode's timing, death event or
censoring, death-boundary copies, later ID-bearing events and later episode
references, plus all distributions and their underlying values. It retains
the lifecycle summary and holdout archive hashes. A full recomputation and
an independent per-episode event-order verifier check all 1,600 runs.
Missing or contradictory required provenance is an error, not an assumed
absence. Same-year episode entry relative to a death is labeled uncertain
unless the sampled evidence establishes an ordering.

The lifecycle summary SHA-256 is
`f4e7b50449aaddc7d9326c857c7fdc0ec16d2743eae6ac99a891509fb9f43ed6`.
Its recomputation and independent-verification files hash respectively to
`0afcf05d206d61bd1d7803b65bedc3881a3fc222f501ef7977788165300bb363`
and `2a1292a07c615d91da4560f4b43e192472d4f3ec5b068aabc18fd94590e57342`;
both identify that same summary. The new timing summary SHA-256 is
`3047d54d714e55467996cccd3deead86b510c8492239dc9b1a30c6876494db37`.
