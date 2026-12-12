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

## Built: lived acts as things said (`LIVED`, default off; bake `LIVED=1`, with `TONGUE=1 TALK=1`)
What a person lived (first found a thing, ate a thing and was ill, brought one down) is now kept in her ring of day acts (`native-encounters.ts`, from the knot log) and told through the same language chain as deeds: new small words `found`, `ill`, `hunted` are coined where those acts recur (`native-slots.ts`), the clause is said in her own order (`native-clause.ts`), and the stance is warn (ill), teach (found), boast (hunted) (`native-telling.ts`). No new stance type; no template English beyond the existing gloss line.
Seed 26 (ALL CLOUD TONGUE TALK LIVED, 6000 ticks, ceiling 40): talks 460 -> 803; 89 understood, 206 partly, 508 not understood (63%); teach 614, warn 131, gossip 33, boast 5, blame 14, justify 6. Sample (native | gloss | what the listener made of it): `novala bämä fesä` | "Not long ago, I ate a plant unlike any I know and was ill." | not understood; `gåqëlo säråxå mëmä fesä` | "Long enough ago, I found something like a wildflower." | believed 0.38.
Problems seen:
1. Lived acts crowd out the deeds: gossip 297 -> 33, boast 25 -> 5. Finds are told far too often (614 teach). Needs a salience limit per person and a refractory time, so a person tells a find once or twice, not all day.
2. Hearing a lived act changes nothing: a listener told "it made me ill" does not come to expect that thing to make her ill. That is the point of telling; it must write an expectation (native-expect) weighted by belief.
3. Most are not understood (63%), as expected before the context-inference and showing games exist; those are the next build.
4. The gloss still says "a plant unlike any I know" and is fluent English (the template layer).

## Built: no repeating (`TOLD`, default off; bake `TOLD=1`; `native-told.ts`)
Rule (Tony): an NPC tells a listener only what she has not told them yet; talking to the same listener again she may remark that they have just spoken, or say something orthogonal (her attention has drifted), never repeat.
Built: each speaker keeps what she told each listener and how much landed (`p.told[listener][thing]`). She does not tell the same thing to the same listener again unless it was not understood (then she may try again after a short gap, at most twice: people not understood are quick to clarify) or a very long time has passed. With nothing untold she either remarks on the listener (the last-spoke marker) or says nothing.
Seed 26, 6000 ticks, same settings with and without TOLD: pair-level repeats were already low without it (28 of 803 talks told the same listener the same thing again); with it 31 of 871, which are the allowed retries (40 retries, 46 repeats in all). Without the rule 113 chances ended in silence under it and 15 in a remark; 128 times she had nothing untold for the one she met.
What this shows: the repetition seen in the earlier log (the same boast word for word) is mostly one speaker telling the same thing to many different listeners, which is natural and not what the rule addresses. The rule matters most for the player, who is one listener who talks to the same NPC again and again.
Not built yet: (1) the orthogonal drift content: when she has nothing untold, say something from another part of her attention (an ordinary act, a thing she noticed, trivia from her ledger) instead of silence; currently only the remark is counted and nothing is said; (2) the player: the same ledger with the player as listener (`told[player]`) wired into the conversation panel (PersonWiki), so a second visit gets a remark or a drifted topic and never the same telling.

