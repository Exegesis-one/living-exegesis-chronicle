# Architecture inventory: built, unwired, unbuilt

Frozen here means a project contract, not scientific proof. Experimental dynamics stay marked in `docs/README.md`.

## Layers 0-7 (as inventoried from the repo)

| Layer | Built | Unwired / unbuilt |
| --- | --- | --- |
| 0 Planetary affordance | `planetary-affordance.ts` (6-field PAV), `individuation.ts` (two proof cases) | not wired to `materials-science.ts`, `founderGenome` or `capacitiesOf` (would change every seed) |
| 1 Evo-devo | developmental modules, routing, telemetry (6-tier DAG) | two-temperature depth model exists only as audit posits; graph does not feed `living-natural-history.ts`, `trophic-fork.ts` or fauna |
| 2 Ecological strategy, sapience | `ecological-strategy.ts`; `SapienceVector` in `civilization-affordance.ts` | domesticability, mount, tool, textile and hazard metrics not derived; species carry no vector |
| 3 Civilizational basins | six centroid basins; frozen S* = 0.04, contact relief, signatures; `searchSuccessor()` | prosthetic search is a linear ranker; atrophy half-lives and surplus obligations not applied to live lineages |
| 4 Phase states, pressure | `phase-states.ts`, `phase-pressure.ts`, `phase-geography.ts` | decay and route-severance engine only in scratch scripts; geography is telemetry, not map control |
| 5 Historical activation | `phase-activation-audit.ts` | trade ignition savings (+0.01) is an injected parameter; `beginAmnesiac` bypasses the activation engine |
| 6 Replicators, trades | `composed-trades.ts`, lineage branching | universal catalogue trades remain; dialect-coloured titles, ruin salvage, name drift, mirror laws unbuilt |
| 7 Survey, causal genesis | world-survey harness, consultation routing | rounds 2-7; ink-bloom cradle; genesis cinema |

## Agent layer (between layers 5 and 6; wired into live native worlds)

Not in the original inventory. Details and statuses are in `docs/README.md`.

| Piece | Module | Status |
| --- | --- | --- |
| Hunger-driven movement, standing-weighted shares | `native-power.ts` | live, provisional |
| **Takings (visitor takes from host)** | `native-power.ts` | **disabled** (`TAKINGS_ENABLED = false`): they regressed the playable-world survey |
| Craft by copying with error (Henrich 2004), scars, per-site climate | `native-power.ts`, `native-kinship.ts` | live, provisional |
| Attachment, ressentiment, will | `native-psyche.ts` | attachment live; will and ressentiment dormant while takings are off |
| Warning, villain, rejoinder, defence tales | `native-narrative.ts` | live; villains grounded in takings or visit surges |
| Life events, braid knots, contact digest, exact posit regeneration | `native-power.ts`, `braid-prototype.ts` | event recording live; braid and digest are projections, not saved |
| Site to sapience-vector adapter | `native-sapience.ts` | reads agent state into the contract's vector; no feedback to agents; PhasePressure not wired |

## Corrections to earlier readings

- `native-sapience.ts` reads living agents' state (craft, memory, contact success, cohesion, holdings) into the five-part vector. It does not translate affordance signatures into profiles.
- Round 2 of the survey (host-visitor disputes to break same-site camp clustering) overlaps the takings mechanism. Takings were tried and measured: with them on, survey results got worse (below). A new dispute rule should be measured against that result before it is built.

## Survey result that changed the code

Slow-tier survey, 10 seeds (777, 11, 23, 1000, 1097, 1194, 1291, 1388, 1485, 1582), readiness cap 7040 ticks:

| Build | Playable | Rival school (C5) | Grounded school (C6) | Hit tick cap |
| --- | --- | --- | --- | --- |
| Before the agent layer | 2 | 6 | 3 | 4 |
| Agent layer with takings | 0 | 1 | 0 | 9 |
| Agent layer, takings off, founders carry 24 copy generations | 3 | 5 | 3 | 5 |
| Same, founders carry 60 | 3 | 3 | 3 | 7 |
| Same, founders carry the sapient lineage's generation depth (110-160) | 2 | 3 | 2 | 7 |
| Same, theory patience 7000 -> 14000 | 6 | 10 | 6 | n/a (worlds open at 6272-11072 ticks) |
| After Lovable's village growth + inner episodes, witnesses, warnings | 5 | 10 | 5 | n/a (worlds open at 1600-3648 ticks) |
| Same, with the reproduction chain (now) | 5 | 10 | 5 | n/a (worlds open at 2496-4096 ticks) |

Ten seeds is small, and individual seeds flip with tiny perturbations, so read this as a signal about takings, not a precise rate. Every change to the agent layer should be re-run against this survey before merging.

### Founder genetic spread

Founders used to carry a fixed 24 copy generations of private error, so a high-fidelity lineage gave near-identical founders (mean locus sd 0.02-0.04). They now carry the sapient lineage's own generation depth (`founderGenerations`, an engine posit): the NPC-depth audit's varying dimensions rose on the weakest seed from 9 to 15 of 20. The cost: more founder variation slows readiness (seeds at the cap 5 -> 7 of 10; C5 5 -> 3). Which seeds are playable changes completely with K ({11,23,1485} / {11,1291,1388} / {1291,1388}), so the playable count is within seed noise but the cap and C5 trend is probably real. Chosen for emergence over survey score; revisit if the survey becomes a release gate.

### Waiting longer

Growing the 10 survey worlds past the old gate: rival schools stood in 3/10 at +0 ticks, 9/10 at +3500, 10/10 at +7000; living populations stayed 20-30 and no world collapsed. At +14000 school counts reach 8-94, probably near-duplicate splits, so the wait is capped. `THEORY_PATIENCE` is now 14000 and the survey's C1 limit 14080. Measured chunk size was 500 ticks; batch-size dependence (pre-existing) shifts exact numbers.

### Inner life, witnesses, warnings, lens (`native-inner.ts`)

All draws are hashes of seed, tick and person, so no earlier random choice moves. Measured on seeds 23, 7, 11 at 12,000 ticks (`bun scripts/audit-npc-depth.ts 23,7,11 12000`):

| Measure | Before | After |
| --- | --- | --- |
| Solitary episodes per person (recall, anticipate, brood) | 0 | 60-77, 2.8 of 3 kinds each |
| Contacts seen by a third person (recorded on the contact) | 0 | about a quarter to a half |
| Kinds of language-game use per person (coordinate, repair, repeat, told, warned) | 3-4 | about 5 |
| Lens facets that vary across people (of 8) | n/a | 7-8 |

