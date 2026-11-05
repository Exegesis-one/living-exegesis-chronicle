## scripts rules
- `audit-reverse-lineage.ts` is instrumentation only: it re-expresses the niche-pressure formula for term ablation and aborts on drift from `functionalProfile()`, so audits never measure a stale copy; it must not feed gameplay.
