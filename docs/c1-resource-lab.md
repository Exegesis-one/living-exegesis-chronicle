# C1: Emergent strategic resource acquisition (isolated baseline)

Status: **experimental posit, not a validated biological mechanism**. This module is not connected to the planet, organism lineage, CAF, NPCs, world baking, or gameplay.

## Question
Can explicit resource state and repeated organism interactions support behavior beyond a static trophic fitness score?

## Current rules
A single one-dimensional organism has position, energy, locomotion speed, sensing radius and energy capacity. Patches have locations and finite food. Each tick the organism senses currently reachable patches, approaches the nearest one, pays movement energy, and transfers food on arrival. No probability of success is assigned. This is a deliberately minimal *reactive* baseline, not physical particle dynamics or a claim of strategic learning.

## Conservation and observation
`c1Audit` reports food transfer error and energy accounting error, plus movement and acquisition. A fixed initial state replays deterministically. The evaluator never changes agent actions. No new food enters the closed baseline.

## Explicit failure boundary
The agent has no memory of previous patches, no predictive model, no competition, no reproduction, and no biological lineage input. It cannot demonstrate learned strategy. Its current ceiling is **reactive resource acquisition**, even if food is acquired successfully.

## Next controlled experiment
First connect *read-only* biological traits and planetary resource constraints, preserving source IDs and rejecting unsupported mappings. Then compare identical initial states under static, variable and competing resources. Only after establishing failure should a single general-purpose persistent-state heuristic be introduced, with matched controls, independent holdout seeds, and replay checks. Do not modify existing trophic fitness or game systems to improve this baseline.

Run targeted tests with `npx vitest run src/test/c1-resource-lab.test.ts` in a configured checkout. No runtime result is claimed by this document.
