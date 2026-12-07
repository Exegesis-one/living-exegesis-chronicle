# Intuition about things (2026-12-07)

Goal (Tony): people look at a specific plant, animal or mineral and come to an idea of what it does, the way breakthroughs about magnets, fuel and the like came. Sometimes the idea comes from an obvious result (wood catches fire); sometimes it comes from something less direct.

## What the world has
- Living kinds: bodies (affordancesOf), chemistry (24 compounds), varieties per site, fibre qualities (FIBRE).
- Non-living: only seven ground layers (soil, clay, sand, gravel, bedrock, ash, orogen) and tile materials (native-shelter materialsAt). They have no hidden properties.
- Learning: native-expect (cue -> outcome, Rescorla-Wagner), native-intent (means per act), native-uses (found by handling), native-musing, native-taste.
- Missing: (1) things with latent properties that can only be seen by an interaction; (2) a per-thing percept (what a person can sense before acting); (3) a way to turn an unexplained event into a belief about a thing.

## Critical note
"Intuition" cannot be a lookup of the true property. Either the person learns it from an event (empirical) or she infers it from a likeness or a coincidence (intuitive), and the second can be wrong. A world where all hunches are right is not intuition; the false ones and their extinction are the test.

## Design
1. Materials (world-made, per world): K mineral kinds, each with latent properties drawn from the world's own physics (mineralPrecipitation tilts them): burns (heat released), edge (hardness), pulls (attracts other materials it shares a flag with: a lodestone and its iron), sheen, density, heat-keeping, colour. A property shows only in an interaction (fire, strike, nearness of another material, wetting). Each material occurs on some ground layers. Never assigned by name.
2. Percept: what a person senses of any thing (living or not) before acting: colour, sheen, weight, texture, smell, where it lies, what lies beside it. The same features for plants, animals and minerals, so a likeness is computable. Perception acuity comes from her lens.
3. Interactions: events in which a thing and something else meet (thing in fire, thing struck against thing, two things near, thing eaten, thing worn). Each has an observable outcome (a flame, a flake, a pull, a taste, a warmth). Every interaction anyone causes or sees produces an outcome record: (percept of thing, interaction, outcome, tick).
4. Hunch: a belief tied to a percept pattern: "things like this, in this interaction, give this outcome", with a strength. Formed three ways:
   a. Empirical: the same percept and interaction followed by the same outcome (RW update). Obvious ones come this way quickly.
   b. Analogy: a new thing whose percept is near a thing with a firm hunch inherits it, weaker, by similarity.
   c. Attribution: an unexplained outcome (an event with no firm cause) is credited to the most salient percept feature present, by chance; it is tested whenever the situation recurs; unconfirmed hunches fade, confirmed ones strengthen.
5. Acting on hunches: a hunch for a goal quantity makes a candidate act (try it near the fire, put the two together) in the intent machinery; trying is how a hunch is confirmed or dropped.
6. Telling: a confirmed hunch is told like any tale (native-tales) and others acquire it by being told or seeing the trial.

## Test of success (before any claim)
- Obvious route: in most worlds, something burnable is learned as fuel by many people without being told.
- Unobvious route: in some worlds a property that no common interaction shows (a pull) is found by someone, not in all.
- False hunches arise (attribution) and most die.
- Hunch generalisation: on unseen things hunches formed by analogy are right more often than chance, and not always.
- Everything behind default-off switches; baselines unchanged when off.

## Steps
1. Materials layer and a per-world audit (variety, latent property spread, where they lie). No people.
2. Percept and interaction records; empirical hunches (fuel, edge).
3. Analogy.
4. Attribution and testing.
5. Acting on hunches in intent; telling.

## Step 1 done: materials (native-materials.ts, scripts/audit-materials.ts)
12 materials per world from the seed, tilted by mineral chemistry (silica: harder edges; ferrous: more pole and pullable; brine: less that burns). Each has a percept (hue, sheen, density, grain) and latent properties (burns, edge, keeps, pole, pullable), and lies on one or two ground layers. Pole/pullable properties correlate with sheen and density only loosely, so a look is a hint.
Seeds 1-30: fuel-like (burns > 0.4) in 29 of 30 worlds (0-6), hard-edged (edge > 0.6) 0-6, a pole and a pullable present together in 8 of 30. Nothing reads materials yet (MATERIALS.on false).
