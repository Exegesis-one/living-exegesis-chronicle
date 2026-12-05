# Cultural dependency pathway audit

## Question and scope

Where does the existing fishing -> preservation -> storage -> luxury pathway
stall? This is a descriptive reanalysis of the 200 holdout seeds in each of
eight matched arms. No simulations, parameter sweeps, or model changes were
performed. Worlds are not independent across arms; all world counts below
have a denominator of 200 per arm.

The audit streams the original archive and reconciles each run with the
previously verified compact summary. It checks the raw archive and frozen
source hashes, settings, complete 200-by-eight coverage, accounting and
event/snapshot provenance. Group-year snapshots and events answer different
questions; neither makes a causal intervention.

## The first bottleneck visible in the archive

Raw preservation observations arose in **198/200 worlds in every arm**, but
fishing was discovered in only 11-29/200 worlds. After fishing discovery, a
successful preservation integration in the same group was observed in at most
2/200 worlds. The highest year-end preservation evidence stock was **2/15
observations (13.3%)**, whether measured in the largest accessible single
holding or the union of living carriers and records. No world exceeded 50%,
and none completed preservation, storage, or luxury.

| Arm | Fishing discovered | Raw preservation observation | Parent + unused observation at a year-end | Fishing, then preservation integration in same group | Integration attempts / successes | Max preservation progress |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Practitioner 20% | 11 | 198 | 3 | 0 | 1 / 0 | 0/15 |
| Tradition 20% | 14 | 198 | 3 | 0 | 1 / 0 | 0/15 |
| Baseline 20% | 15 | 198 | 4 | 0 | 0 / 0 | 0/15 |
| Durability 20% | 24 | 198 | 9 | 2 | 5 / 3 | 2/15 |
| Reading 20% | 16 | 198 | 5 | 0 | 0 / 0 | 0/15 |
| Durability + reading 20% | 29 | 198 | 13 | 2 | 6 / 3 | 2/15 |
| Baseline 50% | 15 | 198 | 4 | 0 | 0 / 0 | 0/15 |
| Durability 50% | 24 | 198 | 9 | 2 | 5 / 3 | 2/15 |

The first three columns are **marginal world counts**, not a nested funnel:
raw observations may precede fishing and can occur in a different group.
The fourth is explicitly an ordered, same-group count. In the durability
50% arm, that ordered pathway continues: 24/200 worlds discovered fishing,
2/200 integrated preservation after that discovery, 0/200 exceeded 50%
single-holder progress, and 0/200 completed preservation.

The parent-and-observation column counts worlds with at least one group and
year-end where unused preservation observations were accessible at group level
and either a fishing practitioner or an accessible completed fishing record
existed. It is not a count of individually eligible actions: the observation
may be held only in a record, a potential actor may lack clay, and availability
may change within the year. For example, durability 50% had 97 such
group-year snapshots in 9 worlds; its five logged attempts cannot be divided
by 97 to estimate an action probability.

The model selected 14,266 integration actions in durability 50%, yet logged
only five actual attempts. Selection consumes an action even if its execution
has no eligible candidate. The archived action totals do not identify which
failed selections lacked a parent, an individually held observation, clay,
or some combination. The data therefore show a low observed opportunity and
execution rate, not which underlying constraint is causally responsible.

## Where progress went

In durability 50%, the two worlds with year-end preservation progress were:

- **Seed 17095, group 0:** fishing first completed in year 100
  (`event:107`); one observation integrated in year 107 (`event:117`).
  Peak was 1/15, and group-wide physical preservation progress was zero at
  year 240.
- **Seed 17106, group 0:** fishing first completed in year 185
  (`event:212`); preservation integrations occurred in years 207 and 213
  (`event:229`, `event:233`). Peak was 2/15, and group-wide physical
  preservation progress was zero at year 240.

The same two seeds and peaks appear in durability 20% and combined 20%;
they are matched histories, not six independent examples. End-of-horizon
absence does not by itself identify whether death, record loss, or another
path caused the disappearance. No storage or luxury integrated progress
appeared in any year-end snapshot in any arm.

The progress measures are year-end peaks, not the greatest possible
within-year value. The physical union can include fragmented holdings or an
inaccessible record; it is not proof of usable skill. The single-holder
measure includes an accessible record when living group members exist and is
not proof a person has mastered the technique. Snapshot values cap at 100%;
the audit reports counts below the cap and a lower bound at the cap.

## Recovery and subsequent use

The previous assisted-return definition counts the first living return after
an observed year-end gap if completion used transferred partial evidence or
a completed blueprint. It does **not** by itself prove that the original
discovery's evidence survived the gap. All observed assisted returns here
were partial-evidence fishing returns; no completed-blueprint first return
occurred. Durability 50% had one assisted return and 31 unresolved gap
episodes; baseline 50% had none and 20 unresolved episodes.

The combined 20% arm had three assisted fishing returns:

- **Seed 17003:** discovery in year 150, gap in year 155, return in year 208
  (`event:254`). Three inherited IDs from the original discovery were
  accessible at every year-end from the gap through the year before return.
- **Seed 17062:** discovery and year-end gap in year 140, return in year 158
  (`event:195`). Four inherited original IDs were accessible at every
  year-end across that interval. A separate year-167 recovery event was not
  another qualifying first post-gap return.
- **Seed 17015:** gap in year 119, return in year 212 (`event:254`).
  Its three inherited IDs originated after the gap and do not overlap the
  original discovery. The same return appears in both durability arms.

These are continuity of identifiable observations at snapshots, not proof of
uninterrupted access within each year or that the original record alone
persisted. The archive has no individually timestamped fishing-extraction
events, so subsequent practical use of these recovered fishing skills is
**unknown**. No successful child integration, transferred child evidence, or
child completion in the archive has a traced lineage from a qualifying
recovered skill. That absence is not evidence that the recovered skills were
never used for fishing.

## Interpretation and limitations

The observed pathway stalls well before the preservation threshold: scarce
fishing completion and rare overlap between parent availability and unused
observations precede very few actual integration attempts. Whether the
dominant constraint is time, action selection, access, materials, mortality,
or some interaction cannot be determined from the missing per-action
eligibility reasons. Higher thresholds may matter later, but these data do
not isolate their effect. Results are exploratory and conditional
comparisons, including the ordered pathway, are not treatment-effect
estimates. Longer horizons or different model rules would require separate
experiments rather than extrapolation from this audit.

The audit's per-world JSONL and aggregate JSON are retained in the session
workspace as `cascade-pathway-audit-v2.jsonl` and
`cascade-pathway-audit-v2.summary.json`. The raw archive SHA-256 is
`ea986ddaf268034af797a7e2d0b088a47b1120b1cedef13720e1693befc41e60`;
the per-world output SHA-256 is
`9bd741120f5b4acfad652b89edf4b17b0277b5f6d2e1baa1b5983cf346cd8253`.
The summary records audit source hashes and the preregistration hash. A
separate check recomputed hashes, coverage and key aggregates from output
rows. To reproduce using new output paths from the lab worktree:

[Command example omitted from this records-only copy.]

Focused audit tests and lint passed. Project-wide and targeted TypeScript
checks still encounter unrelated existing diagnostics outside the audit;
neither reported an audit-file diagnostic.
