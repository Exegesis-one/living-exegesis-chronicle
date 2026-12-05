# Cultural technique lab

This opt-in experiment asks whether costly problem-solving can yield reusable
techniques, whether those techniques can be transmitted or recorded, and
whether later work and material outcomes differ across matched treatments.
It is separate from gameplay, the ecology archive, and both earlier labs.
Its component rules and parameters are authored model assumptions, not
open-ended physics or a reconstruction of actual human history.

## Run

From this worktree, `bun scripts\culture-lab.ts` prints a holdout summary.
To save the detailed versioned report, pass `--output` followed by a **new**
path; exclusive creation prevents replacing an existing report. The report
includes model source hashes, scenarios, annual observations, bounded event
logs, linked examples, and world-level comparisons.

## Model

- Each world has three regions, initially six adults each, and 80 years. One
  untrained adult arrives in each region in years 16, 32, 48, and 64. These
  are external arrivals, not births or biological generations. Each entrant
  brings 1.2 units of perishable food, included in the accounting and in the
  survival denominator.
- Fish, salt, and clay are bounded regional stocks. The first region has the
  highest fish renewal and least salt; the second has the most salt and least
  fish; the third is intermediate. Regeneration is capped by capacity. Actual
  stock changes, harvests, spoilage, processing losses, and final stocks are
  tracked. Individual holdings are not pooled; possessions of the dead remain
  stranded and food can still spoil.
- Every living person gets exactly one annual action, including failed or
  disabled actions. People below 0.55 food choose fishing; otherwise they
  explore or choose among action estimates based on their own immediate
  resource changes. Those estimates are not rewards for insight or proof that
  anyone became genetically more intelligent. Consumption uses food closest
  to expiry first.
- The authored primitive trials are drying fish and salting fish. A successful
  trial requires real inputs, consumes the action, and teaches its practitioner;
  failed trials destroy their inputs. The local drying alternative uses one
  fish and produces 0.8 food lasting four years; salting uses one fish and
  0.25 salt to produce 0.85 food lasting six years.
- Someone who knows both primitive techniques can trial their combination:
  0.5 dried fish and 0.25 salt become 0.45 preserved food lasting ten years.
  Knowing preservation plus having 0.4 preserved food and a crafted vessel
  permits a further specialty trial. The food stays edible within the
  specialty until its existing expiry. Components, parents, trial inputs,
  originator, acquisition chain, product, and vessel provenance are recorded.
  Trial success is a modeled 0.6 probability; no combination is automatically
  learned or guaranteed to pay off.
- Crafting a vessel costs 0.4 clay, 0.1 food, and an action. As a limited
  analogue of the preceding lab's comfort good, an unconsumed vessel provides
  modeled comfort and lowers the chance of a yearly hazard from 0.012 to
  0.008. Vessels last until packaged in a specialty. Packaging consumes the
  vessel even if the trial fails. These assumed protective effects are not
  empirical claims about pottery.
- A specialty can be unpacked for food, exchanged, or displayed. Display adds
  `0.1 + 0.2 * (1 - local possession fraction)` standing; a previous local
  display can make an already-equipped person more likely to try the
  specialty. Standing is a bounded modeled preference, not a direct survival
  reward or evidence of cultural value.
- Trade requires both parties to choose trade and meet the specified
  willingness and inventory conditions. The basic exchange transfers 0.6
  existing raw fish for 0.3 existing salt; a specialty can instead be
  exchanged for salt. Neither creates stock. Each participant can complete at
  most one exchange in a year. Lots retain their originating region and
  transfer history.
- The **individual** treatment forbids teaching and records. **Temporary**
  permits peer teaching. **Institutional** also permits records. A peer lesson
  requires both learner and teacher to spend their annual actions and succeeds
  with probability 0.75. Reading an accessible record costs the learner's
  action and succeeds with probability 0.55. A record costs 0.4 clay and one
  action; maintenance costs 0.15 clay and an action. No society automatically
  grants its members techniques.
