# Testimony as a language game (design; nothing built yet)

Principle (Tony): no templates. People begin by pointing and making noises at what they want to talk about, and testimony builds up from there. A frame, said in a specific language game depending on context.

## Where we are (read from the code, 2026-12-08)
- Emergent chain exists, all default off: body/channels -> phoneme lineage -> word coinage (derived or compound) -> `SLOTS` small words (take, hurt, give, I, you, here, not, saw, told, because) -> `native-grammar` order habits -> `native-clause` `say(w, person, frame)` clause in the speaker's own order -> `native-telling` why she speaks -> `TALK` who tells whom, with mishearing, belief and retelling loss.
- Neither `SLOTS` nor `TALK` is in `ALL=1`. The curated-world people runs had no talking at all.
- The English testimony files (`native-gather-testimony`, `-path-`, `-hunt-`, `-deed-`) are authored English templates over the record. They are the only testimony the curated worlds can show now.
- No dedicated point-and-sound stage before naming exists as its own step.

## Frame
A frame is what the record already holds: `{ act, thing, place, who, to-whom, outcome, how-known }`. Every existing testimony source already reads these fields; the template only dresses them. Gathering, walking, hunting and deeds each yield frames.

## Language games (context decides which game is played)
Each game is a small set of moves available to a speaker, a listener and a thing in view. A game is not assigned to a person; a context affords it.
- **Showing**: a thing is in view and a listener is near. Move: point, hold up, make a noise. Needs nothing.
- **Naming**: a thing was shown and a sound answered. Move: say the sound for the thing. Needs a shared sound for the kind.
- **Asking / wanting**: she lacks something that is in view or known. Move: point at it then at herself, with the want-sound.
- **Warning**: danger is at a place. Move: sound and point at the place.
- **Reporting**: she went, found, ate, was hurt, and the listener was not there. Move: name, point to where, mime the outcome. Needs words for place and outcome.
- **Trading / giving**: both hold something. Move: show, offer, accept.
- **Teaching a custom**: the elder, the young one watching.
Games gain moves as the people gain words: no word for the thing, she points; a word for the thing, she says it; small words for took/hurt/here, a short clause; order habits, her own order.

## Rendering for the player
The player sees what she does and says. Words she does not hold appear as pointing or a sound (the gloss in `native-gloss.ts` gives romanised sounds). English only appears as a gloss of what the listener understood, never as the speaker's fluent line. Templates remain only as a labelled fallback, off in curated worlds.

## Build order
1. Audit: bake one finalist with `SLOTS=1 TALK=1` and read what is actually said (probes, `renderNativeTestimony` vs `say`).
2. Frame extraction for gathering, walking, hunting (the record already holds them).
3. Showing and naming games as the earliest moves, with moves gated by held words.
4. Reporting and warning games.
5. Retire the templates in curated worlds.

## Audit (seed 26, ALL=1 CLOUD=1 TONGUE=1 TALK=1, 6000 ticks, ceiling 40)
`TALK` plus the small words do run end to end. 460 talks in 6000 ticks: 65 understood, 119 partly, 276 not understood; 88 believed, 96 disbelieved. Stances: gossip 297, blame 62, warn 51, boast 25, justify 25. 149 retellings lost the doer, 10 the motive; 3 retold, max hop 2, 5 across sites. Samples (native | the English the engine attaches | what the listener made of it):
- `zona xåhofe zona fesä` | "Not long ago, I found how to make a post-built hide house, for the trouble left no choice. It is not the first time." | doubted (cred 0.28)
- `näro tåxåpa lanähyrå tåxåpa fesä` | "They say that at Bapåxå, someone struck Zamå down, to be above the rest." | not understood
Reading:
1. The language layer is real: the native line is built from the speaker's own words and order.
2. What is talked about is narrow: deeds, and inventions (houses against "the trouble"). Nothing a person only lived (gathering, walking, hunting, being hurt, finding something) is ever said. Those still exist only as the English templates.
3. The English attached to each line is fluent and templated ("Ask anyone here", "I do not say it to be praised"); the player-facing line should be the native one plus what the listener understood, not that.
4. The same boast repeats word for word (the same house, the same person, several times); there is no shortening or drift in what is said.
5. 60% of talks fail outright. Right for early language, but it means anything said at that stage is mostly lost, so the point-and-sound stage matters most there.
6. No pointing, showing or wanting game exists before naming.

## Understanding from context (Tony, 2026-12-08)
People infer meaning from context even when they do not know the word, and most do so easily. Today `native-talk.ts` understands a line only by word match (a word held in a near form); anything else is "not understood", which is why 276 of 460 talks failed in the audit. Design:
- A listener's reading of a line = what the words give her, plus a guess from context. Context is whatever she can already see or hold: what is in view, where she stands, what has just happened at the place, what the speaker points at or mimes, what she herself has lived (her ledger and expectations), and what this stance usually means (a sound with a point at a place and a worried manner reads as warning).
- The guess is a hypothesis about the unknown word, held with a confidence. If what follows fits it (the danger is there, the food is good), it strengthens, and the word is learned; if not, it weakens. Words then spread by use, not by being taught.
- Easy inference is the default; it fails when context is thin (told about something far away or long past), when the context fits several readings, or when the speaker's manner misleads. Wrong guesses are kept and drift a word's meaning between people, which is one way a people's words come apart.
- This lowers the failure rate for lived, near, shown things and leaves it high for abstract or distant things, which is the realistic pattern.
- Fits the language-game frame: the game being played is itself context, so showing, warning and asking carry a lot of meaning before any word is held.
Build note: reading already has a place for "partial"; context would add a second input beside word match, behind its own switch, with the context inputs read from existing records (view and site, recent events, the person's ledger and expectations).
