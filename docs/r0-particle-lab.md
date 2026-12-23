# R0: force-based particle association

An isolated, **uncalibrated toy force model** for the EXEGESIS emergence ladder. It does not use the cultural `atomic.ts` engine and does not change `abiogenesis.ts`, existing laboratories, or gameplay.

Inputs: particles with mass, charge, position, velocity; periodic 2D boundary; softened Coulomb interactions and a generic short-range effective potential. Motion uses velocity Verlet. No bonds, molecule labels, solvent molecules, chemical reactions, or replication are programmed. Charge and pair-potential coefficients are posits, not computed from quantum mechanics. The background is **not yet aqueous**; claiming it is would be false.

`runParticles` measures close-pair frames and numerical energy drift. Proximity is **not** proof of bonding or a chemical reaction. The force field has no electronic structure and cannot currently make or break covalent bonds. The periodic minimum-image force may not be globally smooth at half-box separation. Validate timestep convergence and energy drift before interpreting trajectories.

Next ladder steps: (1) measure persistent pair residence times versus shuffled-charge and zero-attraction controls; (2) check stable clusters across seeds and step sizes; (3) introduce a justified explicit or effective water model; (4) only then investigate geometry-dependent reaction pathways. Never promote a transient close pair into a molecule by fiat.

Targeted tests: `npx vitest run src/test/c1-particle-lab.test.ts`. No claim of completed simulation or physical validation is made here.