## Built: the showing game (`src/lib/native-showing.ts`, `SHOWING.on`, default off; needs ENCOUNTERS.on)
- In view at a place = things lately found, hunted or made someone ill there (encounters inside WINDOW), weighted ill 3, found/hunted 2.
- She points at one. She says her word for it if she holds one, else makes a noise (a sound already used among her people).
- The listener looks where she points (POINT 0.8), else at some other thing in view (a misreading).
- A word said over a thing she has no word for becomes a guess (`guess`, conf 0.35), firmer by STEP each time the same sound comes with the same thing, held at LEARN 0.7. A different sound over the same thing lowers it.
- A sound she already holds or guesses for another thing than the one she looks at is a clash she notices; she asks (ASK 0.7: pointing and saying it again) and is set right. If she does not, the wrong guess stays and may harden: she learns it badly until a later showing contradicts it.
- Player: with SHOWING.on, a person's first opening is `she speaks in English of her own word for it and where it came from (made it herself, or had it from someone; who says another)` or `makes a sound`; recorded in the notebook so it is not repeated (`show:<person>:<thing>`).
- Bake: `SHOW=1` (turns on ENCOUNTERS too), prints `SHOWSTATS` and sample `SHOW` lines.
- Not built yet: asking/wanting and warning games, the player's own pointing back, the player learning (guess on their side), a clarification the player can request, retiring the English templates.
- Fades with the lexicon (Tony): between two people who both hold the word there is no showing (`skipped`). Once words are in place it is a lesson: with TEACH 0.6 an adult shows a thing to a child (her own child first) that the child lacks and she holds, and the child's guess firms CHILD (2x) faster. Adult noise-making survives only where the speaker herself lacks a word.
- Audit (`bun scripts/audit-showing.ts 26 40`, seed 26 grown 40×512 ticks past its bake, showing on): 59 verb words coined (each person coins her own sound for hunting), 347 rival meetings, 63 conformed, 30 learned from showings (210 lessons to children); distinct words for `act:hunt` fell from 8 (early) to 4 among 9 holders. Only `act:hunt` is in view in this world (gathering and illness are not logged as encounters here). Bug fixed on the way: `near` counted any two one-sound words as the same word.
- Open: whether the sounds converge to one word or settle into dialects by place; verbs for gathering/ill/day acts; showing a thing and an act together (the combination `combos` only appends a name so far).
- Gathering was missing from the first audit only because the encounter log keeps notable gathers (a first find, an illness) and every hunt. Everyday gathering and hunting are now kept in a short ring (`w.sightings`, written when SHOWING.on) that the game reads. Re-audit seed 26: both `act:gather` (7 words among 12 holders) and `act:hunt` (5) appear; 196 misreadings, 23 clashes, 18 asked and set right, 5 left. Whether hunting should come later than gathering is not set by this game: the economy decides when hunting happens (not yet checked in this world).
- Lexicon opened (not hand-listed): any logged happening is something to point at and name: births (`ev:birth`), deaths by cause (`ev:death:<cause>`), deeds (`ev:deed:<kind>`), plus acts. A repeated sound over a happening becomes her word (one dramatic sighting is enough, `COIN_EV`); she borrows her neighbours' word before coining; for the fun of it (`PLAY`) she tries a variant of a word she has and it spreads faster while fresh (`FASHION`). Happenings are kept in their own share of the sightings ring (everyday gathering crowded them out). Audit seed 26, 160 steps (~86 generations): words for gather/hunt/birth/death held by up to 15 of 16; deeds named but not kept; birth and death were given the same sound ("qa") by their only holder, a collision the game does not yet resolve. The 31-entry SLOT list is untouched (off unless SLOTS.on): replacing it with this is the next step.

