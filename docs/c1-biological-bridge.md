# C1 biological bridge: provenance gate, not a fabricated derivation

The existing `organism-lineage.ts` outputs environmental optima and population fitness, not measured movement speed, sensory radius, or storage capacity for a particular individual. It would be incorrect to convert those scores into a locomotor apparatus by an arbitrary scaling formula.

`c1-biological-adapter.ts` therefore accepts **only externally supplied, individually identified observations** of those capabilities. Each must carry world seed, lineage ID, observation ID and mechanism; absent evidence produces a named failure. It checks consistent world and lineage provenance. This is a schema and validation boundary, not proof that the observations exist or are authentic. It does not query the biological simulator, validate an observation archive, or wire anything into the game.

Next research task: identify or implement genuine lower-level locomotion, sensing, and energy-storage experiments, with event receipts, before using this adapter to initialize an evolved organism. Continue to keep the target of strategic acquisition provisional. Tests use synthetic fixtures to exercise the gate, not to claim evolutionary emergence.
