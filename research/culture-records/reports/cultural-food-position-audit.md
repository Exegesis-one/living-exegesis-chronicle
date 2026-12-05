# Food position at cultural opportunities

## Question and limits

This exploratory audit describes food at existing study and preservation
integration opportunities across the same 200 holdout seeds and eight
matched arms. It does not change or replay the simulator, test an
intervention, or establish that food caused an action or discovery.

The recorded quantity is the actor's personal food immediately before the
decision. Below **0.55**, the model forces fishing; exactly 0.55 is unforced.
The food margin is personal food minus 0.55, not a measure of household
wealth, lasting surplus, or a group's available stock. The archive does
**not** record group food availability or group shortfall at a particular
decision. Whole-run group shortfall is retrospective context only.

Study and integration opportunities are distinct, overlapping populations.
The previous audit's 141 and 59 fishing decisions in durability 50% were
**total** fishing choices, not forced choices: 82 and 32 respectively were
forced. Thus 141 of 223 study opportunities and 56 of 88 integration
opportunities were unforced.

## Food at decisions: durability 50%

All figures are decision-weighted, with the number of contributing worlds
shown. Food quartiles use linear interpolation. Margin medians equal the food
median minus 0.55. A decision can appear in both populations.

| Population and stage                              | Decisions | Worlds | Food median |      Food IQR | Margin median |
| ------------------------------------------------- | --------: | -----: | ----------: | ------------: | ------------: |
| Study: all candidates                             |       223 |      6 |        1.25 |        0–1.80 |          0.70 |
| Study: forced fishing                             |        82 |      6 |           0 |           0–0 |         -0.55 |
| Study: unforced                                   |       141 |      6 |        1.25 |     1.25–1.80 |          0.70 |
| Study: selected study                             |         6 |      2 |        1.80 |     1.80–1.80 |          1.25 |
| Study: unforced, did not select study             |       135 |      6 |        1.25 |     1.25–1.80 |          0.70 |
| Study: usable transfer                            |         3 |      2 |        1.80 |    1.80–2.125 |          1.25 |
| Integration: all eligible                         |        88 |      7 |        1.25 |        0–2.45 |          0.70 |
| Integration: forced fishing                       |        32 |      6 |           0 |           0–0 |         -0.55 |
| Integration: unforced                             |        56 |      7 |        2.45 | 1.6625–2.5875 |          1.90 |
| Integration: selected integration                 |         5 |      3 |        3.00 |     2.45–3.00 |          2.45 |
| Integration: unforced, did not select integration |        51 |      7 |        2.45 |    1.525–2.45 |          1.90 |
| Integration: successful                           |         3 |      2 |        3.00 |    2.725–3.00 |          2.45 |

The six selected studies all chose qualifying preservation sources: three
transferred usable observations and three failed. The five selected
integrations all attempted preservation: three succeeded and two failed.
Among unforced opportunities, fishing was still chosen 59 times for study
and 27 times for integration. These small, repeated samples show different
observed food distributions; they do not establish that more food caused
selection. Comparing only unforced decisions avoids a trivial difference
introduced by the model's hard forced-fishing rule, but does not remove
selection effects or other confounding.

There were two separate study opportunities at commitment time, both in the
`teach` role; neither is included in the scheduled-decision counts. No
integration opportunity was recorded at commitment time in this arm.

## Other matched arms

The following are separate descriptive funnels, **not** a linked sequence.
Each arm includes 200 worlds. Cells show count and decision-time food median;
`–` means the stage was empty. Selected study includes any study choice,
while the final study column is a successful usable preservation transfer.
Selected integration is followed by successful preservation integration.

