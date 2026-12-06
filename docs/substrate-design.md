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
