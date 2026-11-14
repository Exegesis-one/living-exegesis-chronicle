# EXEGESIS architecture register

EXEGESIS is a developmental, ecological and civilizational phase-space simulation organized around attractors, surplus boundaries, prosthetic dependency and historical activation. This describes the architectural direction, not a claim that every layer is integrated into the game.

## Status vocabulary

- **Frozen doctrine:** a project contract to preserve until explicitly revised. It is not a claim of independently validated science.
- **Frozen equation:** the canonical mathematical definition used by instrumentation.
- **Provisional:** a mechanism, calibration or predicted distribution still under investigation.
- **Contradicted or unsupported:** record the particular failed claim and its scope; do not silently promote a chat narrative into evidence.

## Frozen doctrine

| Contract | Canonical documentation | Existing implementation |
| --- | --- | --- |
| Developmental basins | [Developmental basins](ontology/developmental-basins.md) | `developmental-modules.ts`, `developmental-routing.ts`, `developmental-telemetry.ts` |
| Ecological strategies | [Ecological strategies](ontology/ecological-strategies.md) | `EcologicalStrategy` |
| Sapience vector and civilizational basins | [Civilization signatures](ontology/civilization-signatures.md) | `SapienceVector`, `CivilizationSignature`, `BASINS` |
| Latent, primed, active and ghost | [Historical phase states](ontology/phase-states.md) | `HistoricalPhasePopulation`, `phasePopulationOf` |
| Boundary and PhasePressure | [Canonical equations](ontology/equations.md), [pressure telemetry](telemetry/phase-pressure.md) | `SURVIVAL_FLOOR`, `phasePressureOf` |

Source modules are under `src/lib/`. These contracts and audits remain offline instrumentation, not an additional saved world or a live-world activation engine. Existing saves and species generation are unchanged.

## Experimental frontier

- [Successor prosthetic search](frontier/prosthetic-substitution.md).
- [Ghost revival and route-severance dynamics](frontier/ghost-revival.md).
- Basin transition topology: no frozen graph of allowable civilizational successors.
- [Activation cascade dynamics](telemetry/activation-cascade.md): reach is not ignition.
- PhasePressure geography: `phase-geography.ts` measures caller-supplied populations; local surplus mappings, hop lengths and survey classification remain posits.

## Contradicted and unsupported claims

| Claim | Status and scope |
| --- | --- |
| Connectivity alone causes activation | Contradicted in the retained Seed 23 artery replay: zero activations despite increased pressure. This is not a universal impossibility theorem. |
| Selection alone sustains developmental diversity | Earlier retained development audits found monoculture; depth-sensitive/crowding alternatives remain distinguishable from the shipped baseline. |
| `0.02` is an ontological boundary between sub-sapient and latent | Unsupported. It is an explicit spatial-survey classification assumption, not a frozen faculty classifier. |
| Six basin centroids, 24% latent worlds and chat decay outcomes are independent scientific confirmations | Unsupported as that level of evidence. Labels and contracts can be frozen without treating illustrative percentages or unretained runs as guarantees. |
| Generation-60 persistence proves permanent autonomy, or retained surplus proves myths/law/infrastructure | Unsupported. A finite energy trace does not establish perpetual maintenance or create historical records. |

## Evidence discipline

Retained audits live under `.lovable/`; their existence establishes what a declared model executed, not what unsimulated institutions naturally did. The retained geography audit can be reproduced by `bun scripts/audit-phase-geography.ts`. The preservation audit can be reproduced by `bun scripts/audit-phase-pressure.ts`. Run a single generated world per process, following existing cache cautions.

Targeted verification: `bunx vitest run src/test/phase-states.test.ts src/test/phase-pressure.test.ts src/test/phase-activation.test.ts src/test/phase-geography.test.ts src/test/civilization-affordance.test.ts src/test/developmental-modules.test.ts`.

No new doctrine for lenses, ideology, anatomy, species rendering or live-game integration is introduced here.