| Arm                      | Study eligible |   Unforced | Study selected | Usable transfer | Integration eligible |   Unforced | Integration selected |  Success |
| ------------------------ | -------------: | ---------: | -------------: | --------------: | -------------------: | ---------: | -------------------: | -------: |
| Practitioner 20%         |          0 / – |      0 / – |          0 / – |           0 / – |            13 / 1.25 |   9 / 1.25 |             1 / 1.25 |    0 / – |
| Tradition 20%            |          3 / 0 |   1 / 2.45 |          0 / – |           0 / – |            18 / 1.25 |  11 / 1.80 |             1 / 1.25 |    0 / – |
| Baseline 20%             |     12 / 0.331 |   6 / 1.25 |          0 / – |           0 / – |            11 / 1.25 |   7 / 1.80 |                0 / – |    0 / – |
| Durability 20%           |     223 / 1.25 | 141 / 1.25 |       6 / 1.80 |        3 / 1.80 |            88 / 1.25 |  56 / 2.45 |             5 / 3.00 | 3 / 3.00 |
| Reading 20%              |     12 / 0.331 |   6 / 1.25 |          0 / – |           0 / – |            13 / 1.25 |   8 / 1.80 |                0 / – |    0 / – |
| Durability + reading 20% |     316 / 1.25 | 194 / 1.25 |     12 / 1.525 |        8 / 1.80 |           188 / 1.25 | 109 / 2.45 |            6 / 2.725 | 3 / 3.00 |
| Baseline 50%             |     12 / 0.331 |   6 / 1.25 |          0 / – |           0 / – |            11 / 1.25 |   7 / 1.80 |                0 / – |    0 / – |
| Durability 50%           |     223 / 1.25 | 141 / 1.25 |       6 / 1.80 |        3 / 1.80 |            88 / 1.25 |  56 / 2.45 |             5 / 3.00 | 3 / 3.00 |

For the combined arm, study selections came from five worlds, and the six
integration selections from four. Matched arms share seeds and must not be
pooled as independent observations. Per-stage world, actor and group counts,
food distributions, action modes and commitment-time samples are retained in
the versioned summary.

## World examples

These are deterministic examples selected by seed, not representative
samples. Their group shortfalls cover the **whole run** and say nothing
about shortfall at the cited decisions.

- Durability 50%, seed 17043, group 0: 90 study opportunities in six actors
  and 17 integration opportunities in two actors. Of the latter, seven were
  forced fishing; one integration was selected and failed. Whole-run food
  shortfall was 11.378 over 1,173 person-years, or 0.0097 per person-year.
- Durability 50%, seed 17130, group 0: five integration opportunities in one
  actor, two forced fishing and three unforced; no integration was selected.
  The median food across all five was 2.45. Whole-run food shortfall was
  14.917 over 1,199 person-years, or 0.0124 per person-year. This does not
  demonstrate food was sufficient throughout the world or why the actor
  chose other actions.

Worlds without opportunities retain zero counts and an undefined food
distribution. Whole-run shortfall per person-year is undefined when there
are no person-years.

## Observation-ID lineages

The lineage inventory covers **all** successful preservation-observation
transfers in the archived study events, including transfers when no fishing
framework was available. Counts are observation-ID acquisitions, not
study decisions and not the smaller qualifying study-opportunity funnel.
An observed later eligible snapshot requires the same actor and group to
hold that same unused observation with a framework and enough clay. Only an
integration event naming that ID is counted as a linked attempt.

In durability 50%, 295 transferred IDs were recorded; two had a later
observed eligible snapshot, and neither was subsequently integrated by that
recipient. In the combined arm, 366 transferred IDs included five with an
observed later eligible snapshot; two were later attempted, both failed.
Absence of a sampled link is not proof that the observation could never have
been used.

Two fully linked combined-arm examples:

- Seed 17043, observation `0:preserve:26:1`: actor 1 created it in year 26
  (`event:20`); a record archived it in year 37 (`event:30`); actor 27 read
  it in year 54 (`event:60`); the actor held it unused at an eligible turn
  in year 85; and the actor attempted to integrate that exact observation in
  year 88 (`event:96`), unsuccessfully.
- Seed 17130, observation `0:preserve:116:45`: actor 45 created it in year
  116 (`event:152`); a record archived it in year 118 (`event:156`); actor
  48 read it in year 141 (`event:196`), held it unused at an eligible turn
  in year 142, and attempted integration in year 143 (`event:197`),
  unsuccessfully.

Event order establishes same-year archive/transfer ordering where available;
the first eligible turn must occur after the acquisition year. The analysis
does not infer continuous access between samples.

## Verification

The audit checks the original archive, prior manifests and verification
metadata, each compressed chunk's identity and hash, and all 1,600
seed/arm identities. It reconciles the previous opportunity analyses and
observation histories, then independently rereads results and checks food
partitions, per-arm quantiles, group context and observation-ID lineages.
Per-world results, decision food and margins, group retrospective context,
lineages, input hashes and verification records are retained under the
session-workspace output directory.
