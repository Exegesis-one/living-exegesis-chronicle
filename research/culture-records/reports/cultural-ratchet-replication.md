# Cultural memory: preregistered replication and dependency depth

## Design

The preregistration was frozen before the holdouts in
`cultural-ratchet-replication-preregistration.json`. Its SHA-256 is
`859fe5470b858daaec20ed9337c2f9b126a649045b367e1b373dede602f65d93`.
This was a local preregistration, not an externally timestamped or registered
study. The manifest contains the source hashes, seed lists, conditions,
endpoints, interval method and exclusions. Development-only validation and
the pre-lock verifier improvement are recorded in
`cultural-ratchet-replication-development.md`.

The unchanged replication used 100 new seeds, each with practitioner-only,
tradition and institution arms. A separate set of 100 seeds compared the
original graph with a deeper graph, each under the same three arms. The deeper
graph adds fire as a prerequisite for discovering or reconstructing improved
salt extraction, making the longest chain fire → salt → preservation →
specialty. It does **not** make active fire knowledge an ongoing requirement
to use an already learned salt extraction skill. The number of techniques,
their 5/15/30 successful-observation thresholds and all other mechanics were
held fixed. The resulting additional prerequisite also increases cumulative
effort, so this is not a general estimate of dependency depth alone.

All runs last 240 years, with exogenous adult arrivals and the previous model's
resources, disruption, trade and treatment-specific costs. The three
institutional conditions are assigned experimental treatments; the study does
not demonstrate institutions forming endogenously. The unit of analysis is a
matched seed/world, not a person, a technique or a time point.

## Primary results

| Preregistered paired mean effect | Worlds | Estimate | 95% interval |
| --- | ---: | ---: | ---: |
| Replication: institution minus tradition, final reconstructable points | 100 | +8.2 | +5.2 to +11.4 |
| Depth: change in that institutional effect, deeper minus original | 100 | +0.6 | −1.0 to +2.2 |

Intervals are deterministic 10,000-resample paired world bootstrap percentile
intervals; they describe uncertainty under this simulator and seed-sampling
setup, not historical societies. There is no multiplicity correction for the
two primary analyses. The replication paired **median was 0**, with 33
positive, 62 zero and 5 negative world differences. The earlier 12-world pilot
reported a +20 median; that is a different statistic in a smaller sample, not
the replication's primary mean. A tier-1 observation represents 20 points on
the authored scale, so +8.2 points is less than one such progress increment;
it is not a count of techniques or information bits.

The depth interaction was positive in 9 worlds, zero in 86 and negative in 5.
These results do not establish that the additional dependency increases the
institutional advantage. The original-graph institution-minus-tradition
mean in the depth cohort was +13.8 points, versus +14.4 on the deeper graph.
The estimated interaction, rather than comparison of those two confidence
intervals, is the appropriate paired contrast.

## Discovery, loss and recovery

In the unchanged replication, at least one discovery occurred in 53/100
practitioner-only, 55/100 tradition and 63/100 institutional worlds. No arm in
either study produced a tier-2 or tier-3 discovery or a specialty. For each
0/100 arm, the Wilson 95% upper bound is about 3.7%; zero observations are
not proof that the probability is zero. No world was extinct at the final
snapshot; individual deaths and knowledge losses were nevertheless common.

The deeper gate almost eliminated salt experiments in the depth cohort:
5, 7 and 11 attempts across 100 worlds in the practitioner, tradition and
institution arms, respectively, versus 1,888, 1,867 and 1,883 with the
original graph. This is a severe access bottleneck, not evidence that deeper
dependencies generated cumulative civilization. First-tier discoveries can
still shift because agents select among available actions; nothing forces a
positive outcome.

The unchanged replication's year-end loss-episode analysis identified
evidence-assisted post-loss returns in 0 practitioner-only, 1 tradition and
4 institution worlds. It recorded 64, 69 and 92 eligible loss episodes,
respectively, with many still right-censored at the end of the run. These
are annual-snapshot classifications: evidence-assisted completion need not
always use the original discoverer's observations, and same-year transitions
can be missed. Do not equate every event named `recovery` in the simulator
with recovery after loss of all practitioners.

One institutional world provides a linked **completed-record reconstruction**
example. In seed 11033, person 45 completed improved fishing in year 145 and
deposited a completed record in year 147. Person 60 read all five observations
from it in years 150 and 154. The last practitioner died in year 151; the
record deteriorated in year 159, but person 60 retained the evidence and
blueprint. In year 187, a successful practical training action restored
usable fishing knowledge after a 36-year observed practitioner gap. This is
one modeled case, not an estimate of the causal benefit of records; it also
does not establish later downstream innovation.

## Interpretation and reproducibility

Institutions modestly increased final reconstructable stock on average in the
unchanged model, while the paired median was zero. This is consistent with a
memory effect in this particular simulation; the stock difference alone does
not isolate prevented loss from changed discovery, transmission or behavior.
Neither longer-term cumulative development nor a general evolutionary
threshold has been demonstrated. World-level prevalence, physical and
reconstructable stocks, trajectories, loss ledgers, survival, action costs,
and confidence intervals are available in the summary; raw facts are in the
JSONL report. All 900 runs had fewer than the 400-event retention limit.

To reproduce with new output paths, run
`bun scripts/culture-ratchet-replication.ts holdout NEW_PREFIX docs/cultural-ratchet-replication-preregistration.json`,
then
`bun scripts/verify-culture-ratchet-replication.ts NEW_PREFIX docs/cultural-ratchet-replication-preregistration.json`.
Output paths are exclusively created. The preregistration's recorded hashes
must match the source files.

All 900 holdout runs were independently replayed and checked against the
frozen source and raw-report hashes. Original-graph parity, matched weather
and lifespans, resource and knowledge ledgers, action budgets, observation
identity and reported inference were checked. All 72 development runs were
also replayed. The five relevant test suites passed 35 tests; targeted lint
passed. Project-wide TypeScript checking still reports 47 unrelated
pre-existing diagnostics and none in the new study.
