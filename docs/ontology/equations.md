# Canonical frozen equations

This is the single mathematical reference. Implementations are named below; other documents link here rather than define alternative formulas. Frozen means project definition, not a measured law of nature.

## Civilizational activation boundary

\[
S_* = 0.04
\]

A capability-established population is energy-active at or above the boundary. Below it, capability-established populations remain latent (possibly primed or ghost). Surplus alone does not classify faculties. Canonical code constant: `SURVIVAL_FLOOR` in `civilization-affordance.ts`; consumers import it rather than tune local copies.

## Latent activation potential and world pressure

\[
\Delta S_i = S_* - S_i,\qquad P_i = \exp(-k\Delta S_i)
\]

\[
\mathrm{WorldPhasePressure}=\sum_{i\in L}P_i
=\mathrm{PassivePressure}+\mathrm{PrimedPressure}
\]

Here \(L\) contains every capability-established population below the boundary, including primed and ghost refinements. Partition it disjointly into populations with recorded surplus-enabling priming gains and those without; sum each partition once. Active and sub-sapient populations contribute zero. No ghost is counted twice.

\[
\mathrm{PrimedRatio}=\frac{\mathrm{PrimedPressure}}{\mathrm{WorldPhasePressure}}
\]

Use zero for the ratio when total pressure is zero. Pressure is extensive, not a probability or civilization count; report count and mean separately. \(k>0\) is a sensitivity parameter, with provisional default `100`, not a frozen physical constant. Negative net surplus is allowed. Implementation: `activationPotential` and `phasePressureOf` in `phase-pressure.ts`.

## Directional contact relief

\[
R(A\leftarrow B)=\sum_{d\in D}\max(0,B_d-A_d)(1-A_d)
\]

\(D\) is the five sapience dimensions in their canonical order. It measures what A lacks that B offers, weighted by A's deficit. Reverse the operands for relief offered; do not presume symmetry. Implementation: `relief` in `civilization-affordance.ts`. Relief does not itself transfer goods, grant authority, form a route or enact an institution. Contact-regime cutoffs are not part of this frozen equation.

Storage/flow decay, institutional overhead, revival timing, basin transition probabilities and geographic surplus adjustments are **not** frozen equations.