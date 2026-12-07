# Intent in general (design, 2026-12-07)

Tony: people should get intent from their predispositions plus the lens feature and knots; maybe something else is needed.

## What exists (all read-time or reactive, none drives action by a held goal)
- Predispositions: `native-temperament.ts` loci (harvest, ingestion, mobility, branching, cohesion, sensing, memory, manipulation, flexibility, size) via `express`/`lean`; `native-psyche.ts` attachment, resentment, will.
- Lens: `native-inner.ts` `lensOf` (acuity, retention, credulity, openness, security, reflexivity): how she notices, keeps and frames.
- Knots: `native-knots.ts` the real ties to home, builders, kin, bonds, housemates, local organisms, tellings. Read-time, never saved.
- Felt trouble: `native-felt.ts` `p.ache` makes her want the practice that answers what hurt her, and sets who finds it. This is the one place a drive already steers an act, but only toward listed practices.
- Expectation: `native-expect.ts` cue -> outcome, prediction error, a break remembered harder.
- Pursuits: `native-pursuit.ts` DESCRIBES what she is working at from the record. It reports; it does not cause.

## What is missing: a held, acted-on goal
1. A GOAL RECORD on the person: {referent from her knots (a child, a house, a plant), the quantity she wants moved (the child's contentment, the house's warmth), its source (which predisposition/lens facet/knot gap raised it), strength, started, tries, last outcome}. No list of goal types: the quantity is whatever a knot has a gap in.
2. A GAP, not a need list: a gap is the difference between what her expectations say the referent's quantity should be and what it is (a child that used to be pleased and is not; a store lower than it was). Prediction error already exists; use it.
3. MEANS from her own record: an act is chosen from what she can do (processes she has tried on kinds, tools, practices she holds) because her expectations link it to moving that quantity, with exploration set by flexibility and nerve by security. A new combination is a try, not a recipe.
4. OUTCOME COMPARISON: what came out against what she meant. A match closes the goal. A mismatch is a surprise: it lowers the goal, or, if the outcome matters to her another way (it moves some other knot's quantity), it raises a new goal from the outcome. That is the rubber case: sweet intended, elastic obtained, a new goal formed because the result answers a gap elsewhere.
5. COMMITMENT COST: time on a goal is taken from subsistence work, so persistence is paid for and bounded by ache/hunger; a person with strong predispositions and a secure lens can sustain it longer.
6. A WORLD that answers: acts must be generic operations on things with composition (so a heated sap gives sugar or a polymer according to what it holds), otherwise intent has nothing real to push on.

## Test of success (so it is not a relabelled utility)
- Two people in the same world with different knots/dispositions form different goals with no goal list anywhere.
- Switch off: baked hash unchanged on seeds 7, 11, 23, 31.
- A goal's source is traceable to a recorded knot gap and a recorded predisposition.
- A mismatch outcome sometimes creates a goal nobody had; that is counted, not assumed.

## Order
Goal record and gap from expectations (no act yet, just formation, measured); then means-selection over existing acts (preparation ways, practices); then composition and generic operations; then episodes with witnesses (float) and the telling cascade, which need intent for "why did Galliven get on the raft".

## Step 1 built: goal formation (`native-intent.ts`, switch `INTENT.on`, bake env `INTENT=1`, default off)
A person keeps a running expectation (EMA) of the store, health and mood of her children, parents, bond partner and herself, and of her home's plants and water. A gap that holds for three checks in a row can become a goal; the one with the largest gap x tie x (own harvest locus for herself, cohesion for others) is taken, with chance set by strength (gap, tie, affinity, cohesion/harvest, manipulation, lens acuity). A goal records referent, quantity, gap, strength, tie, locus, lens facet and her security; it closes when the gap is gone (met), the referent dies, or it goes slack (security stretches the slack time). Nothing acts yet. Off: baked hash of seed 7 unchanged (e337b8a6...).
First measurement (seeds 11, 23, 31, 4000-8000 ticks): 235-655 goals formed per world, 3-4 goals per person, 11-12 of 14 possible (tie, quantity) signatures used, median life 160 ticks, 70% closed as met, 6% lapsed, 10% by the referent's death. 80-90% of people hold at least one.
Findings and faults:
- A first version formed goals from passing dips (75% met quickly); fixed by requiring the gap to hold for 3 checks.
- Partners dominate (about half of goals): everyone with a bond has a partner whose store moves, while few have children living. Per-capita by tie is the fair comparison; not yet done.
- Predisposition leverage depends on variance in the world. In seed 11 cohesion has sd 0.006 (almost the same in everyone), so no disposition can show; in seed 23 sd 0.126 and cohesion against the share of goals about others correlates 0.75 (n=27). So disposition does steer goals where people differ, and the founding population's near-constant loci in some worlds are why it does not elsewhere.
- Goals are saved on the person (`goals`, `watch`); the five desires of native-desire.ts (self-regarding, fixed list) are untouched and run alongside.
Next: means (an act chosen because her expectations link it to moving that quantity), then outcomes compared with what she meant.

## Step 2 built: means (switch `INTENT.act`, bake env `INTENTACT=1`, default off)
Once a goal is held, every check the person with open goals takes the strongest and tries one act. Two real acts so far (engine posits): GIVE (move a quarter of her own store to the referent's store, only if the referent is at her place and her store is above 0.15; conserved) and GATHER (one extra forage, half its yield into her own store). Which she tries is the one with the higher learned strength for that quantity and tie (`means`, starts at 0.5, Rescorla-Wagner with rate 0.3) plus noise scaled by her lens openness. One check later she sees whether the referent's quantity rose by more than 0.03 and updates the strength. No act is assigned to a tie or quantity anywhere.
First measurement (seeds 11, 23, 31): the learned strengths come out right in the direction the world's own mechanics dictate. For a child's store: give 0.59-0.72, gather 0.17-0.32. For a partner's store: give 0.33-0.47, gather 0.05-0.26. For her own store: gather 0.14-0.38 (weak, since one forage is a small gain). Success: give 32% of tries, gather 16%. Weak spots: give is rare (75-235 against 427-1153 gathers) because the referent must be present and she needs a surplus; mood and health goals have no act that directly moves them (they move through store), so those links stay near 0.5 with noise; credit is crude (any rise counts, including drift).
Off: seed 7 baked hash unchanged. Next: compare what happened with what she meant; a result that matters to another knot becomes a new goal (the 'surprise' counter is still 0 because nothing yet compares).

## Step 3 built: outcomes compared with what she meant (same switch)
Every check a person's watched quantities (all her ties) are compared with what they were when she tried an act, and what each does by itself between checks (a running drift, kept only over intervals with no act of hers) is subtracted. The act's effect on the quantity she meant is learned as an average change (can be negative: an act can cost), and so is its effect on every other quantity she watches, so she learns what an act does besides what she meant. A rise in another quantity she has an open goal about is counted as an incidental gain; a fall is counted as a cost.
First two attempts were wrong and kept in the record: (1) binary hit/miss with raw change counted drift as effect (store decays, so everything looked like harm: 1650-4815 'harms'); (2) subtracting drift but still binary inflated gather's apparent success on other people's stores (0.33-0.53). Switching to the learned average change gave the signs the world's mechanics dictate (seed 23, store of: child give +0.05 / gather -0.03; self give -0.05 / gather +0.04; partner and parent are small and noisy, partner give came out -0.05 where I expected a gain). Prediction error fell from 0.17 to 0.11 across the run (first third against last third), so she is learning; 129 incidental gains in seed 23.
Limits: effects are small against noise; two acts only, so a surprise can only be a side effect on a quantity she already watches. The case that needs more (a result that is a new kind of thing, sweet attempted, elastic found) requires acts that make things with a composition. That is the next layer: generic operations on kinds, outcomes from composition, and a result that is not in her watched list becoming a new referent and quantity for a new goal.
Off: seed 7 hash unchanged.

## Step 4 started: composition (what working a kind gives)
`organism-phenotype.ts` now gives each compound a `chain` (how readily it links into long chains when worked; u^3, so few compounds do) and each body a `chem.chain` (the strongest chain-former's share, as poison is read; averaging all compounds gave 0.14 for every plant and was dropped). `native-products.ts`: a method (heat, dry, pound, leach, bury) works a kind's variety at a site and gives a product with sweetness (sugar kept by the method, less bitterness and poison), elasticity (chain set by the method, spoiled by sugar), hold (elastic and set holds a liquid) and poison left. What a product does for someone is a property to quantity rule (taste lifts mood, an elastic piece is a plaything for the young and a seal that keeps a store), never a name.
Spread across 11 worlds (plant varieties at each site, 12-21 per world): sweetness is near 0.5 everywhere (0.34-0.69, engine's existing centring); chain differs between worlds far more than within them: median 0.07-0.49. Four of the eight further worlds (5, 9, 13, 37) hold varieties that are both sweet (above 0.4) and chain-forming (above 0.3), and in two (5, 37) six varieties have more chain than sugar: elasticity under heat there is about 0.3, so a rubber-like outcome of trying to make a sweet is possible in about half of worlds and impossible in the rest (chain 0.05-0.26 in seeds 3, 11, 17, 23, 29, 41). The rest depends on whether anyone tries.
