# Cultural integration-episode lifecycles

## Scope and definitions

This is an archive-only reanalysis of 200 holdout seeds in each of eight
matched arms. It neither replays the simulator nor changes its mechanics.
The arms share seeds; their results are not independent replications.

An episode is one actor and one personally held, unused preservation
observation ID within a world and group. It begins at the first recorded
scheduled or commitment-time sample with a fishing framework and enough
clay. It continues through failed attempts and sampled dormancy, and ends
with a documented terminal disposition or censoring. This selected cohort
does not include observations that never entered an episode, so it cannot
establish a population-wide episode formation rate.

Distinct sampled actor-years are partitioned into active-only, dormant-only,
unknown-only and mixed-state years. A mixed year has conflicting sampled
states and is counted once. These counts do not measure uninterrupted
eligibility. Follow-up is terminal or last-supported year minus first
eligible year, including dormant time; it is not active research time.
Counts of sampled years include their endpoints, while elapsed years do not.
The acquisition-to-entry delay describes this selected cohort only; it is
not the true time to an opportunity if earlier eligibility was unobserved.

Actor death ends an actor-specific episode but does not establish that the
observation disappeared from other people or records. Individual observation
deletion in a living actor is not directly observable in this model. An
absent framework, failed attempt, lack of an attempt, or a preempted
opportunity is an overlapping episode attribute, not a terminal cause.

## Dispositions and attributes

Every arm contains 200 worlds. Columns are counts of episodes except for
worlds, actors, and groups. No episode was censored at the horizon or for
unresolved evidence, ended through another acquisition or child mastery, or
had a recorded framework-source change or reactivation after dormancy.
Individual observation loss is not observable, rather than a verified zero.

| Arm | Episodes | Worlds | Actors | Groups | Integrated | Actor death | Attempted | Never attempted | Failed attempt | Framework unavailable | Clay unavailable |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Practitioner 20% | 2 | 2 | 2 | 2 | 0 | 2 | 1 | 1 | 1 | 1 | 0 |
| Tradition 20% | 4 | 3 | 3 | 3 | 0 | 4 | 1 | 3 | 1 | 1 | 0 |
| Baseline 20% | 4 | 3 | 3 | 3 | 0 | 4 | 0 | 4 | 0 | 1 | 0 |
| Durability 20% | 13 | 7 | 9 | 7 | 3 | 10 | 4 | 9 | 2 | 3 | 0 |
| Reading 20% | 5 | 4 | 4 | 4 | 0 | 5 | 0 | 5 | 0 | 1 | 0 |
| Durability + reading 20% | 24 | 11 | 16 | 11 | 3 | 21 | 5 | 19 | 3 | 3 | 3 |
| Baseline 50% | 4 | 3 | 3 | 3 | 0 | 4 | 0 | 4 | 0 | 1 | 0 |
| Durability 50% | 13 | 7 | 9 | 7 | 3 | 10 | 4 | 9 | 2 | 3 | 0 |

Integrated and actor-death columns are mutually exclusive terminal outcomes;
the other columns overlap. The remaining worlds in each arm had no observed
integration episode. The 20% and 50% labels are reconstruction-cost
settings, not proportions of worlds.

## Sampled states and follow-up

Each cell is the median and range across that arm's episodes. Active and
dormant are distinct sampled-year counts; follow-up is elapsed calendar
years. All unknown-only and mixed-state counts were zero in this archive,
although the derivation handles them. The last column is the censoring-aware
Kaplan-Meier 50% crossing for time to **any** terminal disposition, not a
success probability; death and integration are competing outcomes. It need
not equal the arithmetic median, even when none are censored.

| Arm | Active-only sampled years | Dormant-only sampled years | Elapsed follow-up | Any-terminal crossing |
| --- | ---: | ---: | ---: | ---: |
| Practitioner 20% | 6.5 (4-9) | 11 (0-22) | 16.5 (8-25) | 8 |
| Tradition 20% | 5 (4-9) | 0 (0-22) | 6 (4-25) | 4 |
| Baseline 20% | 4.5 (2-5) | 0 (0-22) | 4 (1-25) | 4 |
| Durability 20% | 5 (2-22) | 0 (0-22) | 6 (1-26) | 6 |
| Reading 20% | 4 (2-5) | 0 (0-22) | 4 (1-25) | 4 |
| Durability + reading 20% | 8 (2-33) | 0 (0-22) | 11 (1-32) | 11 |
| Baseline 50% | 4.5 (2-5) | 0 (0-22) | 4 (1-25) | 4 |
| Durability 50% | 5 (2-22) | 0 (0-22) | 6 (1-26) | 6 |

## Durability 50% traces

The 13 episodes occurred in seven worlds, involving nine actors. Eleven
observations were directly acquired and two were acquired from records.
Acquisition preceded the first eligible sample by a median of 13 years
(range 1-29), only among these 13 already-formed episodes.

Nine episodes had no exact-ID integration attempt and ended at actor death.
Four had an attempt; three eventually integrated and one ended at death.
Two of the four included a failed attempt, including an episode that later
succeeded. Among the four attempted episodes, the median delay from entry to
first attempt was 7.5 years (range 3-21).

Three episodes had sampled framework-unavailable states and no later observed
reactivation; they involved two actors in two worlds and all ended at actor
death. Their dormant-only sampled counts were 7, 7 and 22 years. These
observations do not establish that framework absence caused death or that
the framework was absent continuously between samples.

Two transferred observations reached their own integration episodes:

- Seed 17043, group 0, actor 30 acquired `0:preserve:66:27` from a record in
  year 98 (`event:107`), entered in year 99 and had active samples through
  year 103. The actor died (`event:116`) without an exact-ID attempt.
- Seed 17130, group 0, actor 48 acquired `0:preserve:116:45` from a record
  in year 141 (`event:196`), entered in year 170 and had active samples
  through year 174. The actor died without an exact-ID attempt.

Neither trace shows framework loss during its integration episode, nor
establishes that the record or other copies were lost. In seed 17095,
actor 33's directly acquired `0:preserve:73:33` entered in year 101, failed
an attempt in year 104 (`event:110`) and succeeded in year 107
(`event:117`); the failed attempt did not terminate that episode.

These are small, dependent, selected cohorts. They describe the observed
pathways and their timing; they do not establish why attempts were not
selected or whether extending an episode would cause integration.

## Reproducibility

The versioned session output contains all per-episode samples, phases,
blockers, acquisition and terminal event IDs, and per-arm distributions.
The archive hash is
`ea986ddaf268034af797a7e2d0b088a47b1120b1cedef13720e1693befc41e60`;
the verified predecessor opportunity summary hash is
`887166cd9fc1006fcd34ae81ac79d9aaf6dda837feca315f710e3a4426f153a9`.
The lifecycle runner recomputes from frozen inputs in `verify` mode; the
independent verifier checks the original archived events and sampled
diagnostic records, partitions, exact-ID attempts, censoring and summaries.