## Built: meaning from context (`CONTEXT.on`, default off; `src/lib/native-talk.ts`; audit `TALK=1 CTX=1 bun scripts/audit-showing.ts 26 12`)
A word the listener does not hold, in a part of the telling the context can carry, is read by a guess: its chance of being right is how much the context supports the word (`support`), at most `EASE` .85. Grounds, each a chance that combine as 1 - product of misses: the deed was at her own place (`place`, .35 for the verb, .21 otherwise), she was the victim, agent or patient (`self` .6), the same kind of thing was lately seen here (`seen` .35, from `w.sightings`), she has lived the same act herself (`lived` .3: hunted, found, ill), this stance is usually about this word (`manner` .15: warn -> ill/hurt/took; teach -> found; boast -> hunted/gave, ...). Support falls with age (exp(-age/600)) and by 40% for hearsay. `because` and `not` are never guessed; a named person is read only if present. A right guess is kept as a hunch (`p.hunch[slot]`), firmer by STEP .35 each fit, and **adopted once it has fitted twice** (LEARN .7): the same sound is then understood outright, so words spread by use.
Seed 26, 12 steps (one run each, the two runs diverge in what is said, so the counts are rates, not paired): not understood **62.5% -> 50.8%** (first version without age and hearsay fall-off: 30.2%, too easy: every guess found a ground, 0 guesses without one); understood outright 6.5% -> 11%; partly 31% -> 38%. 323 guesses tried, 41 right, 201 words with no ground (left not understood), 5 hunches adopted. Grounds that fired: place 41, lived 27, manner 26; `seen` and `self` did not fire here.
Not built (as in the design): the outcome check (a guess strengthened or weakened by what follows: the danger turns out to be there); wrong guesses kept and drifting a word's meaning between people (a miss is simply not understood); pointing and miming as context for the Showing game's listener; the hunch is not yet used when she speaks herself. The failure is still highest for lived acts told far away or long ago, by design.

### Context, second pass: outcome check and wrong guesses (`CONTEXT.DRIFT`, `OUTCOME` .7, `WRONG` .6)
Hunches are now kept by the sound (`p.hunch[sound] = { slot, conf }`), not by the meaning. A guess is right with the chance the context supports it; otherwise, with `WRONG`, she guesses another meaning the same context could carry (the stance's usual words, what was lately seen here). Each later hearing of the sound is checked against what the telling turns out to be about (seen with chance `OUTCOME`): a fit adds STEP, a miss takes it away and a hunch at zero is dropped; at LEARN (.7) it is held as her word. A held word that does not match what is being told is **misread**: she thinks she understood, and believes the telling 40% less.
Seed 26, 28 steps (single runs, the control without context in brackets): not understood **43.4% (59.3%)**, understood outright 14.4% (10.1%), partly 42.2% (30.5%); 638 talks (789). 722 guesses tried: 122 right, 341 wrong, 71 hunches dropped by a miss, 19 adopted as words, 26 later hearings that fitted an adopted word, 362 words with no ground. Grounds: place 122, manner 48, lived 42, self 17. **Misreads 0: no wrong guess was held long enough to be adopted** (the outcome check removed all 71 it saw before they reached .7), and only 4 sounds were held as words at the end, none with two meanings. So the machinery exists but the dialect-by-misreading it is for has not happened in a world this small and short; it needs longer runs, more repeated hearings of the same sound, or a weaker outcome check (try OUTCOME .3 to let wrong hunches linger). Not built: pointing and miming as the Showing listener's context, the hunch used in her own speech.

## Context inference: drift observed (third pass)

Added a plausibility path: when the outcome check does not observe the truth, a hunch can firm with chance `support()` × `STEP` × `PLAUS` (.6); a wrong slot adopted this way counts as `hardenedWrong`. Env: `OUTCOME`, `WRONG`.

Small worlds (seed 26, 28 steps, OUTCOME .3): wrong guesses 446–457, dropped 42–46, 4–5 sounds adopted, **0 hardenedWrong, 0 misread**. Too few repeated hearings.

Large chunked world (seed 26, 24 steps, 160 alive, EDGES FAC COMPACT TALK CTX, OUTCOME .3, CONTACTS=12 N0=6 CAPSCALE=40; 20 min of ticks across 6 chunks):
- talks 3,086: understood 170, partial 699, failed 2,217
- CTX tries 11,725, hits 3,024, learned 228, wrong 4,587, **hardenedWrong 30, misread 38**, dropped 338
- 29 sounds held as words; **4 read with 2+ meanings** (e.g. one sound: doer ×3 / gather ×1). Grounds: place 3,024, self 786, manner 590, seen 122, lived 80.

Reading: dialect-like divergence appears only with many repeated hearings, i.e. at scale. Counts are small (single seed, no control with PLAUS off at this size); no claim beyond "it can happen".
Not built: hunch used in her own speech; pointing/miming as context.
