## scripts rules
- `audit-reverse-lineage.ts` is instrumentation only: it re-expresses the niche-pressure formula for term ablation and aborts on drift from `functionalProfile()`, so audits never measure a stale copy; it must not feed gameplay.
- `audit-decision-sensitivity.ts` is instrumentation only: it perturbs copies of real state and calls the engine's own decision functions (no re-expressed formulas), writing `.lovable/decision-sensitivity-v1.json`; loop-closure and menu-ceiling bands are labelled as code traces, not measurements.
- `audit-braid-prototype.ts` is instrumentation only: Seed 23, 1000 ticks, writes `.lovable/braid-prototype-audit.json`.
- `audit-phase-geography.ts` is instrumentation only: Seed 23, 1,000 points, labelled surplus-landscape/hop/corridor posits, ignition replayed through `runPreservationAudit`; writes `.lovable/phase-geography-audit.json`.
