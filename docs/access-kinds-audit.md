# Audit: the sixteen fixed access kinds (native-ecology.ts)

`AccessKind` is a hand-written enum of 16 practices. For each, three things are authored by hand: its NAME, its PRECONDITION (`NEEDS`), and its EFFECT (scattered `hasAccess`/`holds` call sites, about 30 in 8 files). Only discovery timing, spread and loss are causal today.

| kind | precondition (hand-written) | effect (hand-written, where) | physical quantity it really moves |
|---|---|---|---|
| fetch upstream | an upstream site is cleaner | water quality | dirt of the water drunk |
| seep | wet soil, low ground | water quality | dirt (filtered by soil) |
| vessel | a container tool (yield >= 0.2) | stores water through dry spells (regime) | water store |
| filter | an interlaced tool | water quality | dirt |
| well | a separating tool, soil | water quality, steady in drought | dirt, water store |
| channel | separating tool + vessel or well | irrigation +0.15 plants | plant growth limit |
| tending | seeds, much gathering, plants short | plant regrowth | plant stock |
| herding | much hunting, herd short, vessel | herd regrowth | herd stock |
| fire | seen burning twice, a way to carry a coal | preparation, shelter, warmth | edibility, safety |
| carry | separating + interlaced tools | gain x1.15, load, travel +0.2 | load per trip |
| float | container/interlaced tool, surface water | travel +0.5 | reach |
| ride | herding, hunted much, rideable grazer | travel +1.0 | reach |
| tracking | much hunting, sign present | hunt hit chance | detection |
| returning | much hunting | hunt target choice | search cost |
| trapping | hunting costly, a cord tool | passive take | catch per time |
| driving | hunting, group >= 4 | group kill, herd scare | catch per group |

## What the table shows
The 16 names collapse onto about SIX physical operators: (1) cleaner water (fetch upstream, seep, filter, well), (2) store (vessel, well), (3) raise a stock's regrowth (channel, tending, herding), (4) change what a food or place is like to use (fire), (5) extend reach or load (carry, float, ride), (6) raise catch per effort (tracking, returning, trapping, driving). Within each group the members differ in which tool or site state enables them, not in what they do.

## Design for replacement (not yet built)
Replace the enum by an OPERATION found by trial instead of a kind chosen from a list:
1. A person at a site tries an operation: a generic verb (take, keep, pass-through, cut, bind, carry, set, wait) applied to a world quantity the site holds (dirt, water, plants, herd, load, distance) using a tool the civilisation already has (its recorded `process` and `values`).
2. The world's own mechanics (the same update rules already used for dirt, plants, herd, travel) decide what happens; the outcome is whatever those rules give. Nothing says an operation is useful.
3. A practice is whatever an operation that gave a measured gain was repeated into; its name is coined from the language (`word-lineage.ts`), not listed. Spread, loss and teaching stay as they are.
4. The 16 kinds then become labels the Scholar may apply to practices found, not causes.

Cost and risk: effects at ~30 call sites would read the operation's recorded effect instead of a kind name; the eight files that test `hasAccess(..., 'fire')` etc. need the six operator classes as an interface. Default-off switch `PRACTICE.found`; the current path stays untouched and default. Unknown: whether trial-found operations arise at rates close to the hand-listed timing; check by comparing timelines against the 16-kind baseline on the same seeds.

## First step (next)
Build the operator interface and make the 16 kinds data rows on it (behaviour identical, byte-identical baked outcomes), THEN add trial discovery behind the switch. The first step is a pure refactor and must reproduce the baseline exactly before anything emergent is added.

## Baseline for the refactor (2026-12-07)
Bakes are deterministic (seed 7 baked twice, identical hash). Reproduce with `WORLDS_DIR=<dir> REGIME=1 bun scripts/bake-worlds.ts 7` (~18 s) and `... REGIME=1 FERTILE=1 ... 11 23 31`. Hashes of the gzipped worlds before any refactor:
- seed 7: e337b8a6bd85c20c08b75350c7e96726cc20c3b54b293732c05ad71f5e4d0c6b
- seed 11: c25d2d77bcbac8b2d9e208f646b15550dda4cd891f7bf96d620e5a1aa0b1e5f6
- seed 23: 49824a4364da237bd2e7547f45d7449052dbfeed4cab8c7205ea747a93fe881c
- seed 31: 1f9480c4c9a09613f1c6ed85c38b58b83fd6e049e8bfe0ecdc9b28ff17cbc4bb

Finding: an operator is coarser than a kind, so a byte-identical refactor cannot replace `hasAccess(..,'carry')` by "has any reach-load operator" (travel gains differ per kind: carry 0.2, float 0.5, ride 1.0). Each kind needs an effect row {operator, magnitude}; e.g. travelFactor = 1 + sum of held reach-load magnitudes. Water kinds act through different mechanisms in other files (regime store, dirt), so those rows are a larger rewrite.

## Done: effects that are one number now read operator rows (2026-12-07)
`EFFECTS` in native-ecology.ts holds {kind, operator, quantity, magnitude, held} rows for travel (float .5, ride 1.0, carry .2, summed in the old order), gather gain (carry x1.15), irrigation (channel +.15), cold risk (fire x.6) and warmth (fire). `effectSum`, `effectProd` and `hasEffect` read them; 9 call sites in 5 files (ecology, kinship, preparation, appearance, shelter) no longer name a kind for these effects. Baked hashes of seeds 7, 11, 23, 31 are identical to the baseline, and carry, float, ride and channel all occur in those worlds (fire does not, so its rows are covered by the unit test only).
Left on kind names on purpose: water options (each kind a different mechanism on dirt and store), hunting techniques (tracking, returning, trapping, driving change hit chance, targeting and group kills), `storeKeep` (vessel AND tending), herding/tending in appearance and scenery, and the discovery conditions (`NEEDS`). These are mechanisms, not one number; turning them into rows would be a rewrite of the mechanisms, not a refactor.

## Built: reach-and-load practices found by trial (switch `PRACTICE.found`, bake env `PRACTICE=1`, default off)
For carry, float and ride, the hand-written discovery condition is replaced by a measured gain (`reachGain`): drag of a bound pole load (min of separating and interlaced tool yield), buoyancy of a hollow or woven thing on standing water (container or interlaced yield x surface), a grazer's weight against its herd (needs herding first, a rideable grazer). A practice is taken up when the measured gain reaches `MIN` (0.1); the gain is stored on the access record (`Access.mag`) and is the travel strength at that place, and a host shown the practice measures it again at their own place. Formulas and constants are this engine's posits (`DRAG`, `BUOY`, `WEIGHT`). Switch off: baked hash of seed 7 identical to baseline.
First look (seeds 7 and 31, switch on): strengths vary by site and world instead of the constants 0.2/0.5/1.0: carry 0.40-0.46, float 0.52-1.2 (the cap), ride 0.11. Not yet compared: whether timing of discovery and population differ from the listed version across many seeds; names are still the three labels, not coined. Those are the next checks.

Four-seed comparison (REGIME=1 FERTILE=1; seeds 7, 11, 23, 31; listed vs found-by-trial). First reach practice appears at about the same early ticks in both (tick 4-25). Ever-born: 32/57/65/59 listed, 73/51/62/68 found; final pop 3/30/44/6 listed, 4/36/38/17 found. Mixed in direction and from four seeds, so no claim beyond: switching changes outcomes (the strengths feed travel, which feeds everything downstream), and nothing breaks. A real comparison needs 20+ seeds and a measure (e.g. population over time, contacts) chosen before looking.
