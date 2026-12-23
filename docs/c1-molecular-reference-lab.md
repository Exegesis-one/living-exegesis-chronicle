# R0.2 Molecular reference laboratory (experimental)

Purpose: begin the transition from toy point-particle interactions to literature-grounded molecular models without manufacturing chemistry or replication.

## Evidence sources to curate
- NIST CCCBDB: https://<scrubbed-url-domain> (experimental/calculated molecular geometries, dipoles and related properties). Select exact species and record before entering a measurement.
- Open Force Field datasets: https://<scrubbed-url-domain>/data/ (quantum chemistry and condensed-phase benchmarks). Preserve model version and applicability.

No numerical molecular data are imported yet. The tests use explicitly synthetic fixtures, not measurements. A source URL alone does not validate a number; require a precise record, unit, conditions and uncertainty when reported. No chemical reactions or solvent behavior are implemented by this scaffold.

## First validation gate
1. Curate a small, independently checked set of water and simple-solute molecular properties with precise record provenance.
2. Supply predictions from an independently implemented or published force-field model; do not tune against holdout values.
3. Compare units, residuals and uncertainty; report missing predictions and limits.
4. Only then test aqueous molecular association and residence times against independent benchmarks, using matched controls and deterministic seeds.
5. Do not label persistent proximity a bond, catalysis, or template-directed replication.

This is isolated from the game and does not change `c1-particle-lab.ts`. Tests are authored but not claimed executed.
