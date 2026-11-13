# Council testimony grounded in field evidence

## Goal
When the Scholar brings evidence to a council or a native dispute, the hearing reads like a real argument over measured ground: the Scholar cites what was actually sampled, each side answers in its own voice, and the result changes the settlement in a way you can see. The four outcomes are concession, checked extremism, synthesis and backfire.

## Ground rules (from existing project rules)
- Every number in a testimony comes from something the world actually holds: a terrain cell, a crafting attempt, a recorded failure. Nothing like "4 of 12 blades shattered" is invented. When nothing has been recorded, the citation does not exist and the player cannot pick it.
- What residents say stays in the conversation archive. Only the ruling itself, and any synthesis axiom it unlocks, reaches the ledger. This is the same fence councils use now.
- Factions are the real camps from `theoriesOf` in native-philosophy (the people who hold each cause). "Orthodox" means the camp with more holders or higher standing. "Subversive" means the minority camp. No faction is made up.
- Fully offline and deterministic, with no AI.

## What gets built
1. **Field citations.** Two kinds, both gathered from real state:
   - Physical facts: a sample of a site's ground. This uses the hardness, moisture, flow and porosity readings from the terrain or strata the diorama already shows.
   - Predictive anomalies: failed crafting attempts (slurry/slag) and steady/strained/breaking readings that contradict a camp's stated cause.
   Taking a sample in the diorama saves the citation to Field Notes.
2. **Matching the citations to the hearing.**
   - Concession: a fact plus an anomaly that both contradict the majority camp's cause.
   - Checked: they contradict the minority camp's cause.
   - Synthesis: facts that support both camps, plus a crafted piece that uses materials from both camps' ground.
   - Backfire: the citations don't bear on the referent being disputed.
3. **Testimony templates.** The Scholar's line, the majority camp's answer and the minority camp's answer, filled with the measured values. Each camp speaks in its own words through the existing gloss and naming system.
4. **Effects.** The tension change feeds the existing Accord indicator. The rigidity change is how firmly the majority camp holds its view, stored on the dispute record. Synthesis unlocks a composite craft outcome and records a syncretic belief as a real ledger ruling.
5. **Interface.** In the council folio, a "Bring evidence" step lets you choose up to two citations and optionally a crafted piece. The folio then shows all three voices and the outcome.

## Technical details
- Name collision: `src/lib/strata.ts` already exists and holds building epochs. The planned Voronoi ground module will be `src/lib/crystal-strata.ts`. Citations read from it if it has been built, and otherwise fall back to the terrain/PAV fields `ink-ecology` and `crafting-engine` already use.
- New pure module `src/lib/council-mediation.ts` with `FieldCitation`, `collectCitations(world, site)`, `evaluateCouncilTestimony(world, dispute, citations, artifact?)` and `CouncilTestimonyResult`. It adds an `evidence` move to `council.ts`'s `PlayerMove` but leaves the existing rounds unchanged.
- Old saves load without changes because every new field is optional.
- Tests in `src/test/council-mediation.test.ts`: each of the four outcomes from real seed 777/11/23 states, no citation offered when no recorded anomaly exists, speech never written to the ledger, and the same inputs always giving the same result.
- Record the new module's rule in `src/lib/AGENTS.md`.

## Out of scope for this step
Camera octaves, micro-pore abiogenesis and the Rayleigh–Bénard hand-off are separate plans.
