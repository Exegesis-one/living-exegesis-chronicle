# C1 cellular specialization: first generational scan

Standalone **toy model**, not verified cellular physics. Two initially identical cells form a colony; each has inherited uptake, transfer and maintenance coefficients. Mutations are seeded, bounded, and unbiased in direction. Colonies reproduce according to net energy yield; no cell is assigned a specialized role. Resource capture, transfer loss and upkeep are explicit model terms, but these coefficients are posits, not experimentally derived chemistry.

Run 300 generations with 64 colonies per generation by default. Record every generation's mean uptake, transfer, within-colony difference and best yield. A difference between cells is only a **candidate pattern**, not proof of functional specialization. Compare zero-mutation controls and multiple independent seeds. Stronger evidence requires sustained divergence, improved task performance under perturbation, lineage persistence and an ablation showing that differentiated cells matter. Do not optimize coefficients after inspecting holdout seeds.

This does not produce real movement or sensing observations for the C1 provenance gate. No result has been run or verified by this document. Targeted test: `npx vitest run src/test/c1-cell-specialization.test.ts`.
