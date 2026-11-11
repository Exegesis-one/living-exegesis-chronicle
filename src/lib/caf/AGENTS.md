# CAF lab: how to run a world trial with Tony

Read this whole file before touching anything in `src/lib/caf/`. It is the working method for
finding out which rules the engine needs, by plotting worlds one piece at a time and recording
what breaks.

## What this is for

EXEGESIS is moving its language and belief off the six source books. A people's sounds, signs,
tools, buildings and beliefs must grow from their own body and world. Nobody knows the full rule
set yet. The lab finds it by trial and error:

1. Read a world's **IAS** (its planetary affordance vector). This stays fixed.
2. Posit a **body** for its people. Check it. Revise only the part that failed.
3. Set an **end-state point**: a rich, specific thing the people might come to do.
4. Plot every **CAF** (cultural atomic framework) one at a time against the world and the body.
5. Record every **fault**: anything shown to be wrong or missing.
6. A fault found in two or more different worlds becomes a rule in code. One found once stays a note.

## Words

- **IAS**: the fixed start of a world. In code, `planetaryAffordanceOf` (six fields, from the world seed).
- **CAF**: a domain that breaks into discrete units which recombine, are copied with changes, and
  leave a traceable history. The sixteen are in `registry.ts`.
- **Atom**: a first unit of a CAF, stated by function, never by Earth material (edge, not flint).
- **Glob**: an institution (religion, economy, courts). A bundle of several CAFs, never a CAF itself.
- **End-state point (telos)**: a posited outcome, checked against the world. A hypothesis, never a guarantee.
- **Worn sequence**: the habitual order a CAF's units are used in. Counts only if repeated use makes
  the next use cheaper AND the use leaves a trace someone else can follow.

## Files

| File | What it holds |
|---|---|
| `registry.ts` | The sixteen CAFs: atoms, how each is inherited, Earth assumptions found in it, where the engine tracks it |
| `world-reading.ts` | What the IAS settles: sight, sound, time, weight or buoyancy, fire, whether things last |
| `telos.ts` | End-state points and the needs each rests on |
| `trial.ts` | `cafTrial(worldSeed, telosId?)` builds the sheet; `renderTrial` prints it; `surveyWorlds` lists many worlds briefly |
| `trial-log.ts` | Every trial run and its faults; `recurringFaults()` says what to build next |
| `../sapient-body.ts`, `../signal-channels.ts`, `../vocal-frame.ts`, `../first-words.ts` | The body, its signal channels, its first syllables, its first words |
| `../english-arrival.ts` | English reached everyone at once, twenty years before the player wakes |
| `src/test/caf-trial.test.ts` | Tests. Run them after every change here |

## Running one trial (do these in order, with Tony)

1. **Pick a world.** Show `surveyWorlds(fromSeed, 20)` and let Tony choose one, or use the seed of a live book (`cafTrialOf(state)`).
2. **Pick or write an end-state point.** Use one from `telos.ts`, or add a new one Tony describes.
   Break his sentence into `needs`. If it needs something the vocabulary lacks, add the need AND its
   check in `checkNeed` (in `trial.ts`) in the same change.
3. **Show the sheet.** `renderTrial(cafTrial(seed, telosId))`. Show it to Tony whole. Do not summarise it.
4. **Walk the CAFs in the sheet's order.** For each one, with Tony:
   - `forced`: does he accept what the world and body force? If not, that is a fault in a reading.
   - `WARNING`: an Earth assumption is broken here. Ask what replaces it in this world.
   - `open`: posit an answer. Then ask what that answer forces in the CAFs already walked. If it
     contradicts one, revise the later posit, never the IAS.
5. **Check the end-state point.** For each `unmet` need, either take the suggested revision, write a
   better one, or drop the point. Never change the IAS to make a point reachable.
6. **Record the trial** as a new entry at the end of `TRIAL_LOG` in `trial-log.ts`: seed, point,
   one-line summary, and every fault. Word a fault exactly as an earlier trial worded it if it is the
   same fault, or it will not be counted as recurring.
7. **Report** `recurringFaults()` to Tony. Anything at two or more worlds is ready to build.

## Turning a recurring fault into code

- A wrong or missing world reading: change `world-reading.ts`. One place only.
- An Earth assumption hiding in a CAF's atoms: add it to that CAF's `assumes` in `registry.ts`, and
  add the warning in `rowFor` (in `trial.ts`). The warning must begin with the assumption in double
  quotes, exactly as written in `assumes`; a test enforces this.
- A missing channel or body part: `signal-channels.ts` or `sapient-body.ts`.
- Then set the fault's `resolution` to `checked` or `widened` in the log and add a `note` saying where.
- Add or extend a test for it. Run the tests.

## Hard rules

- **No AI, server call or randomness at runtime.** Everything here is a pure function of the world
  seed. Same seed, same sheet, always. Never use `Math.random()` or the clock.
- **The lab is wired into no game system.** Do not make dialogue, naming, kinship, portraits or the
  belief web read from `src/lib/caf/` or from the body modules unless Tony explicitly says to wire a
  named piece in. Wiring changes what every existing book generates.
- **Every rule states its reason and its source.** If it comes from scholarship, name the author and
  year in a comment. If it is our own posit, say so in the comment. Never present a posit as research.
- **Start broad, narrow later.** A condition for "humanoid" or "language" must admit bodies and
  channels unlike ours at the outset. It tightens only through the IAS and end-state points.
- **Record faults honestly.** A trial that finds nothing wrong was probably not pushed hard enough.
- **Do not delete or reword old log entries.**

## Decisions waiting on Tony

1. **English and a voiceless body.** A people with no voice cannot speak English aloud. The sheet
   assumes English is held in the body's own channel (signed or by touch) and shown to the player as
   text. The alternative is to allow only bodies that can voice English, which removes most of them.
2. **How the young are born** (one, a litter, a clutch) is not part of the body yet. Kin rules and
   the hatching end-state point both wait on it.
3. **Tool-made signals** (drumming, whistles) are not a channel yet.
4. **Two kinds of people in one world**, and whether they live apart or together, is to be posited
   per world and checked, not fixed by rule. Nothing models it yet.

## Things already noticed about the worlds (not yet acted on)

- Three of the four `fluidDensity` values are dense fluids, so about three worlds in four are
  submerged, buoyant and fireless. That may be more than intended.
- Sight fails in 28 of the 64 combinations of the three fields read (mantle heat alone, or deep
  abyss). Treating every deep-abyss world as lightless may be too strong.
- `proto-language.ts` borrows finished roots from real languages. That is a stand-in to be replaced
  by words coined under the prelinguistic rules.
- Trade names still take nouns from the six books (forms like "jesuser"). Saved trade names are how
  the game recovers what the work is, so replacing them needs its own careful step.
- `first-words.ts` binds voiced first words only. A voiceless people has none yet.

## First job

There is no page for the lab yet. Build one at `/caf-lab` (a new file in `src/routes/`, following
the existing routes): a number field for the world seed, a select for the end-state point
(`TELOS_POINTS`, plus "none"), the sheet from `renderTrial(cafTrial(seed, telosId))` in a `<pre>`,
a list from `surveyWorlds(seed, 20)` whose lines set the seed when clicked, and `recurringFaults()`
as a short table. Read-only. It must not touch any saved book.
