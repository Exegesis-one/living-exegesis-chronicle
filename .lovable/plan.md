# Test the design before building it

Before writing any of the new systems, run checks against real generated worlds (seeds 777, 11, 23 and a survey of about 40 more) to see whether each design idea holds up. Each check produces a clear result: holds, fails, or needs revising. Nothing is added to the game yet. The checks are throwaway probe scripts plus the existing tests.

## What gets tested, in build order

0. **Opening reaches the world.** Run the ink and opening tests, and time a fresh world from start to entry. If it stalls at 95%, find out where. If this fails, every later step is blocked.
1. **Crystal ground is possible from what exists.** Do the terrain cells, PAV and geology already hold enough to derive hardness, porosity, saturation and flow per region without inventing values? Does a seeded grain layout come out identical every time?
2. **Uneven resources.** Measure how unevenly real worlds already spread their resources (Gini) per region. How many land in the 0.55–0.75 band? Does every region split into a core and a fringe?
3. **Cooling hand-off.** Does `primordial-flow.ts` have real cell boundaries and hot spots at the moment the land settles, which could serve as grain seeds and vents?
4. **Cradle zoom.** Is the cradle the ink replay picks stable, and does it sit on porous or vent ground the pore view could zoom into? Does a log-scale camera path hold a steady pace? This is checked numerically.
5. **Pore abiogenesis.** Do `abiogenesis.ts`'s recorded stages give enough events to drive a pore view without making any up?
6. **Conditions for competing theories.** Across the survey: how many worlds have two or more different cradles within contact range? How many already produce rival camps (`theoriesOf`)? Do camps differ along the ground they live on (crystal, flow, living)?
7. **Factions.** Do real camps show a majority/minority split in standing, and are there enough recorded anomalies (crafting failures, strained tension) for a schism threshold to ever be reached?
8. **Council mediation.** For each of the four outcomes (concession, checked, synthesis, backfire), is there at least one real world where real citations exist to trigger it? Report the worlds where none can be triggered without inventing evidence.

## What you get back
A results table: each idea, the worlds that support it, the worlds that break it, and a suggested revision. Repeated breaks across worlds are recorded as faults, using the CAF lab's two-or-more-worlds rule. After that we decide what to build.

## Technical notes
- Probes run under /tmp with bun, read only, and never save to any book.
- A fault found in at least two worlds goes into the CAF trial log, but only if you want it recorded.
