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