Recall is reconstructive: rehearsal protects a story, an unrehearsed one can lose its reason or have two units transposed, and a reasonless story is what invents a folk cause. Witnessed beliefs regenerate exactly from the contact digest (tested). Still open: will-to-power and resentment (no takings), second-order beliefs (what X thinks Y thinks), anticipation that changes choices, rehearsal that changes telling. The coefficients (INNER_*, DRIFT, WITNESS_*, WARN_*, lens normalisations) are engine posits.

### Reproduction as one causal chain (`mating-strategy.ts`, `trophic-fork.ts`, `body-parts.ts`, `reproduction.ts`, `reproductive-morphology.ts`)

1. **The world's own origin of exchange reaches lineages.** `radiateClades` takes the biology run (`organism-lineage.ts`): from the generation exchange first appeared, a lineage takes it up with probability proportional to the share of the population exchanging then (its trace), loses it rarely where it took hold and steeply where it did not. If exchange never established there, no lineage has it (`exchange` on each node). Each uptake is a recorded event.
2. **Heritable reproductive loci** (`repro`: display, provision, dispersal) are copied with error from a dedicated random stream and selected through the mating term: exchange repairs damage (Muller) but costs finding a mate; display wins mates and costs energy; provisioning pays with diminishing returns and costs energy, so its optimum sits inside the range and moves with scarcity.
3. **Mode follows.** A lineage that does not exchange has no mates: no courtship, no carrier-borne gametes, no signal. Sessile exchangers cast gametes into a dense medium or lure a carrier, and the carrier route needs mobile eaters standing (a real dependency); makers that provision their young leave more to eat.
4. **Morphology.** Mode and loci produce real parts in the chunk ledger (`ornament`, `lure`, `store`, `cloud`, `bud`), with origins and drawn as bubbles. The overlay decoration (`reproductiveTiles`) now serves old saves only.
5. **People.** The sapient lineage's own `exchange` decides whether its people have sexes (a world can be mixed overall yet have a clonal sapient line, as seed 1291 does); its evolved display and provisioning set what a body can carry; which sex bears the signal is fixed where the line's mating arose (engine posit) and the gap widens with the evolved display.

Measured: 150 seeds stall at the same rate as before (1 in 150, same seed). Seed 42 (previously rescued) now stalls: its eaters lose manipulation. Not yet in the chain: body-size dimorphism, mate choice by the choosier sex, parental care that changes survival in the world, plant and animal individuals on sites.


## Resident histories, family trees and kin avoidance

- `native-history.ts` assembles every resident's recorded history (birth, kin, bonds, life events, contacts, witnessed and warned episodes, inner episodes) into a timeline, a family tree up and down five generations, and an interaction map (people, places, features). `PersonHistory.tsx` shows it on each resident's page. The eight founders are roots: no earlier ancestry is recorded for them.
- Kin avoidance (`native-kinship.ts`): `relatedness` sums 0.5^steps over common ancestors in the recorded tree. Bond formation is multiplied by `1 - min(1, 2r)` (Westermarck 1891, co-rearing proxied by recorded kinship), and a child's birth health is `1 - 0.8r` of its parents (inbreeding depression). Both are engine posits.

## Two-word utterances, order conventions and compounds

`native-grammar.ts`: in a fifth of contacts between two people who share two present things, the speaker joins both words into one utterance. Each person has a per-relation-class lean (which of agent and patient goes first), drawn from their own hash for founders and inherited with small variation by the born. Understanding depends on the listener's lean; success pulls both toward the order used, misreading pulls the listener hardest. A pair understood three times is worn into one shorter compound that spreads only to those who already understood the long form. Draws use their own hash stream, so contact history is unchanged. `grammarReport` measures it. At 4,096 ticks across the ten baked seeds: late understanding 73–84% (early 60–72%), 1–3 of 7–8 classes settled, 5–19 compounds; seeds 13, 48 and 55 meet the "settled" bar. Engine hypotheses after Steels (1995) and Kirby's iterated learning.

### Language robustness through the lens facets and posits (native-grammar.ts)

- **Lens in speech.** Dexterity: a speaker drops a unit while producing a long form (`UNIT_SLIP` × (1 − dexterity)); acuity: the listener recovers it. Retention: a listener recalls a worn compound with chance retention + 0.35, and a failed recall costs a use. Openness scales how fast order habits move.
- **Brain map (posits).** A speaker with a `kept-other-way` posit about the listener speaks in the listener's order (audience design), with chance 0.8 × openness.
- **Children.** Only half of a child's lean is inherited. Until `LEARNING_PERIOD` after birth they move three times faster, sharpen toward a firm habit, and overhear adults at their site (regularisation from a small sample; Kirby-style bottleneck).
- **Displacement.** An utterance can name a thing not present beside one both see; if read, the listener learns the unfamiliar word from context (anchored to the contact episode).
- **Markers.** A kind that keeps turning up in the patient place (12 understood uses) is given a short marker, the closing unit of its word. A pair that both speaker and listener hold the marker for is read without order, so marking competes with order and compounding.
- **Dialect contact.** A visitor's lean moves toward the host's. `grammarReport` now counts displaced, marked, slipped and visitor utterances, marker kinds, and classes where villages lean differently.
- Ten baked seeds at 4,096 ticks: late understanding 69–83%, 1–5 settled classes of 6–9, 0–10 compounds, 2–3 marker kinds, 3 of 10 meeting the "settled" bar (48, 52, 55).

- **Stakes.** An utterance with a tool in it is a work instruction: understood, both gain `STAKE_GAIN` (0.08) × the tool's yield in store; misread, the listener loses `STAKE_HURT` (0.12) × yield in health. Recorded as `stake` on the utterance. At 4,096 ticks population stays at its cap (30) with 0–3 deaths per world, so selection on word order is too weak to measure yet; settled worlds were 4 of 10 (13, 17, 48, 50), against 3 before. Longer runs or a hunger-limited capacity would be needed to see conventions selected.

### Food-limited population (native-kinship.ts)

`SAFETY_CEILING` rose from 30 to 48 and now only guards cost. Births are allowed to `OVERSHOOT` (1.4) × a site's capacity, and each contact step a person at a site with load (living ÷ capacity) over 0.9 pays `DEPLETION` (0.4) × (load − 0.9) from their store; stores are capped at `STORE_CAP` (8). Before this, stores grew without limit (3 → 16 in 8,000 ticks) and nothing was scarce. Now stores sit near 1–2, health drifts down, and hunger kills (seed 13: 7 hunger deaths by tick 8,192). Population presses on the ceiling because births refill deaths.

