# Substrate layer (design, not built)

Why: the tree-of-life search treats light, vents, supply, patchiness, disturbance, mutation, gene transfer, oxygen sink and dispersal as independent dials. In a physical world they are not: they share causes and limits. Conditions found "necessary" may be combinations that cannot occur together. And the human-scale skills (wells, vessels, fire, channels...) are a hand-written list of 16 kinds; materials with properties would let them be found.

## The ladder below LUCA (each rung: a measurable pass test, a search for conditions, half steps where a hop is too wide)
1. Planet and geochemistry: energy sources, redox gradients, minerals, wet/dry cycles.
2. Small organic molecules that accumulate under those conditions.
3. Self-sustaining reaction sets (autocatalytic closure).
4. Compartments that keep a set together (membranes, mineral pores).
5. Heredity: copies that carry variation.
6. LUCA, the start of src/lib/tree-of-life.ts.

Scope: coarse artificial chemistry (a few abstract species, reactions with energy cost and catalysis), not a claim about how Earth did it.

## Interface upward (what the substrate must hand to the tree of life and the human-scale world)
- Energy: light, vent chemistry, redox gradients, each with level, variability and spatial pattern (replaces env.light, env.vent, env.patch, env.seasonAmp, env.disturb).
- Material supply: rate and kind of building matter (env.supply) and recycling.
- Oxygen potential: how much can accumulate, and its sinks (env.oxSink).
- Materials with properties: what burns, hardens, melts, dissolves, floats; where it is found (for tools and infrastructure to be discovered, not listed).
- Constraints between them: combinations that cannot co-occur are excluded from the search space.

## Rule
Scaffold conditions, never outcomes. A rung is accepted only when a full run from the bottom reaches it with nothing carried over.

## Order
1. Finish eukaryote -> multicellular (running).
2. Specify and build the smallest chemistry whose output is the interface above.
3. Re-run the tree-of-life search over substrates, not over free dials.
4. Take the human-scale world's materials and energy from the same substrate.

## Built: rung 3, self-sustaining reaction sets (src/lib/substrate-chem.ts, scripts/chem-raf.ts)
Abstract polymer chemistry (binary strings up to length N, ligation and cleavage), random catalysis, food = strings of length <= 2. `maxRAF` finds the maximal reflexively autocatalytic food-generated set. Check (N=7, 12 chemistries per row): catalysis 0.0016 -> RAF in 3/12 (size 1); 0.003 -> 7/12 (size 3); 0.005 -> 9/12 (size 414); 0.008 -> 11/12 (1018); 0.02 -> 12/12 (2553). The jump from trivial to hundreds of reactions at about one catalyst per reaction matches the known threshold behaviour, so the code is trustworthy as a base.
Next: what makes catalysis that dense (surfaces, minerals, energy coupling) and what keeps a set together (compartments), as conditions rather than assumptions.

## Built: rungs 4-5, compartment and compositional heredity (src/lib/substrate-gard.ts, scripts/chem-gard.ts)
A graded-autocatalysis assembly (Segre, Ben-Eli, Lancet 2000, reduced): 30 molecule types, sparse lognormal catalysis matrix, an assembly that takes up types at a rate raised by what it already holds, splits at twice its starting size and passes a binomial half to the daughter. Nothing says any composition is better. 6 random chemistries x 6 starts x 20 splits per catalysis scale:

| catalysis scale | mean attractors | chemistries with 2+ | daughter stays on parent's composition | unrelated pairs |
|---|---|---|---|---|
| 1 | 2.5 | 6/6 | 0.35 | 0.00 |
| 3 | 2.0 | 3/6 | 0.54 | 0.02 |
| 10 | 2.0 | 5/6 | 0.70 | 0.04 |
| 30 | 2.3 | 6/6 | 0.78 | 0.05 |

Compartment: passed (the set persists across splits). Heredity: partly. Daughters resemble parents far above chance (0.78 vs 0.05) and a chemistry has about two distinct attractor compositions, so there is heritable variation. But the growth-time gap between attractors is only 1.06-1.09x: differential fitness is weak, so selection among them would be slow. This matches the published critique of composition-based heredity (Vasas, Szathmary, Santos 2010: such networks have little evolvability). The 0.9 cosine criterion and the sampling noise at 60 molecules are my choices. The seed-level catalysis density needed (scale 10+) is much stronger than the RAF threshold, so the two chemistries have not yet been joined: next, whether the maximal RAF of the polymer chemistry supports a GARD-like composome.
