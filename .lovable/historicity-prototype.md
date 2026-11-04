# Historical physics prototype — calibration v1

## Scope

Implemented an opt-in browser-safe TypeScript laboratory, not an additional gameplay simulation. Saved books, NPC knowledge, ledger facts, Scholar UI and active-time performance are unchanged. Synthetic environments supply explicit observations, claims, agents, contacts, capabilities, resources and decay. There is no AI runtime or server call.

- `verification.ts`: eight alternative protocols, eight general claim kinds, capability absence, recurring pressure/amplification, exploitation discovery/access/payoff, repeated exploitation, delayed repair, scale limits, retirement and differential evidence/explanation decay. Forms retain immutable origin and parent pointers; episodes snapshot decisions.
- `historicity.ts`: read-only multidimensional profiles. Functional/protocol changes count toward depth; copies do not. Regime thresholds are provisional versioned calibration values, not validated historical constants.
- `lineage-homology.ts`: observable geometry and operations without labels or hidden ancestry. Matches suggest protocol similarity, never prove common descent; convergent invention remains possible.
- `verification-benchmark.ts`: deterministic synthetic worlds and a declared fictional Keld-Margin stimulus reference. The reference is newly encoded from the discussed collapse outline, not an imported canonical historical dataset.

## Executed results

100 seeds `historicity-v1:0` through `historicity-v1:99`, same generator/configuration for every seed. Checkpoints: 60, 400, 500, 1000, 1200 and 2000 active laboratory years. No seed receives a target regime.

| Year | Static/low-depth | Palimpsest | Opaque ruin | Mixed | Mean depth | Mean recoverability | Mean yield |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 60 | 92 | 1 | 0 | 7 | 0.646 | 0.239 | 0.297 |
| 400 | 68 | 3 | 11 | 18 | 1.296 | 0.206 | 0.382 |
| 500 | 62 | 2 | 16 | 20 | 1.426 | 0.168 | 0.361 |
| 1000 | 51 | 2 | 35 | 12 | 2.297 | 0.128 | 0.509 |
| 1200 | 46 | 1 | 39 | 14 | 2.881 | 0.144 | 0.611 |
| 2000 | 40 | 3 | 49 | 8 | 4.512 | 0.143 | 0.916 |

At 2000 years, ten worlds had never established a form; capability/affordability failures are retained rather than filled with content. Thirty-one seeds lost yield between 500 and 2000 years, but aggregate yield rose. **The predicted inverted-U has NOT been validated.** Few palimpsests appear under this calibration; transitions and recoverability need further assessment rather than tuning to make the table look right. `static_equilibrium` currently means low measured functional depth, not absence of ordinary pressures or timeless civilization.

Keld-Margin (declared reference): Year 400 depth 10.235, recoverability 0.491, yield 5.026, fossil share 0.632; classified fertile palimpsest. Executed 103 exploit episodes, 11 captures, 63 repairs and five affected-form records of the single declared Year 260 disturbance. These results calibrate the supplied scenario, not historical plausibility.

The first execution exposed scale churn: an overloaded protocol could switch to an equally undersized alternative every year. Corrected selection requires strictly greater capacity for scale-only repair, with a permanent regression test. Another defect prevented repeated exploitation when no repair was available; repeated exploitation now permits capture and repair waits until a later year rather than responding omnisciently within the exploitation turn.

## Verification and limitations

- 18 new focused tests plus 31 batch/existing-culture tests passed (49 total).
- The batch test covers 100 seeds at 500/1000/2000 and checks finite diagnostics and complete parent pointers, without asserting desired regime counts.
- Preview build reports OK after the final source edits.
- Blind comparison succeeds on a hand-specified complementary fracture plus matching procedure; this is not a field-tested archaeology interface or independent cross-ecology homology validation.
- Recoverability presently projects the protocol's surviving geometry/operation vocabulary. It does not model excavation, measurement error, actual Scholar observations, semantic translation or linguistic trade-route drift. The linguistic evidence channel decays but is not yet used to infer homology.
- Entropy is a normalized protocol distribution; the entropy–fragility correlation has not been experimentally tested. Institutions/biological pressure sources are synthetic inputs, not simulated new diseases or live demographic feedback.
- Parent pointers retain all laboratory genealogy; repeated transitions can still inflate depth relative to distinct functional innovations. Productivity separately exposes repeat elaboration, but this is an unresolved modeling risk, not proof of historical generation.
- Full game regression suite, 100 live `beginAmnesiac` demographic worlds, Scholar gameplay and saved-world wiring were not run/built.

## Reproduction

```sh
bun scripts/benchmark-historicity.ts --seeds=100
bunx vitest run src/test/verification.test.ts src/test/historicity.test.ts src/test/historicity-batch.test.ts
```

Raw final benchmark profiles are retained beside this report as `historicity-benchmark-v1.json`. No fictional scores from prior chat batches are treated as measured evidence.