Measured at 8,192 ticks over eight seeds: 7 of 8 worlds settle word order (against 4 of 10 at 4,096), with stakes on or off. Settled-class fraction 0.29 (on) vs 0.32 (off), late understanding 79.2% vs 78.1%, deaths 69 vs 87: no measurable selection on word order yet.

### Tool evolution audit

Each world has exactly four tools, set in the evolutionary descent at steps 0–3, with fixed yields; the residents never make, vary or improve a tool (`crafting-engine.ts` is called only from the player's UI). 10–25% of contacts involve a tool, with 62–86% success. Per-person craft skill barely moves (median 0–0.02, max 0.14; 6–33 craft events per world). Tool use is therefore a fixed repertoire learned and shared, not an evolving technology.

### Water, food web and a living (native-ecology.ts)

Native sites have no terrain, so water is modelled per site from what exists: the world's solvent (`fluidMedium` sets wetness), seasonal weather from `hydrology.weatherAt`, a deterministic elevation field that sets which site drains into which, and the site's own lineage neighbourhood in the descent tree. Every `ECO_STEP` (40) contacts each site updates: rain (more on high ground), soil moisture, standing water, runoff and carried contamination to the next site down, and a three-level food web (plants, grazers, hunters) whose room comes from the population-weighted traits of lineages within five steps of the site's ecology (producers: harvest over ingestion and low mobility; hunters: large, mobile or manipulative eaters; seed-bearing producers have `store` or `bud` parts).
- **People.** Each contact step a person drinks (illness rises with foul water; thirst when none stands) and, when the contact's work brings food, gathers (depletes plants) or hunts (depletes grazers; a failed hunt can wound). The old abstract `richness` no longer feeds the gain; it still sets capacity.
- **Devised, not assigned.** Water practices (`seep`, `fetch upstream`, `vessel`, `filter`, `well`, `channel`) arise at a site only after recorded thirst or illness (pain ≥ 3) and only if the world's tools allow (vessel: retaining container; filter: interlaced support; well and channel: separating edge). `tending` needs seed-bearing plants, 120 gatherings and plants running short; `herding` needs 60 hunts, grazers still present and running short, and a vessel. Each is recorded with its causes; visitors teach practices the host could do (15% per visit contact).
- **Effects.** A well/seep/vessel/filter changes what water is available and how clean; a channel irrigates; tending raises plant growth (1.7×) and room (1.25×); herding raises grazer growth (1.6×) and cuts hunting losses; vessel plus tending keeps stored food longer.
- **Seed 53 / 13 at 6,144 ticks:** food web persists (plants 0.1–0.4, grazers 0.02–0.09), stores fall to 0.2–0.4, hunger kills; seed 53 devised seep, vessel, well, channel and fetch upstream; seed 13 filter, well, vessel and channel. Not built: UI for any of this, trait change in cultivated lineages (the shared tree is never mutated), and use of the terrain-grid water cycle (genesis scale) at village scale.

### Grievances and deeds: where ressentiment and will come from (native-grievance.ts)

Takings stay off, so nothing moves between bodies or stores. Ressentiment (`resent`, plus `grudge` per named other) now grows from three recorded causes, each a `grievance` life event with the other person and the contact or utterance behind it: hunger beside plenty at one place (chance scaled by low security and low attachment, size by the store gap and the person's weak standing); a grievance told in an understood utterance to someone who believes the teller (credulity, skepticism, warmth); and being beaten in a confrontation between two people with a grudge between them (`CONFRONT_AT` 0.15). Will (`willShift`) grows from `deed` life events: winning a confrontation (+0.04), devising a way of getting water or food (+0.05), a hunt won (+0.01 on a quarter of them). A grievance also lowers warmth toward its target. Ten baked seeds at 4,096 ticks: 4–28 grievances and 15–62 deeds per world, 4–10 people with a grudge, population and bonds unchanged. `noteLife` ids are made unique when one person gets two events of a kind in one tick.

### NPC depth audit, new layers (scripts/audit-npc-depth.ts)

The audit now reports foraging and water (sites with practices, practice kinds, devisers, food-web survival), language (speakers, order habits, compounds, markers, words learned by context), lineage (generations, known parents, children) and character (grudges, spread of ressentiment and will), and counts will and ressentiment as traceable when a deed or grievance stands behind them. Default: the ten baked seeds at 4,096 ticks.

### Compression of language (native-grammar.ts), mapped to the human strategies

- **Chunking:** a repeated pair worn into one compound (already built).
- **Pattern matching and unification:** per-class order habits pulled together by success; a kind marker for patients (already built).
- **Class inclusion:** the kind marker is a cue that a word belongs to a class; there is no separate superordinate word yet.
- **Statistical frequency optimisation (new, `wearByUse`):** each understood contact about a word both know counts a use (`uses` on the known entry, kept across the contact code's rewrites). At `ABBREV_AT` (4) uses per unit above two, with both forms equal, the word is worn one unit shorter in both mouths, unless that would make it sound like another word either knows. Recorded as 'a word worn shorter by use'. Ten seeds at 4,096 ticks: 7–57 worn words per world; words used 20+ times average 2.6–3.0 units against 3.1–3.3 for rare ones in 8 of 10 worlds; the rank correlation of use with length is negative in 9 of 10 but small (−0.01 to −0.09), because few words are used often.
- **Context-dependent compression (new, `elided` utterances):** a pair, with others at the site, that has settled on a patient (pair history counts double, `ELIDE_AFTER` 4 in all within the last 150 utterances) says only the new word, and the hearer understands it with chance retention + 0.35. 0.7–3.6% of utterances.
- **Schema plus correction and lossy memory:** order habits are the schema; a misread moves only the difference. Stories are rehearsed and drift: the reason is lost and replaced by a folk etiology (already built in `native-inner.ts`).
- Not built: separate superordinate words; a world-level "style" measured as the share of unsaid material against explicit structure (the elision share and mean utterance length, 5.1–5.6 units, are the raw measures). Compounds fell (0–4 per world at 4,096 ticks, from 5–19 before the ecology and stakes changes); the cause is unchecked.

- **Chunking by co-occurrence.** The compound key is now the unordered pair, and children who overhear an utterance count it toward their own chunk. On seeds 53/13/17 at 4,096 ticks compounds went from 2/1/1 to 5/4/1. A bisect across six commits showed compounds were never robust (5–6 per seed at the first grammar commit): a compound needs one person to say and understand the same pair three times, and only about 7–20 pairs per world repeat three times at all.
- **Founder variation.** Measured at 512 ticks: genome spread across the living is set at founding (mean sd 0.092, 0.068 and 0.209 in seeds 53, 13 and 23), not eroded by drift; seed 13 loses a further third as founders die (8 → 5). Narrow seeds are those whose sapient lineage is shallow (`founderGenerations`). Left as is.

### Knowledge as a budgeted associative network (native-memory.ts) — the 'Mind' tier

In-world, lossy, simulated memory (not engine storage compression; see `docs/ontology/compression-architecture.md`). Every known word has a trace (uses, last use, salience), words said together are Hebbian-linked, and a word's activation is salience + use − decay since last use (scaled down by salience) + spread from linked words recently in play. Salient moments (a first meeting 0.5, a misread form 0.3, an ordinary success 0.05) are the knots: consolidated, decaying more slowly. Before a word is used, one that has faded below the person's floor (−0.35, lowered by the retention facet) is forgotten and must be learned again from someone, recorded as a `lapse` life event on the referent; every 96 contacts anyone over their budget (200 + 300 × retention words) loses the weakest. `DECAY` 0.0004 per tick was chosen after a first setting (0.0012) wiped most vocabulary (understanding fell to 34–40%).
- Ten seeds: all still reach readiness (seed 26 now needs 6,144 ticks). On seeds 53/13/23 at 4,096 ticks: 185–580 lapses, vocabulary per person 137–200 (from ~200–300), understanding in the last 800 contacts 42–51% (from ~70%, since every lost word costs a failed re-learning contact), late understanding of utterances unchanged at 80–83%; in one seed rare words lapse about three times as often per use as frequent ones.
- Salient traces correspond to braid knots; the braid prototype does not read `mem` yet. Not built: forgetting of stories, posits and skills; budgets in saves; any use of links for retrieval beyond forgetting (e.g. choosing what to say).

## Codex: language held outside one head (native-codex.ts)

A speaker who has been understood sometimes sets down a text from what she really said and had understood: a **song** (her last few plain utterances), a **myth** (utterances about things not present), or, if her lens is reflexive (>= 0.35) and she keeps two or more classes firmly, a **manual** (one exemplar per class). She performs texts she holds to her listener and the children about (PERFORM_CHANCE .08, OVERHEAR .5). A hearer takes from a text words they lack (receipt anchored to the original contact), worn compounds (not from myths), a push toward the text's order (song .3, myth .2, manual .6 x credulity x (0.5 + openness); children learn faster), and only from a manual the marker. Words in a text are touched in memory (SAL_TEXT .4) and linked, so recited words resist forgetting. Performing someone else's text can slip (CORRUPT .06: a dropped unit or a flipped order), which stores a variant with `parentId`; texts are capped at 240.

This is the compressed, in-world genotype of a language: a few lines per class instead of every utterance, expressed again in each generation. It is simulated, lossy, and separate from lossless engine storage (compression-architecture.md).

Measured (seeds 53, 13, 23 at 4096, codex on vs off): late utterance success .76/.82/.73 -> .79/.86/.81; children agreeing with their community's majority order .69/.82/.68 -> .70/.92/.83; vocabulary per person 174/204/145 -> 231/223/165; understanding over the last 800 contacts .49/.51/.44 -> .48/.45/.49 (no clear change). Runs diverge chaotically once texts change who learns what, so three seeds is thin evidence. Texts are mostly manuals (about 85%), so the reflexivity gate is probably too loose.

Not built: written fixation (needs a marking material and tool), instruction between adults, texts read as a source for storage compression, children inheriting a parent's texts, any UI. Also fixed here: `order` was shared by reference between input and grown worlds, so growing mutated the input.

### Codex, second pass: early teaching, lens both ways, talk about the same text

- **Early teaching:** performing to a juvenile is 3x likelier; a hearing in childhood counts double in `canon` (what a person has heard of each kind, words got only from texts, disputes met).
- **Text -> lens** (`lensOf`): myths heard raise credulity (+.04 each, cap 6), manuals raise reflexivity, songs raise security slightly, disputes lower credulity and raise skepticism.
- **Lens -> text:** a first hearing is read through the lens into a per-person `reading` of deviations by line: poor retention drops a line, poor acuity mishears a unit, a sceptic (or distrustful reader) whose own habit runs the other way reads the order in their own habit. A trusting reader takes a text's form of a word they hold differently; a sceptic keeps their own and notes a dispute.
- **Talk:** two who hold a text compare readings (TALK_CHANCE .15 per contact). Each line they differ on is yielded by the more open and less sceptical, or left as a dispute; the firmer reader may set down a commentary text (parent = the text).
- **Measured** (seeds 53, 13, 23 at 4096): distinct readings among holders of a text 49%, 63%, 55%; disputes 168, 322, 130; commentary and slip variants 34, 47, 23 of 150, 165, 130 texts; 11-17% of children's vocabulary came from texts; late utterance success .81/.72/.85; children agreeing with the majority order .66/.67/.73 (v1 of the codex: .70/.92/.83; no codex: .69/.82/.68). Richer divergence costs convergence: seed 13 settled only one order class. Understanding over the last 800 contacts stayed about .47-.49.
- **Not measured:** whether divergent lenses change behaviour beyond language (alliances, grievances); manuals are still about 70-90% of texts.

### Argument games, rules and laws (native-argument.ts)

When two holders of a text read a line differently, one proposes a way to settle it; nothing assigns which way wins. Ways: **defer** (the one with more standing, counted from disputes won, is followed; fails on a tie), **cite** (both go back to the text; works as far as either remembers it), **count** (the readers at the site are counted; needs three, fails on a tie). With no way held, a person tries one with chance .35, weighted by lens (cite by reflexivity and scepticism, count by openness); the other takes it up in proportion to openness x trust. A failed way is followed by another; a pair that worked is kept as one chained way (e.g. `defer+count`). Each person keeps n tried and ok settled per way and prefers the better record. A way that at least 60% of a village's living hold (3+ uses each), with 12+ uses and a settle rate of .5 or more, becomes that village's **rule** (lapses below 30% share); a reflexive holder may set it down as a **law** text (no lines, names the way) that children learn early and that is used without discovery or refusal when both disputants hold it.

Measured (4096 ticks; seeds 53, 13, 23): `cite` settles about 90% where it is used; `defer` ranges from .14 (seed 53, standing ties) to 1.0 (seed 23); `count` is dominant in seed 13 (larger sites); villages in one world favour different ways (seed 23 at 8192: one village `defer+count`, others `cite`, one `count`). Rules accumulate with time: 0, 4, 2 at 4096 and 7 (seed 13), 5 (seed 23) at 8192, with 5 and 2 laws and rules at 4 sites each. Disputes that stay unsettled fell from 168/322/130 to 73/84/38 once settling existed. A rule lapsing and re-forming at the same village (churn) is common.

Not working yet: a rule's `uses` stays 0 everywhere, meaning no dispute has yet been settled by consulting a law (both disputants must hold the same law text, which few do); rules do not yet constrain anything beyond texts (no law about food, kin, or harm); no player-facing view. Found and fixed with the 8192 run: copying a law text crashed because it has no line to slip.

### Elaborate stories and rhetoric (native-codex.ts, native-argument.ts)

- **Elaboration:** performing a text can embellish it (ELABORATE .12 x (0.5 + openness) x (0.5 + reflexivity)): the performer weaves in lines from another text she holds, or adds a line she said and was understood saying. The result is a new text (`elab`, `wove`, parent = the original) up to 12 lines. Longer stories are harder to hold (a first hearing drops a line with chance x (1 + lines/8)), so elaborate culture needs good memory.
- **Rhetoric:** besides the logic ways (defer, cite, count) there are four ways of advancing one's own reading, none of which needs the other's agreement: **tell** (a story told; stronger the longer her longest story, and on trusting hearers), **ethos** (warmth the hearer already has for her, plus her standing), **pathos** (works on the insecure and low-mood; a sceptical hearer who sees through it holds a grievance against the speaker), **coalition** (bystanders who hold the text are counted by whom they are warmer toward; needs two). Persuading raises standing (`wins`), which is what `defer` counts, so rhetoric builds hierarchy. Speakers with more will prefer rhetoric, others logic. The same success record decides which are kept; chains of rhetoric and logic are kept as one way.
- **Measured** (seeds 53, 13, 23 at 4096): 52/54/58 elaborated and 26/29/22 woven texts of 183/207/204, longest 12/10/12 lines (mean stays about 4: most texts are never elaborated); rhetoric is .32/.22/.39 of settling attempts; `coalition` settles .82 (seed 53), `tell` alone only .40-.53 but chained with a logic way .9+, `ethos` .64, `pathos` .40 and costly. Which way a village favours by its size shows only weakly at these sample sizes.
- **Not built:** persuasion about things other than a line of a text (an agenda for a law, a leader, a move of the village); rhetoric that changes what a story says to suit a purpose; written fixation, which would let long stories survive weak memory.

### Plots, chunks and memory cost for held texts (native-codex.ts, native-memory.ts)

- **A text is a plot, not a recording.** `CodexLine` keeps the episode (agent, patient, order, class, whether the author's line was a compound or marked) and no wording. Whoever tells it words it from her own known forms, compounds and markers; a hearer learns her forms. A teller who has lost a word has a hole in the story (the episode is skipped). A text told by two people is therefore worded two ways, and a mishearing (`dev.m`) drops a unit of what the hearer learned. Slips in copying now scramble the plot (an episode reversed or two swapped).
- **Held texts cost memory.** Each held text has a trace `text:<id>` in the holder's `mem`, touched when performed or heard again (rehearsal). Cost in slots = ceil(lines / SPAN^level), SPAN = 3 + round(2 x retention) and level = min(1 + floor(3 x retention), floor(log3(1 + rehearsals))): unrehearsed, every episode is a slot; rehearsed, runs of SPAN episodes consolidate, then runs of those. `enforceBudget` ranks words and texts together by activation and drops the weakest until the person is within capacity; an unrehearsed text also fades below the forgetting floor and is lost (a `lapse` life event, shown as "Lost a story"). Elaboration needs room in the teller's memory.
- **Measured.** Old line model with the caps lifted (seed 23, 24,576 contacts): 1,132 texts, 205 elaborated, longest story 14 lines, mean 4.1: per-line memory cost, not the old caps, was the limit. New plot model at 4096 (seeds 53, 13, 23): vocabulary per person 176/208/172 (no crowding), lines per chunk 1.2x (texts are still short and little rehearsed), longest 13/7/9; see the 24,576-contact run below for whether long stories now appear.
- **Not built:** relay performance between tellers, apprentices and training, a hierarchy that exists as its own structure (consolidation is a cost model, not a stored tree), knots as outside memory.

### Know-how held by people, told as lore (native-ecology.ts, native-codex.ts)

- **Skills.** A devised practice (seep, filter, vessel, well, channel, tending, herding...) is now know-how held by people (`skills`, one memory slot each, practising keeps the trace alive). `hasAccess` is true only where the practice was devised **and** someone living at the site knows it; otherwise it lies idle (`idle`). The deviser knows it. It spreads by working alongside someone who knows it (DO_LEARN .05 x (0.5 + flexibility) per contact), by a visitor showing a host (the visitor must know it), and by lore. A practice lost from a site is found again by re-devising or by being shown. Worlds grown before this are migrated on first step (whoever devised it, or the site's residents, know it).
- **Lore.** A person who knows a practice that works at her site may tell how it is done (once per practice per site; `lore` texts, no lines, one slot). A hearer at a site where the practice was devised learns it with chance .5 x (0.5 + 0.5 x credulity + .2 if young); a hearer who knows it keeps it alive; a teller who had let it go may relearn it by telling (.3). Children are told lore and laws at twice the weight. Performance now weights texts by how well the teller knows them (activation), and a teller can let go of the weakest thing she holds to carry a story on.
- **Measured** (seeds 53, 13, 23 at 8192; ablation: practices owned by the site / know-how held, no lore / know-how held plus lore; the numbers are ill, hurts and population over the last 4096 contacts): idle practices at the end 0/0/0 (site), 0/2/0 (hands), 0/0/0 (lore). Only seed 13 with hands-only lost practices and it was the worst of the nine runs (27 alive, mean health .57); the lore run of the same seed had none lost, 39 alive, health .75. Seeds 53 and 23 show no difference. So one seed in three shows lore mattering and it is not conclusive. Why: practices are held by 6-7 people per site on average (hands-on learning at .05 per contact is fast) and few die, so the last knower rarely dies.
- **Not done:** scarcer know-how (a lower DO_LEARN, or learning that needs repeated practice), a larger test across seeds, and lore that carries a practice to a settlement that has not devised it.

### Why stories stayed short, and the first fix (native-codex.ts)

24,576-contact runs (seeds 23 and 13) with the 12-line and 240-text caps lifted and plots replacing recordings: longest story 11 and 10 lines, mean 3.8 and 3.6, about 1,000 texts per world of which about 90% were manuals. Two causes: (1) an elaborated text was a *new* text and hearers kept the old one too, so lineages stayed 5 versions deep and could add at most about 5 lines; (2) an author set down a new manual each time instead of revising her old one, so rehearsal was spread over a thousand near-duplicates. Fix: one text per kind per author; a performer's copy and a hearer's copy of an earlier version are replaced by the version told (hearers as far as they trust the teller).

After the fix (same runs): texts 253 and 176 (was about 1,000), mean story 4.6 and 3.8, longest 14 and 10, lineage depth 6, lines per memory slot 1.4 and 1.5 (was 1.2), vocabulary per person about 330 and 320, late utterance success .90. A gain, but small. Elaboration is still only about 70 and 40 events in 24,576 contacts (a few per thousand), and the longest story is 14 lines, so the rate of elaboration, not the memory cost, is now what limits length. Shared chunks across texts, reusable stock episodes, specialist tellers and memory freed by compressing vocabulary are the next levers (see the discussion of what would help).

## Communal tellings, curation and questioning (native-codex.ts)

A settlement occasionally sits and tells one story in turns (GATHER_CHANCE, more likely after a death or birth there; cooldown per site). The most-held story among the sitters is told (curated ones count double); the sitter with most standing leads. Pooled memory: an episode survives if any teller who holds the story kept it. Each teller may add an episode she herself said and was understood saying (`CodexLine.by`, so wording comes from its contributor), preferring something about the last line. Everyone hears the result through their own lens, so each stores it differently, then a few pairs quarrel over differing readings.

Questions: sitters with a sceptical lens ask about an episode and ask someone else. An answer from someone who saw it (the line's `by`, alive at the site) settles it; "it is told so" does not. If two or more doubt the same episode and their standing outweighs the leader's, the story is told again without it (`challenged`), which also replaces the curated entry. Tradition can therefore be revised by sceptics, not just grown by tellers.

Curation: a communal telling repeated (`told` >= 2) is kept in `w.curated[siteId]` (cap 20), keeper = leader, who gains standing. This ledger is the hook for later recording. Ledgers: `w.gatherings`, `w.curated`.

Measured (24,576 contacts, gatherings on vs off): seed 23 mean story 8.6 vs 4.8 episodes, longest 32 vs 14; seed 13 6.6 vs 4.3, longest 25 vs 14; disputes ×2.5 to ×5.6. Seed 23 vocabulary per person fell (238 vs 337), undiagnosed. Questioning added after that measurement (8,192 contacts: 256 questions, 5 successful challenges). Not yet done: lens-based attention (hunger, grudge) in interpret.

### Inference habits and reasons for breaking rules (native-argument.ts)

A person's habits of inference are read from what she has actually used and how it worked (`habitOf`): evidence (cite, count), authority (defer, ethos), feeling (tell, pathos, coalition). They shape what she asks and what satisfies her when she questions a telling: evidence-minded sceptics ask more and want enough others who hold the episode; authority-minded ones are satisfied by an answerer who outranks them; feeling-minded ones by warmth and their own trust.

When the village law says one way of settling but her own record favours another (rate > 1.2x), she gives a reason (`justify`): precedent (another text she holds reads it the other way), agreement (three or more at the site read it her way), standing (more disputes won than the other), or plea (low mood/security). The other accepts as far as it is a kind of reason they are used to (`habitOf`), less for pleas from sceptics. A kind accepted three times against a rule becomes a standing exception (`Rule.excused`). Each excuse leaves a record. Only village laws about settling disputes are covered so far; order habits and other rules do not yet carry justifications.

Correction: the earlier "256 questions / 5 challenges" in 8,192 contacts came from a bug (a sceptic always asked). Fixed: 8,192 contacts gives about 106 questions, 0 strikes; 24,576 contacts on seed 13 gives 196 questions, 1 strike, laws consulted 165 times, 4 reasons accepted (precedent 2, agreement 2), none yet standing. The earlier "laws never consulted" note was out of date.

## Negation, the first logical operator (native-grammar.ts)

What is present at a site is otherwise fixed, so nothing was ever there one day and missing the next. The one changing thing is the ecology: a growing organism cannot be found where its plants have run out, a grazing one where the grazing has (`goneAt`, thresholds 0.12 / 0.1). People note when they last saw an organism where they live (`seen`). When two who both expect one find it gone, a speaker may name it (`neg` utterance, agent = patient = the organism); without a shared unit the hearer reads absence from what they both see. Understood uses accumulate (`neg.uses`); past NEG_AT (6) the speaker coins a short unit (the closing unit of the gone word) for "not here" and the hearer takes it up. Absence utterances become texts (as myth-like episodes, `CodexLine.neg`), and hearers can take the unit from a text without having said it, so children can learn "not" from stories. No unit is assigned, and a world whose ecology never leaves an organism missing never gets one.

Measured (8,192 contacts): seed 13: 86 absence statements, 71 understood, one unit coined, 19 of 33 living people hold it, 31 texts carry negated episodes; seed 23: none (no expected organism ever gone). Limits of this first slice: a negation here is always true (the speaker sees the absence herself); there is no assertion that can be false, no negation of an act or a relation, and no conjunction, conditional or quantity yet.

### Negation from a failed provision (native-grammar.ts)

The more human source of "not" is a failed expectation between people. Each person keeps a running rate of how often what she went out for came back (`brought`, from `noteProvision` in kinStep: food multiplier >= 0.35 counts), and each bonded partner living with her keeps how much they expect it of her (`expects`). A day she returns with nothing after a run of days she did not marks her (`failedAt`, within FAIL_WINDOW 20 ticks). The partner who counted on it names the food (an organism both know, of a growing or grazing niche at the site) with the same negation machinery (`sayNot`), and is angry: a slight against her (`NativeUtterance.about`), which feeds grievance and affinity. Understood uses build the "not" unit as before. Not yet: dependants (children) complaining, the anger itself being carried in the text line, the provider replying with an excuse, and negation of acts or relations other than "the expected thing is not here".

Measured (8,192 contacts): seed 23 (no ecological absences): 22 complaints, 16 understood, texts with negated episodes 15; seed 13: 125 negations of which 11 complaints. A unit was coined only on seed 13 (3 forms; 21 of 26 living hold one).

## Expectation in the lens (native-expect.ts)

Nothing is taken in bare. Every event is met by what the person expected of it, learned from every earlier occasion (`occasion(w, p, cue, outcome, met)`; error-driven, ALPHA 0.25). An expectation is a cue and what has followed it: `by:<person>>food` (a partner expects what the other brings), `by:<parent>>fed` (a child expects to be fed by its parents, with an inherited prior of 0.7 from the first day), `at:<site>>see:<organism>`. A firm expectation (>= 0.6 after 3 occasions) that is not met is a break (`p.broke`): the thing is remembered harder (salience scaled by the surprise), and the person has something to say "not" about. The lens gains a facet `anticipation` (how decided her expectations are). Negation (native-grammar.ts) now comes only from breaks: a partner or child whose expected food did not come, or a place where an expected organism is not found. This replaces the earlier `seen`, `brought`, `failedAt` and `expects` fields.

Measured (8,192 contacts): about 14 expectations per person; negations 51 (36 understood, 3 units coined, 8 holders) on seed 23 and 26 on seed 13; children missed an expected feeding 184 and 69 times. The mean of the anticipation facet is about 0.8 on both seeds, so it is near the ceiling and does not yet differentiate people much. Conditionals and other operators are meant to grow from this record and are not built.

## What can be rebuilt from the event log (docs/experiments/fold-check.test.ts)

Before a chunk engine that folds a long span into each person's lens, the question is how much person state is determined by what is logged. Replaying the logged utterances in order through the real `learnOrder`/`inheritOrder` arithmetic (8,192 contacts, living people; openness taken from the final lens):

- **Order habits:** error vs live 0.50 (seed 23) and 0.41 (seed 13), against about 0.7 for not replaying at all; the sign of the habit (the thing that decides agent-first or -second) matches in 74% and 80% of person-class pairs. Replay explains most of it but not all.
- **Compounds:** the number of uses matches exactly for only 37% and 20%; live counts are 1.4x to 1.7x the logged successes. The gap is overhearing by children, which is drawn from a stream and never logged.
- **Known words:** 89-92% trace to a contact the person took part in; about 10% came through texts or tellings (the hearing is not logged, only the text).
- **Expectations, canon counters (song/myth/manual), argument records, readings:** not rebuildable. Their inputs (food brought, whether an organism was found, a child's feeding, each hearing of a text, each argument move) are not in any log.

So a fold is exact only for state whose every input is logged. To make the rest foldable the inputs must be logged (one small record per provision outcome, per hearing of a text, per overhearing, per argument), which is cheap and keeps determinism; or the fold has to take the unlogged parts to be a seeded function of (seed, tick, person) it can evaluate again. Texts, gatherings and questioning stay order-dependent either way.

### The input log and the fold (native-log.ts, native-fold.ts)

Update after the first fold check: every step that changes order habits, compound counts, expectations, canon counters and argument records is now written to `w.inputs` as a small record in the order it happened (kinds: u utterance marker, e expectation occasion with runs of met occasions merged into one record with a count, o overhearing, v visitor, x hearing of a text, c compound taught by a text, n canon counter, g argument record, k spoken-of break, b birth). Utterances carry the speaking and hearing rates (`sp`, `hr`). `foldPeople(w)` replays the log through the same arithmetic (`learnOrder`, `inheritOrder`, `update`) and returns each person's rebuilt state.

Result (8,192 contacts, seed 23, 48 living people): compounds (uses and forms) 100% exact, expectations (strength, counts, misses) 100% exact, canon counters 100% exact, argument records 100% exact, spoken-of breaks 100%; order habits 99.7% of person-class pairs exact (2 of 797 differ by 0.005 to 0.03, source not yet found). The fold of the whole world takes about 25 ms. The log is about 1.1 MB per 8,192 contacts (before merging runs it was 3.4 MB). Not folded: markers, the neg unit, known words from texts, readings of texts, the texts themselves, which stay order-dependent.

### Inscribing a span (native-fold.ts `inscribe`)

`inscribe(w, tick)` folds every input up to `tick` into the people (`w.inscribed.people`, the base the remaining log replays onto), drops those records, and keeps the account (`dropped`, `epochs`). `growNativeCivilization` does it automatically once the log passes 30,000 records, keeping the last 2,048 ticks, so the log stays bounded however long a world runs. Folding after inscribing is identical to folding the whole log (tested). This does not make history: the fold rebuilds state from events that were lived step by step; it cannot produce the events. What it removes is the cost of keeping them.

## Telling for a need (native-motive.ts)

A telling is a move in a game, and the game depends on what the teller needs (`needOf`): food (hunger from her store), bond (low security and mood), standing (few disputes won against the others where she lives). A teller with a pressing need (>= 0.15) tells more often (PERFORM_CHANCE x (1 + 2u)) and chooses what to tell by what has won for that need (`telling[need:kind(+c)]`, learned like the argument repertoire). The addressed hearer answers (`respond`): a hungry teller may be given food by a hearer with surplus (up to 0.08, a record `gift:`), more likely if warm toward her, credulous and not sceptical, and with longer stories carrying more weight; a lonely teller may be warmed to (affinity both ways, mood); a low-standing teller may be heard (a counted win). A sceptic who is asked but declines notes it as a dispute: what does she want. Switch: `flags.need` in native-motive.ts.

Measured (8,192 contacts, motive on vs off): performances 1,540 vs 752 on seed 23 and 1,390 vs 767 on seed 13; gifts 142 and 119; wins 17% (food), 13% (standing), 22% (bond) on seed 23. Mean story length 8.2 vs 6.7 (seed 23), 5.1 vs 5.3 (seed 13); longest 25 vs 33 and 16 vs 15. So telling rises a lot and stories do not clearly get longer: mean store at a single tick is noise (it swings between 0.4 and 2.4 in both) and cannot be compared. Not yet: warning (needs a harm event to compare against), delayed wins, care for children as a need.

## Growing old and recurring scenes (native-kinship.ts, native-codex.ts)

**Senescence.** Nobody used to die of age, so a world turned over 3 to 5 generations in 100,000 contacts. Death risk now rises with age (Gompertz, scaled to the world's own childhood: LEARNING_PERIOD 500 ticks is a human's fifteen years, so a tick is about 0.03 years; A = 3e-5, B = 0.085 per year), taken in one draw for the risk accrued since the person was last looked at (`agedTo`). The first generation were already grown when the record began (age 500 to 1,500 ticks at tick 0). Switch: `SENESCENCE.on`. Effect (24,576 contacts, seed 23): 15 to 16 generations instead of 3 to 5; but the population settles at 13 to 23 instead of 48, which is a cost for cultural accumulation and should be looked at.

**Themes** (after Parry and Lord's theme and formula). Scenes that keep following one another in the texts of three or more authors at a settlement become a `Theme` (class A then class B). A teller who holds a text with that pair may add a themed line after any line of class A: it has no fixed words (`th`), costs no memory (not counted in `textCost`) and is worked out again in each telling from things the teller and the story's people know (`realize`; a word learned from it traces to the contact she learned it in). A themed line can itself begin another theme, so chains of scenes grow over performances. Switch: `flags.themes`.

Measured (24,576 contacts, themes on vs off): seed 23: mean told length 17.9 vs 14.3, longest 94 vs 73, memory saving 2.0 vs 1.3; seed 13: 15.9 vs 9.2, longest 74 vs 59. In the longest stories 77% to 86% of the lines are themed. Those lines carry class only: they say a scene of that kind happened, and which things it is about is chosen from what the teller knows. Length is therefore real as told length and thin as content.

## The metanarrative (native-metanarrative.ts)

Read-only. `genealogy(w, textId)` gives a story's line of descent from its first fable (each step named: seed, elaborated, woven, told together, challenged, scene added, copied), the authors and generations it passed through, and what its lines are made of in thirds from beginning to end. `valenceOf` says what was going on at the contact a line comes from: harm (a wound to either party that tick), grievance, displaced (said of what was not there), absence ("not"), scene (a worked-out line), misread / work (whether the contact's word was repeated, and whether work came of it). `metanarrative(w)` takes the longest stories together.

First reading (seed 23, 12,288 contacts, top 20 stories): the longest has 89 told lines (64 held), 21 steps from its seed, 15 authors, 6 generations, 11,700 ticks. Average top story: seed 3.3 lines, then about 7 scenes added, 3.6 told together, 2.3 woven. What the lines are made of: 39% misread contacts, 28% scenes, 9% displaced, 9% absence, 9% coordinated work, 3% harm, 1.5% grievance. Over the world there were 583 wounds, 731 grievances and 287 deeds, but stories are composed from what people said about two things present (naming-game utterances), not from those events: a wound reaches a story only if the same contact happened to carry an utterance. So the stories the engine makes are strings of pairings, not accounts of harm, cause and response, and the cautionary, villain and defence arc cannot form until lines are drawn from life events.

## Story shapes (story-shapes.ts, scripts/story-shapes.ts)

Reads plain text and counts, scene by scene, the four beats a fable is made of: harm, warning, wrong, deed (keyword rules in `RULES`, deliberately crude and readable). `shapeOf` then counts the arcs harm→warning, harm→wrong, harm→wrong→deed within a span of scenes and reports each as a lift over the same scenes shuffled (1 = chance). Public-domain books supply only these target shapes, never content for the world; the engine's own fables are measured with the same arcs (`fableArcs`). `SIZE=5 SPAN=6 bun scripts/story-shapes.ts <dir of .txt> [out.json]`.

First reading (NLTK's Gutenberg set, 18 texts, 5-sentence scenes): warnings are rare in books (1–3% of scenes) and the arc harm→warning occurs above chance in tales and drama (lift 1.3–1.9: Bryant's children's stories, Edgeworth, Chesterton's Father Brown, Macbeth) and near chance in the Bible, Moby Dick and Emma. harm→wrong→deed is at chance almost everywhere: the keyword rules find the three kinds of word everywhere but do not find them in that order. The engine's fables carry a warning in about 79% of cases, far more than any book, so the engine is over-warning or the books are under-marked; the rules cannot say which.

## Fables and guarding (native-codex.ts, native-expect.ts)

A `fable` is a text whose lines are life events told (`CodexLine.fb`): harm (a wound, with its recorded cause: exposure, foul water, the hunt, thirst), warning, wrong (a grievance naming who did it) and deed. Composed by someone with at least two such events in the last 600 ticks including a harm; extended by tellers and at gatherings from their own events; hearing a harm line gives the hearer an expectation `cause>harm`, a wrong line `person>wrong`. `guardOf` lowers the chance of a harm by up to 40% for someone who expects it (from a fable or from a wound she lived; both set the same expectation). `fableArcs` counts harm→warning, harm→wrong and harm→wrong→deed in the codex. Switches: `native-expect flags.guard`, `native-codex flags.fables`.

Measured (6 seeds, 6,144 ticks, guard on, fables off vs on): wounds per 1,000 person-ticks fell 11% on average with fables, with a spread of 31% across seeds, which is not distinguishable from no effect (exposure −17%, hunt −9%, foul water +3%). Lived experience alone lowers harm (seed 13: 2.94 → 2.23). The benefit of telling is unproven at this length.

Analogy (v1, `alikeKey`, `analogiesOf`, `ANALOGY`): two harms told side by side in a fable are taken for alike, and a firm fear of one is carried at 70% strength to the other. Measured on seeds 23, 13 and 5 with it on and off: identical wounds to the decimal, with 79–150 analogies held. This is inert by construction, not a finding against analogy: the edge is formed only in a hearing that already teaches both harms, so the person already guards against both. An analogy can only matter for a cause she has not met or been told, which needs a similarity the fable does not state (shared circumstance, shared kind of person) and more kinds of harm than the four the world has. Left in, switchable (`native-expect flags.analogy`).

## Retelling (retell in native-codex.ts)

A teller tells the story as she holds it, not as it was set down. When she performs a text in which she has lost lines (her `reading` marks them) or finds one she does not like (the wrong done by someone she is fond of, affinity above 0.3; the harm, for someone whose security is below 0.25), she may (about 0.35 times her openness) tell a new version: a lost line is filled with the closest thing she can say about the same things (same entities as the lost line or its neighbours, same class; for a fable, an event of her own of the same kind), or left out; a disliked line is left out. The version records `rev` {gap, dropped, mend}; filled lines carry `inv: 'gap'` and her id; she holds and tells the new version. Metanarrative step `retold`. First reading (seed 23, 4,096 ticks): 85 of 379 texts were retold (62 gaps filled, 84 lines lost, 13 left out as disliked); about 11% of all lines are invented. Switch: `native-codex flags.retell`. Not yet built: invention for the sake of sound (rhyme, alliteration, rhythm from the unit forms of words), and cause attribution when the cause of a harm is not known.

## Experience ledger and word accounts (native-ledger.ts, native-account.ts)

`sense` (called from each contact): everyone at the place of the contact senses what is present there (not what is gone), and the people in the contact also note what was food in the place while they worked and ate and what they worked on. `NativePerson.ledger[ref]` = {n, t0, t1, at (by site), fed, work, ok}. No random draws; derived from the contact stream; not part of the fold. `wordAccount(w, p, ref)` assembles, from her own record only, how and from whom she first had the word (met, told, or passed on from a contact among others), how often the thing was there where she was and where, how often it was food in the place while she worked, what she worked on it for and how it went, how often she has said the word, how many living others have it, the stories she holds it stands in, and what she expects of it; it returns structured fields, a `depth` (how many separate things she can say), and `story` lines (the viewer's English around her own word forms) ready for a clickable view. `vocabularyReport(w)` scores adults: words known, share of what she has been near that has a word, share of known words she has ever said, mean times seen, share of words with depth >= 5, share of the words in her stories that have depth >= 5.

First reading (seed 23, 6,144 ticks, 18 adults): 109 words known on average; only 31% of the things she has been near have a word; 9.5% of known words ever said by her; mean 124 sightings per known word; 34% of words have depth >= 5 and 59% of the words in her stories do. The view for clicking a word is not built.
