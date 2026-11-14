# Agent layer ↔ sapience contract

**Status:** provisional adapter. It reads the agent layer into the frozen vocabulary; it adds no tier, basin or equation and changes no save.

The contract (`civilization-affordance.ts`) describes a *population* by a five-part `SapienceVector`. The agent layer (`native-kinship`, `native-power`, `native-psyche`, `native-temperament`) simulates *individuals* and their events. `native-sapience.ts` reads a site's living people into the vector, so basins, directional relief and contact regimes can describe a played-out group. Nothing flows back: agents do not read the vector.

| Dimension | Read from agent state | Agent mechanism it summarises |
| --- | --- | --- |
| manipulation | 0.6 × mean manipulation locus + 0.4 × mean `craft` | biological hand plus learned craft (Henrich-style copying with error, `learnCraft`) |
| prediction | mean memory locus × attachment steadying | memory trait; secure attachment (Bowlby/Ainsworth) improves copy fidelity |
| communication | share of recent site contacts that succeeded | the contact/episode channel |
| sociality | mean cohesion locus × (1 − ½ ressentiment) | cohesion trait eroded by grievance (Nietzsche) |
| surplus | `SURPLUS_SCALE` × k/(k+1), k = site's mean store ÷ world mean | stores, takings, standing |

## Correspondences worth keeping in view

- **Relief and learning.** `relief(A←B) = Σ max(0, B_d − A_d)(1 − A_d)` is the population-scale form of the agent copy rule: a learner gains what a model has that it lacks, weighted by its own deficit. `learnCraft` is the one-dimension individual form.
- **Atrophy.** The contract's fastest atrophy (manipulation, 4 generations) matches craft loss when too few models survive to copy.
- **Surplus ratchet and obligation** ↔ standing-weighted shares and takings: a patron/client asymmetry should show up as recorded takings.
- **Regimes** (`cargo-cult-client`/`patron`, `symbiosis`, `mirror-indifference`) are the labels takings and teaching asymmetries should eventually be audited against.

## Measured (seeds 1–12, 2025-11)

- Site basins: 27 of 29 `memory-keeper`, 2 `oceanic-resonator`. One species, one ecology: sites differ little.
- Contact regimes between sites: 36 of 46 `mirror-indifference`, 4 patron, 4 client, 2 symbiosis.
- Recorded takings per site pair do **not** track regime (mean 7.4 under mirror-indifference, 6.2 for client, 10.0 for patron; small counts). So taking is not yet explained by sapience asymmetry. Treat as an open question, not a finding.

## Open

- `SURPLUS_SCALE`, the 0.6/0.4 and attachment/grievance blends are posits.
- Phase states and `PhasePressure` are not wired: the agent layer has no latent/primed/ghost populations.
