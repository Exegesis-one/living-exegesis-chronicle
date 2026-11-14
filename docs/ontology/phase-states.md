# Historical phase states

**Status:** frozen project ontology; transitions and maintenance laws remain experimental.

The states are not a mandatory linear progression. Primed and ghost describe history/retention as well as current surplus; neither is inferred from an arbitrary energy band.

| State | Contract |
| --- | --- |
| Sub-sapient | Relevant cumulative-culture faculties are not established. Surplus alone cannot uplift it. |
| Latent | Faculties already exist; net surplus is below `0.04`. No education is required merely to cross the energy boundary. |
| Primed | Latent with recorded retained or maintained surplus-enabling gains. Contact proximity alone does not establish priming. No extra numeric threshold. |
| Active | Capability is established and net surplus is at least `0.04`. This is not proof of any particular institution. |
| Ghost | Former activation is recorded, current surplus is below `0.04`, and historical structure survives. Residue does not automatically mean energetic priming. |

## Explicit contracts

`src/lib/phase-states.ts` exports `HistoricalPhaseState` and discriminated `HistoricalPhasePopulation` interfaces. Primed requires `primingEvidenceIds`; ghost requires both `activationEvidenceIds` and `residueEvidenceIds`, and can additionally carry `primingEvidenceIds`. Evidence identifiers must refer to actual caller-held records. Validation checks identities, not the truth or existence of records in another store; callers are responsible for resolving them.

`phasePopulationOf` validates the energy boundary and adapts primed/ghost to the existing latent pressure domain. It never writes history, increases faculties, assigns a basin, or infers state from surplus alone. Ghosts with useful energetic gains contribute primed pressure; other ghosts contribute passive pressure without losing their historical distinction.

The origin vocabulary remains primary emergence, activation, transformation and revival. A supplied history must distinguish first ignition from reactivation. Current preservation replay records activation/revival only; it is not a general origin generator.

Institutional traps are a provisional trajectory diagnostic (net surplus below the pre-contact baseline), not a sixth frozen state. Ghost status does not assert that myths, roads or law exist unless their separate records survive.