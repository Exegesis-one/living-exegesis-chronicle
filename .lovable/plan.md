# Build order: designed in chat, not yet built

The game already has the ink-bloom cradle replay, crafting, settlement tension (Ground/Accord/Meaning), philosophy camps (`theoriesOf`), councils and abiogenesis. Everything below was designed in chat but does not exist yet. The steps are in dependency order: each one feeds real data to the next, so nothing later has to invent it.

## Step 0: Close out the ink-bloom cradle (small)
- Re-run the ink tests and the opening check, then find out why a fresh world sits at "World developing 95%" and never enters.
- Mark the three open ink-cradle roadmap items done or blocked.
- Fix this first: every later step relies on the opening reaching the world.

## Step 1: Crystal ground (`crystal-strata.ts` + StrataLayer)
- Rock is drawn as seeded crystal grains with cleavage fractures, water as continuous flow and pools, and vents as porous chimneys. These replace the bubble mounds.
- Each region gets a measured reading: hardness, porosity, saturation, fluid continuity and biotic turnover.
- Resources are spread unevenly (Pareto skew), so every region splits into a rich core and marginal fringe ground.
- Uses whole-number arithmetic so results are identical everywhere. Tested on seeds 777, 11 and 23.
- Named `crystal-strata.ts` because `strata.ts` already holds building histories.

## Step 2: Cooling hand-off (`primordial-flow.ts`)
- The opening convection cools past solidus and passes its cell boundaries, ridges and hot spots to Step 1 as grain seeds, fractures and vents. There is no cut between them.

## Step 3: Cradle zoom (`cradle-camera.ts` + CradleZoomLayer)
- Four zoom levels on a log scale (planet → region → cradle → pore and back out), cross-fading level of detail. This replaces today's single eased zoom.

## Step 4: Micro-pore abiogenesis (`abiogenesis-pore.ts`)
- The iron-sulfur cavity network is where the existing abiogenesis stages happen. Membranes grow there and the first cell detaches. It reads and visualizes `abiogenesis.ts`; it does not replace it.

## Step 5: Seed conditions for competing theories
- Check at world setup that a world has at least two distinct cradles within contact range, and ground with skew in the target band. Nudge only the choices the hidden telos is already allowed to steer.

## Step 6: Factions and cosmologies (`native-philosophy.ts`)
- Each camp's cosmology (crystal/geometric, flux, vital) is derived from the ground it actually lives on, using Step 1's readings.
- An orthodoxy-versus-subversion state machine tracks standing, piled-up anomalies and a schism threshold. A schism sends a cohort to the fringe through the existing frontier founding.

## Step 7: Inspection verbs
- Take core sample (diorama click → physical fact in Field Notes).
- Audit anomaly (from real crafting failures and tension readings).

## Step 8: Council mediation (`council-mediation.ts`)
- "Bring evidence" in the council folio.
- Four outcomes: concession, checked extremism, synthesis and backfire.
- Three-voice testimony built from measured values. Synthesis unlocks a composite craft outcome and a syncretic belief, recorded as a real ruling.
- Speech never reaches the ledger.

## Still open from earlier roadmap items (after this sequence)
Families and births, home-versus-school divergence, telos-shaped tools and words, an in-world dictionary split screen, and pre-descent planetary calibration.

## Technical notes
- Everything stays pure, deterministic and offline, and every new saved field is optional so old books load.
- Each step ships with its own test file and a rule in the matching AGENTS.md.
- Suggested first build turn: Steps 0 and 1 together.
