# Problem-solving research lab

This isolated prototype asks whether learned responses to recurring food and
hazard problems pay off in a small simulated population. It does not change
gameplay, model human IQ, evolve inherited cognition, or implement the full
NativeCivilization learning and social systems.

## Run

From the repository root, with the project's dependencies installed:

[Command example omitted from this records-only copy.]

The optional JSON report is created exclusively: an existing file is never
overwritten. Each of the 40 cases contains all six policy runs, scenario,
termination status, aggregate metrics, and bounded traces. The report's version
and upstream commit identify the model and its base. The runner does not read
or change the ecology archive. Seed numbers 1020–1027 are reused for new web
simulations, not replays of archived ecology worlds.

## Model and controls

- The authored, exogenous `native-web` supplies lagged ecological signals.
  Agents observe noisy present and previous values; an optional reversal flips
  the later relationship between the web and food/hazard outcomes. Actions do
  not change the underlying web.
- Each living person chooses one action per year. Gathering requests more of a
  finite shared food supply; preparation requests less but reduces hazard
  exposure; observation and teaching request less and have opportunity costs.
  Observation improves the next year's cue; teaching sends a message next year.
  Supply scales with living population and environmental conditions, while
  competing requests share it proportionally. Food storage is capped, and
  shortages and encounters affect health and survival.
- Individual learners update cue-specific expectations from observed outcomes
  using `native-expect.update`. Social learners can transmit a binary prediction
  with source evidence count and confidence, delay, and imperfect acceptance.
  Acceptance applies the existing update as one binary observation, **not** as
  a weighted copy of the sender's confidence. Subsequent correctness changes the
  sender's standing, which influences later acceptance; standing does not itself
  produce food or survival.
- `fixed` always gathers. `explore` randomly gathers, prepares, or observes
  without learning or transmitting. `individual` learns but does not teach.
  `social` learns and teaches. `shuffled` has the same teaching mechanism but
  flips the first cue bit when delivering each message; it is a cue-perturbation
  control, not a random permutation of the whole data set. `oracle` receives the
  next binary scarcity and hazard outcomes, but not every future variable; it
  uses a heuristic and is a reference, **not** a proven optimal upper bound.

All arms use the same starting parameters and independently keyed environmental,
encounter, and decision randomness. Their decisions, survival and resource
competition may diverge. The world/seed, not the person or message, is the unit
for paired comparisons. Development and holdout seeds are disjoint; each has
ordinary and harder cases, and holdout also has a reversal at year 41.

## Interpreting records

`environment` records bounded yearly supply, demand, allocation, and outcomes;
`trace` contains sampled decisions, food accounting and consequences. The
`episode` and `episodeTransfer` preserve one linked accepted message and later
decision even if the transfer log reaches its cap. Sender confidence and
evidence count summarize prior observations; the complete sender observation
history is not retained.

`adviceUsed` counts a later matching-cue encounter, not proof of a behavioral
change. `adviceChangedActions` compares the actual action with a shadow
expectation record updated only by the recipient's own observations along the
**same realized history**, holding the current situation and random draw fixed.
It is a local diagnostic, not a replay of a no-advice world and not proof that
the specifically linked message alone caused the difference. More than one
message and earlier social influence may affect the comparison. Correctness
and standing feedback are based on the observed binary outcome, not the
recipient's actual benefit.

Brier errors and early/late errors use living agent-years as denominators;
changes in who survives can affect them. Food and hazard counts likewise need
their population and exposure denominators. Extinction is terminal, not
censoring; a completed run reached the configured horizon. Survivor-only
standing and food inequality are null when no one survives. Paired distributions
are descriptive ranges and quantiles, not confidence intervals.

## Initial pilot

The 80-year pilot ran 40 matched cases, six policies each. In the eight ordinary
holdout cases, individual learning versus fixed gathering had a median survival
fraction difference of +0.05 and +7.55 person-years per initial person.
However, all eight fixed populations became extinct, as did three individual
and five social populations. In all eight harder holdout cases, both individual
and social populations became extinct.

In ordinary holdout cases, social versus individual learning had a median
person-years difference of -1.225 per initial person. Social versus
cue-perturbed advice had a median survival difference of zero. Social advice
was accepted and encountered, but showed no action differences under the
shadow diagnostic in these eight ordinary holdouts. These small, high-mortality
experiments do **not** establish a social-learning benefit or justify a
world-selection rule.

One development example, seed 1023, records person 11 sending person 16 a
scarcity prediction at year 14, accepted at year 15. When the cue returned at
year 25, the recipient gathered; its own-observation shadow would have prepared.
The year was scarce and the recipient experienced no hazard. This documents an
observable local decision difference, not a causal demonstration of long-term
benefit.

Future work should first investigate mortality, advice relevance and competing
costs with additional prespecified worlds and controls. A separate later
experiment would be needed for heritable cognitive variation, reproduction,
drift and selection.
