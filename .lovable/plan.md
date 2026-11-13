# Finding the range of playable worlds: batch test, fix, repeat

## Goal
Find the range of worlds where the conditions for a meaningful world actually hold, and keep it measured. The conditions:
- people end up holding rival explanations;
- the ground differs enough to ground those explanations;
- evidence exists for the player to bring to a council.

We get there by running many worlds, recording what breaks, fixing one cause at a time, and running the same batch again. Each fix has to raise the pass rate without breaking worlds that already passed.

## The conditions, as measurable checks
Each condition gets a number, a pass line and a reason. The pass lines are engine posits and will be tuned during the loop.

| # | Condition | Measure | Pass line (start) |
|---|---|---|---|
| C1 | Reaches entry | ticks and time to readiness | under 7,040 ticks; under 60 s of browser work |
| C2 | Distinct ground | spread of hardness, porosity, saturation and flow across settlement sites | at least 2 sites differ on at least one property by 0.25 or more |
| C3 | Uneven resources that differ by world | Gini of site resources, and its spread across the batch | 0.45–0.75 inside a world, with worlds varying by at least 0.15 |
| C4 | Real early-chemistry events | number of distinct recorded chemistry stages | at least 4 kinds, and not a fixed count |
| C5 | Rival schools | `theoriesOf` count | at least 1 school with 2 camps of 2 or more holders |
| C6 | Camps tied to ground | camp holders' sites differ on a C2 property | at least 1 school |
| C7 | Unforced anomalies | failed recorded attempts that contradict a camp's cause, without player action | at least 3 per world |
| C8 | Council reachable | each of the four outcomes can be triggered from real citations | concession and checked in every passing world; synthesis in at least 1 |

A world is playable when C1, C2, C5, C6 and C7 hold. C3, C4 and C8 measure how rich it is.

## Batch harness (one tool, reused every round)
- `src/lib/caf/world-survey.ts` (pure): `surveyConditions(seed, tier)` returns a `WorldSurveyReport`: the `ConditionCheck` per condition (passed, value, threshold, fault code), a playable flag, a richness score and the metrics. It uses fixed `FaultCode`s (for example `C5_SINGLETON_CAMPS`) so the trial log counts repeated faults exactly.
- Per-seed checks stay stateless. Batch-level checks, such as how far C3 varies across worlds (`C3_BATCH_SPREAD_FLAT`), are computed only in the batch aggregator.
- Two tiers, because growing a people costs about 65 s per world:
  - fast tier: 40 seeds, no people grown (C2–C4);
  - slow tier: 6 fixed seeds grown to readiness (C1, C5–C8). These are 777, 11 and 23, plus 3 picked deterministically from the fast batch: the lowest, middle and highest C2 ground spread, so both extremes are covered.
- Run with `scripts/survey.ts` through vitest. Each round writes `/mnt/documents/world-survey/round-N.md`: the pass table, a per-condition histogram, and a diff from the previous round.
- `trial-log.ts` gets one entry per round, with faults worded consistently so the two-world rule counts them.

## The loop (each round)
1. Run both tiers and record the baseline.
2. Pick the condition that fails in the most worlds, ignoring any blocked behind an earlier condition.
3. Diagnose with a targeted probe until the data names the cause. No fix goes in on a guess.
4. Make the smallest fix and state its reason in a code comment.
5. Re-run both tiers. Keep the fix only if its condition's pass rate rises and no other condition loses a world. Otherwise revert it and record the attempt as a fault.
6. Add a regression test that pins the new pass on one seed.

The loop stops when about 80% of the slow tier is playable and no remaining fault repeats in two or more worlds. It also stops early for a decision only you can make, such as the IAS range.

## First rounds, in likely order (each diagnosis unconfirmed until probed)
- **R1, C5 rival schools (fails 3/3).** Each person's explanation key includes a teller ID or a site's living-thing ID. Probe whether this splits camps into groups of one, leaving no camp with two holders. Fix candidates: group camps by cause kind for school membership while keeping the exact cause for speech; or let received explanations spread before a person forms their own.
- **R2, C7 unforced anomalies (fails 3/3).** Residents already record about 3,000 failed exchanges per world. Probe which of those contradict a camp's cause. If too few do, residents attempt and fail real work on their own ground.
- **R3, C2 ground properties (missing in 40/40).** Derive hardness, porosity and saturation from the planet's chemistry plus the geology rock type, which is currently missing from the settled ground. This is the first, measured piece of the crystal ground module.
- **R4, C3 and C4 (flat in 40/40).** Make resource unevenness depend on the world. Find out why chemistry always records 192 steps, and record only real stage changes instead.
- **R5, C1 entry time.** Profile growth once camps form, and cut work per step without changing results. First pin a hash of seed 777's full event history. Avoid shortcuts that make iteration order unstable. Speed-ups must keep the hash identical.
- **R6, C8 councils.** Only once R1–R3 pass: build `council-mediation.ts` on the survey's real citations.

## Guardrails
- Never change the IAS to make a world pass. Only the telos may steer choices the physics leaves open.
- No invented history, evidence or anomalies. Every measure reads saved or derived real state.
- Old saves keep loading, and new fields are optional.
- Fully offline, deterministic and AI-free.
- Before any fix lands, the existing ink, native-civilization, world-canvas, geology and caf-trial tests must pass.

## Technical notes
- Probes stay under `/tmp` and never in `src/test`. Only regression tests and the survey module are kept.
- I'll add the survey method and pass lines to `src/lib/caf/AGENTS.md`.
- I'll add this loop to `roadmap.md` as open tasks once build mode starts.
