# Cumulative cultural knowledge experiment

This isolated research model tests whether costly, cumulative observations
survive carrier turnover. It does not change the existing cultural lab or the
game. Its populations and techniques are modeled abstractions, not evidence
about historical societies or biological evolution.

## Prespecified experiment

Each seed is run under three matched treatments: practitioner-only,
tradition (costly person-to-person study), and institution (tradition plus
costly partial or completed records). All have trade and the same action
selection rules. The 8 development seeds are 6200–6207 and the 12 holdout
seeds are 7200–7211. Each run lasts 240 years, starts with six adults per
region, and adds one untrained adult per region every ten years through
year 230. These are exogenous arrivals, not births or generations. Remaining
adult lifespans are 45–65 years; starvation and hazards may shorten them.
Weather, lifespans and hazards are keyed to the seed, year and person rather
than drawn from a shared sequential stream. From year 120, region 0's fish
regeneration is multiplied by 0.6.

The three-tier graph requires five successful observations for improved
fishing, salt extraction or fire; 15 for preservation or pottery; and 30
for the specialty. Preservation requires salt knowledge; pottery requires
fire; specialty requires both preservation and pottery. An operator must
possess each prerequisite or obtain a consenting helper who spends an action.
Trials succeed with probability 0.6 and consume inputs even on failure.
Fishing trials use 0.3 raw fish and 0.1 clay, salt trials 0.1 salt and 0.1
fuel, fire trials 0.2 fuel, preservation trials 0.3 fish and 0.2 salt
(with at least one unit of raw fish available), pottery trials 0.3 clay and
0.3 fuel, and specialty trials 0.4 preserved fish and one pot.

Baseline and improved fishing extract at most 1.8 and 3 units per action;
salt extraction takes at most 0.35 and 0.75. Both are bounded by finite,
regenerating regional stocks. Preservation transforms 0.8 fish and 0.2 salt
into 0.7 preserved fish, with an eight-year shelf life. A pot costs 0.3 clay
and 0.3 fuel; a specialty uses 0.4 preserved fish and a pot. Food and salt
lots retain origin and transfer history; preserved-food processing and pot
production are linked in specialty events. Clay and fuel are not traded and
are accounted as local scalar stocks. Goods held by dead people are stranded;
food among them can still spoil and is included in the accounting.

Each observation has an identity. Study copies up to three new observations
and never creates another observation. Institutional records are snapshots,
not automatic group memory: creating or updating one costs an action and
0.2 clay, while maintenance costs an action and 0.15 clay. Records start
with eight years of integrity and maintenance restores up to four years;
without support they are destroyed. A completed record or teacher supplies
a blueprint, not usable skill. A trainee must also have the complete evidence
and succeed at `ceil(0.2 * tier effort)` practical actions with the required
inputs and prerequisites. Partial evidence instead reduces the remaining
experiments. There is no historical discount if all evidence is lost.

## Measurements and interpretation

Reconstructable points are the maximum held by one living person or one
accessible record for each group and technique; physically surviving points
are the deduplicated union, capped at 100. Points are an authored scale, not
literal information content. The ledger separates new experimental
contribution, integration, restored access, carrier/record losses and
inaccessibility. The final stock is not an enduring-ratchet verdict.
Action counts, resource flows, retention at 10 and 20 years, losses and
paired whole-world distributions are included in the report.

`recoveries` in the raw model includes evidence-assisted completion and
completed-blueprint reconstruction, even if another practitioner remains
alive. It is **not** a count of post-loss restoration. The separate
loss-episode report measures returns after a year-end practitioner loss:
evidence-assisted returns, competing independent returns, and right-censored
episodes are distinct. Annual snapshots cannot resolve every same-year
loss-and-return. The first 400 events per run are retained alongside factual
examples; none of the 60 pilot runs exceeded that limit. `firstAgeAtEnd`
is elapsed time since first completion, not continuous technique lifetime.

## Pilot findings

Holdout counts are worlds out of 12, not independent people or techniques:

| Treatment    | Any discovery | Tier 2 | Evidence-assisted completion | Specialty | Extinct at end |
| ------------ | ------------: | -----: | ---------------------------: | --------: | -------------: |
| Practitioner |             8 |      0 |                            0 |         0 |              0 |
| Tradition    |             6 |      0 |                            0 |         0 |              0 |
| Institution  |             7 |      0 |                            1 |         0 |              0 |

Across all 60 runs there was one tier-2 trial, a failed pottery experiment,
and no tier-3 trial. There were no practical reconstruction attempts.
Thus neither completed-record reconstruction, post-loss recovery nor a
multi-tier cumulative chain was demonstrated in this cohort. At 20 years after
first completion, usable knowledge remained in 2/10 practitioner, 2/8
tradition and 1/9 institutional eligible group/technique cases; these are
selected, small episode counts, not world-level causal comparisons.
Of 216 group/technique combinations per arm, 206, 208 and 207 respectively
never completed a discovery. One discovered combination in each arm had no
observed practitioner-loss episode by the end of the run. Returns are
measured from annual snapshots, so same-year transitions can be missed.

Holdout median final reconstructable points were 130, 120 and 140 in the
three arms. The **paired** institution-minus-tradition median was +20
points (range -20 to +60), while tradition-minus-practitioner was 0
(range -20 to +20). Median person-years per entrant were approximately
31.8 in each arm. These are small modeled differences, not proof of a
survival benefit or that institutions generally favor culture. Partial
progress dominates the stock and substantial evidence is lost throughout.

One trace illustrates what the mechanism did, without claiming it caused
the whole-world difference. In holdout seed 7200, person 3 generated a
fishing observation in year 41 and deposited it in a record in year 57.
Person 33 read it in year 60, before person 3 died in year 62, and taught it
to person 24 in year 81. Person 24 combined it with other observations and
completed fishing in year 88. Another practitioner was already present:
this is preservation and evidence-assisted completion, **not** recovery
after loss of all practitioners.

## Reproduction and validation

Run `bun scripts/culture-ratchet-lab.ts --output NEW_REPORT.json`. The output
is created exclusively and includes all cases, hashes, event samples, annual
snapshots, ledgers and comparisons. The report from this session is kept
outside the worktree in the session workspace.

The pilot's 60 runs were independently replayed exactly and checked for source
hashes, matched weather, action budgets, lifespans, observation identities,
and resource and knowledge stock-flow identities. The earlier cultural
pilot's hashes and all 192 replays also matched. Focused tests cover
thresholds, inputs, deduplication, training requirements, accounting,
matched replay, episode censoring and the evidence-transfer trace. Existing
lab suites and targeted lint pass. Project-wide TypeScript checking reports
47 pre-existing diagnostics, none in the new experiment.
