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
- **Glob**: something that arises from several CAFs pressing on each other (religion, exchange, law,
  war). It is not an atom, but it is NOT causally detached either: once it exists it acts back on the
  CAFs it came from, and on others. The ten are in `GLOBS` in `registry.ts`, each with `madeOf` and
  `feedsBack`. If a trial shows that one of the sixteen CAFs is really made of others, move it to
  `GLOBS`; if a glob turns out to have atoms of its own, move it to `CAFS`. Record either as a fault.
- **End-state point (telos)**: a posited outcome, checked against the world. A hypothesis, never a guarantee.
- **Worn sequence**: the habitual order a CAF's units are used in. Counts only if repeated use makes
  the next use cheaper AND the use leaves a trace someone else can follow.

## Files

| File | What it holds |
|---|---|
| `registry.ts` | The sixteen CAFs (atoms, how each is inherited, Earth assumptions found in it, where the engine tracks it) and the ten globs (what each is made of, what it acts back on) |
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
5. **Walk the globs**, after every CAF has been walked. For each one: does this people have it yet,
   and which CAF events caused it? Then follow each `acts back on` line and ask what it changed
   there. If that change contradicts a posit made in step 4, revise the posit. A feedback that
   reaches `genes` matters most: it is how a custom ends up changing the body over generations
   (dairying and milk tolerance is the one case already in the engine). `STRAINED` means a CAF the
   glob is made of already breaks an Earth assumption here, so the glob cannot look as it does on Earth.
6. **Check the end-state point.** For each `unmet` need, either take the suggested revision, write a
   better one, or drop the point. Never change the IAS to make a point reachable.
7. **Record the trial** as a new entry at the end of `TRIAL_LOG` in `trial-log.ts`: seed, point,
   one-line summary, and every fault. Word a fault exactly as an earlier trial worded it if it is the
   same fault, or it will not be counted as recurring.
8. **Report** `recurringFaults()` to Tony. Anything at two or more worlds is ready to build.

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
2. **How the young are born** (one, a litter, a clutch) is now a free attribute (`../free-attributes.ts`, printed on the sheet): a telos point may suggest it, the history may refuse it. It is still not part of the body or read by `first-words.ts`; kin rules wait on it.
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
- `STRAINED` fires for almost every glob in almost every world (1,600 to 2,000 of 2,000 worlds
  sampled), because most worlds break at least one Earth assumption. As built it says little; it
  needs to say WHICH assumption and what replaces it before it is useful.
- The `feedsBack` lists are a first map written without trials behind them. Expect to correct them.

- About one world in five (55 of 300 sampled) has touch as its only carrying channel, so nothing the people make can cross a distance. Either that is right for those worlds, or the dark/soundless readings in `world-reading.ts` are too strong.
- `phoneme-lineage.ts` (see `../AGENTS.md`) is the first domain grown by descent. Run it from a trial: `phonemeLineage(seed, body, pav, body.channels, telosId)`.

## First job

There is no page for the lab yet. Build one at `/caf-lab` (a new file in `src/routes/`, following
the existing routes): a number field for the world seed, a select for the end-state point
(`TELOS_POINTS`, plus "none"), the sheet from `renderTrial(cafTrial(seed, telosId))` in a `<pre>`,
a list from `surveyWorlds(seed, 20)` whose lines set the seed when clicked, and `recurringFaults()`
as a short table. Read-only. It must not touch any saved book.

## The lab page (built; no Lovable build step needed beyond loading it)

`/caf-lab` (`src/routes/caf-lab.tsx`, text from `lab-report.ts`) runs ONE world from the IAS up, live, and prints: the trial sheet, the glob cascade (rejected posits, telos guesses), the biology (does exchange arise; sexual or clonal), the phoneme lineage, a sample of coined words, and the generated telos seeds (whole-people stories, kinds of people joined to the biology, and whole-world seeds). Pick a world seed and an end-state point; "Copy everything" copies the whole text. Nothing is saved or changed. `routeTree.gen.ts` has a hand-mirrored `/caf-lab` entry (the router regenerates it on build); if Lovable reports a route error, delete that entry and let it regenerate. DO NOT edit `src/lib/*lineage*.ts`, `glob-cascade.ts`, `free-attributes.ts` or `src/lib/caf/*` unless Tony asks; they are verified by `src/test/*` and rewriting them silently changes every world.

### Where the engine now stands (so Lovable need not rediscover it)

- WIRED into live books: coined lexicon words (`lexicon-coinage.ts`, used by `replicators.ts`, `cultural-speciation.ts`, `transmission.ts`).
- STANDALONE (read by the lab only, not by any game system): glob cascade, biology, free attributes, phoneme lineage, narrative grammar, kind seeds, world seeds, body/channels join. Wiring any of these changes every existing book; wait for Tony to name the piece.
- Decisions Tony has given for kinship (not built yet): clones are identical at first with differences by mutation (like plants); family bonds form by choice when members live among one another; two sexes; in worlds that have both, clones act as a third sex.

**Lab order.** The first section of `/caf-lab` is now the NATIVE world (what a new game generates: descent, body, signals, hidden telos). The sections after it are the lab's own posits (a drawn-and-checked body, a standalone biology, kinds and seeds); the native section says whether the lab's body matches. As of this change they differ in 39 of 40 worlds, so the lab's body, kinds and biology are NOT what ships until they are joined to the native descent (next work: reproduction in the descent).

## World survey
`world-survey.ts` measures the playable-world conditions C1–C8 with fixed fault codes; batch checks live only in `batchChecks`. Run rounds with `bunx vitest run -c scripts/survey/vitest.survey.config.ts` (`SURVEY_TIER`, `SURVEY_SEEDS`, `SURVEY_OUT`); run slow seeds in parallel processes. Keep a fix only if its condition's pass count rises with no regressions, and ablate it against the batch.
- Measure every known holder's home for social span; do not call it physical ground divergence before substrate evidence exists, because correcting an observer must not be mistaken for changing a world.
- `../world-thread-types.ts` is an additive type-only boundary for substrate, camps, anomalies and council proposals; no caller may treat its optional groundShift as a direct speech-driven physics mutation, because conserved work must remain the causal intermediary.