- Unused and untaught skills lapse after more than 20 years. Records lose one
  integrity each year unless maintained and are lost at zero. An empty
  group's remaining records are physically present but inaccessible until an
  arrival; they continue to deteriorate. The disrupted condition reduces
  region 0's fish renewal from year 41 onward and adds two integrity damage to
  existing records in year 41. This changes resource relevance and record
  survival; neither loss mechanism is a random disappearance lottery.

## Interpretation and denominators

Each seed/condition world is the sampling unit. The six treatments of a world
share keyed weather, hazards, initial conditions, arrivals, and action budgets;
their stocks and person-years can diverge because choices and deaths differ.
Group and individual totals are descriptive observations within worlds, not
independent replications. The report includes raw worker actions and cohorts,
person-years, survival among all entrants, food shortfall, resources, craft,
trades, standing, and inequality among living people.

A local first discovery is a group/signature first successful trial.
Retention reports count only first discoveries old enough to observe at the
specified 10- or 20-year horizon; later discoveries are censored. Availability
at the horizon means a living practitioner or an accessible record. It is
reported separately from continuous availability across every annual snapshot:
the same signature can reappear after loss through rediscovery. Inaccessible
records are not counted as available. An empty group is not permanently extinct
if a later scheduled arrival is still possible.

Disruption follow-up includes only records present immediately before year 41.
It identifies whether the **same record ID** survives to year 51 as well as
whether the signature has a practitioner or any accessible record. Those
outcomes overlap; replacement records are not treated as the original.
Conditioning on pre-shock records is descriptive, not by itself a causal
institutional-dependence estimate. Pairwise treatment differences are computed
within whole worlds.

## Prespecified pilot

Eight development seeds (4100–4107) and eight disjoint holdout seeds
(5100–5107) were each run under baseline and disrupted conditions, with three
memory treatments crossed with trade on/off: 32 cases and 192 runs. Before
running the holdouts, development probing exposed a model bottleneck: consuming
older preserved food first and requiring more dried food than one batch could
produce prevented composite trials. Consumption was changed to prioritize
expiry and the composite batch was scaled to 0.5 dried fish. Additional
off-cohort seeds were used for mechanism tests, not included in pilot results.

In the eight **baseline holdout** worlds with institutions and trade:

- All eight had discoveries, later practice, and records; two had successful
  peer teaching and two discovered the drying-and-salting combination. None
  produced a specialty. Across these worlds there were
  202 trials, 123 successful individual discoveries, 58 later practices,
  two successful peer lessons from two attempts, and 23 successful readings
  from 31 attempts. Counts are events, not independent worlds.
- There were 36 records created and 30 lost, 16 local rediscoveries, and ten
  trades. Of 41 first group/signature discoveries eligible for the ten-year
  observation, 37 were available then; all 37 had continuous annual
  availability. Four more discoveries were too recent to evaluate. The
  median per-world eligible share was 1.0; this is not 37 independent worlds.
- Median survival was 0.40 of the 30 total entrants. The paired median
  institutional-minus-temporary survival difference was zero; the median
  practice difference was +0.5 uses per world. Trade-on versus trade-off had
  zero median survival and practice differences. These small, model-specific
  samples do not demonstrate a survival benefit from institutions or trade.

Under disruption with institutions and trade, median survival was about 0.283.
Eight records in seven worlds were present immediately before the shock; one
of those same records remained accessible ten years later. Seven eligible
signatures had practitioners at follow-up; one had neither a practitioner nor
a record. These overlapping, selected observations do not establish that the
shock caused those outcomes.

An off-cohort reproducible mechanism case, seed 4024, does show a maintained
record outliving its creator and all local practitioners, followed by a
scheduled adult's successful reading. That is evidence the mechanism works,
not evidence of a general rate. Seed 5109 provides an off-cohort successful
specialty trial. No pilot specialty output means this cohort cannot establish
a prestige economy or a compounding cultural ratchet.

The pilot and earlier saved society and individual-learning pilots replayed
identically. The 192 cultural runs passed resource-conservation, action-budget,
weather-matching, and source-hash checks. The focused lab tests and lint pass;
the project-wide TypeScript check still has 47 unrelated pre-existing
diagnostics.
