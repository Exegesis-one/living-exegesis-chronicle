# Cultural recovery experiment

The [development study](cultural-recovery-development.md) preceded the
[local preregistration](cultural-recovery-preregistration.json). The local
timestamp is not independent proof of registration.

## Design and interpretation

Two hundred new seeds each run for 240 years under six matched arms:
practitioner and tradition controls; institutional baseline; 24-year record
integrity instead of 8; record-reading success 0.75 instead of 0.55; and both
changes. Peer teaching, discovery and training are unchanged. Weather,
scheduled arrivals and individual lifespans use matching keyed inputs, but
endogenous actions may diverge. Institutions are assigned, not emergent.

The primary world outcome is at least one evidence-assisted first living
practitioner return following an observed year-end gap. A prior independent
return competes with an assisted one. The first qualifying completion whose
actor remains alive at year-end determines the outcome; transient same-year
returns are not counted. This broad outcome does not establish that the
original discovery survived or that a durable record caused the return.
Evidence-assisted completions can instead rely on later observations or
person-to-person transmission.

The two primary paired contrasts are durability-only and reading-only,
each against institutional baseline. Their 95% percentile bootstrap intervals
resample matched worlds 10,000 times; 95% Wilson intervals describe each arm's
prevalence. The two primary comparisons are not multiplicity-adjusted.
Combined treatment, interaction, survival curves, gap outcomes, costs and
other metrics are descriptive. No success threshold was preselected.

First-loss survival curves are conditional on discovery, so differences
between selected discoveries are not causal treatment effects. Evidence
survival means all observation IDs present at first completion are held by a
single living person or accessible record. It does not imply a usable
blueprint. There is no implicit extrapolation beyond observed follow-up.
Completed-blueprint reconstructions and returns whose actor holds the original
IDs are reported separately from the broad primary outcome.

## Holdout results

All 200 seeds (15000–15199) completed in all six arms, without exclusions.
Uncertainty in this table is the per-arm 95% Wilson interval.

| Arm | Worlds with assisted return | 95% interval | Gaps observed | Still open at end | Assisted / independent first returns |
| --- | ---: | ---: | ---: | ---: | ---: |
| Practitioner | 0 / 200 | 0.0–1.9% | 112 | 106 | 0 / 6 |
| Tradition | 3 / 200 | 0.5–4.3% | 147 | 136 | 3 / 8 |
| Institution baseline | 4 / 200 | 0.8–5.0% | 154 | 141 | 4 / 9 |
| Longer-lasting records | 20 / 200 | 6.6–14.9% | 224 | 190 | 22 / 12 |
| Higher reading success | 7 / 200 | 1.7–7.0% | 169 | 152 | 7 / 10 |
| Both changes | 40 / 200 | 15.1–26.1% | 265 | 212 | 43 / 10 |

Durability minus baseline was **+8.0 percentage points** (paired 95%
bootstrap interval +4.5 to +12.0; 16 positive and zero negative discordant
worlds). Reading minus baseline was **+1.5 points** (−0.5 to +4.0; four
positive and one negative discordant world). Thus these data support a
durability benefit for this outcome but do not establish a reading-only
benefit. Both changes versus baseline was +18.0 points (+12.5 to +23.5;
37 positive and one negative discordance). The descriptive
difference-in-differences interaction was +8.5 points (+5.0 to +12.5).
These intervals are not adjusted for multiple comparisons, and the
interaction is secondary.

First-completion episodes numbered 111, 142, 147, 203, 160 and 231 in
practitioner, tradition, baseline, durability, reading and both arms.
Median time to first loss of a practitioner was 10, 9, 9, 10, 9 and 11
years; median time to losing one complete carrier of the initial observation
IDs was 10, 9, 9, 11, 10 and 11 years. These are **conditional, descriptive**
medians from different selected discoveries; they are not paired treatment
effects. No arm reached tier 2 and no world was extinct at the final horizon.
The model also supplies scheduled adult arrivals, which limits comparisons
with natural demographic evolution.

The durability and combined arms each had two completed-blueprint first
returns; these were the **same two matched seeds**, not four independent
worlds. One of the two also retained all first-discovery observation IDs in
the returning actor. In seed 15004, group 0 completed fishing in year 153;
its last practitioner died in year 164. A reader acquired evidence from the
completed record in year 200. That record deteriorated in year 212, and a
new partial record appeared in year 215. The reader completed practical
reconstruction in year 226, 62 years after the observed gap began, carrying
all initial observation IDs. The original record did **not** survive until
the return. Both durability and combined arms show this same case.

Longer durability also changes the number of discoveries and observed gaps,
so the absolute return prevalence should not be read as a conditional
probability of recovery after loss. Many gaps remain right-censored at year
240. Successful archive counts and resource/action ledgers are retained in
the machine-readable output; actions spent on an attempted archive are not
necessarily successful archives.

## Provenance

The locally frozen preregistration SHA-256 is
`cefcf3a7f47a25d7c4deb53c5ab0f44280cbe0544d0a4e09d21ddecbd3e60e7b`.
The 1,200-run raw JSONL SHA-256 is
`c7c7d257df61403262deb04f2149aedd3a3c984be19b44bdcea8c070cd267d42`;
the summary SHA-256 is
`4f0907cb1169dbb94062da17f954bb71f242ad237464a6eacc4d0c22b8a0d22e`.
The raw archive and summary are retained in the session workspace, not
implicitly published to GitHub.

The separate verifier reproduced all 1,200 runs exactly and checked hashes,
matched weather and lifespans, observation identities, stock balances,
action budgets, annual event reconciliation and recomputed statistics.
Four focused cultural ratchet/recovery test files passed (18 tests), and the
new files passed lint and formatting checks. The repository-wide type check
still reports pre-existing diagnostics outside these files; a targeted strict
check found no diagnostics in the recovery files but also encountered those
unrelated dependency errors.

## Reproduction

From the isolated lab worktree, use Bun and new, non-existing output prefixes:

[Command example omitted from this records-only copy.]

The commands refuse to overwrite prior outputs. A new local preregistration
has a different timestamp and hash; reproducing the current frozen study
instead requires its existing preregistration and matching source hashes.
