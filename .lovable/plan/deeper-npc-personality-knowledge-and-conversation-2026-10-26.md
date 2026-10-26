# Deeper NPC personality, knowledge and conversation

## What went wrong in the Sango transcript

| You said | What happened | Why |
|---|---|---|
| "sorry" | Asked "what do you want to set right?" | An apology with nothing before it is read as making amends for something, not as small talk. |
| "how about a back rub?" | Gave a dictionary meaning of "back" (a vat) | The open-sentence reader looks up the first unknown word. It has no common phrases ("back rub", "cup of tea", "a walk"). |
| "Life is not all about work" | A trade proverb plus "What makes you ask?" | Learned curiosity tags "What makes you ask?" onto any reply without a question mark, even when you asked nothing. |
| "I didn't ask" | Generic "let me understand" repair | There's nothing that handles you correcting how you were understood. |
| "What story do you know" | Quoted a local custom | A request for a story is routed to customs and beliefs. Nothing draws on the founding tales, epics or life episodes that already exist. |
| "I asked about a story" | A skeptic's stock line about a belief | The topic it was stuck on stayed open, so your correction was read as pressing on that belief. |
| "Do you have a problem" | "My only ground is lived experience" | Same stuck topic, plus no reading of tone: this is a challenge, not a question about evidence. |

Underneath all of this: replies are picked from small template pools keyed to the speech act. Nothing holds a lasting **person** (what they want, fear, find funny, are proud of, keep secret) or a **repertoire** of things they can actually tell. The deep systems already built (biography, upbringing, myths, readings, webs of belief) are only touched in narrow cases.

## What we will build (still fully offline, no AI)

### 1. A persona for every resident
Built from what already exists (capacities, temperament, upbringing quirks, kin, wealth, grievances, creed, passions). Derived each time, never saved, so old saves still load:
- **Character traits:** warmth, humour (dry, bawdy, none), pride, candour, how touchy they are.
- **Wants and worries:** a current want (money, a marriage, revenge, leaving, respect), a fear, a sore subject, something they're proud of, and a secret they only share once trust is high.
- **Voice:** sentence length, oaths, pet phrases, and how they treat strangers. Every line they say passes through this voice.

### 2. A repertoire: things they can actually tell
A pool of real material per person, with sources:
- **Stories:** their settlement's founding tales and epic, episodes from their own life, their kin's history, and a tale from their book read through their own lens.
- **Opinions:** on people they know, their trade, their settlement, the stranger, and the nine school subjects.
- **Know-how:** their trade's methods and their passions, in some depth.
- **Gossip:** real feuds, marriages, rulings and crimes from the ledger.

"Tell me a story", "what do you think of X", "what's it like being a pedlar" and "anything happen lately?" each draw from the matching pool, so the answer has substance.

### 3. A conversation tracker that follows what you're doing
Each turn records your move (small talk, offer, joke, flirt, challenge, correction, story request, apology, insult) and keeps:
- **Corrections:** "I didn't ask" or "I asked about a story" drops the stuck topic, owns the misunderstanding in their own voice, and answers what you actually meant.
- **Topic closing:** a topic closes when you change it, so later lines aren't forced back onto an old belief.
- **Questions only when they fit:** a follow-up question appears only when the person is curious and the moment invites one. It is never stuck onto every reply.
- **Mood over the conversation:** their goodwill and patience go up or down with your moves and colour later replies.

### 4. Everyday phrases and offers
A built-in list of common phrases (back rub, a drink, a walk, a song, a hand with work, company, a meal). Offers and invitations are answered as social acts through persona and mood: amused, flattered, suspicious, flirtatious, offended. The dictionary is used only when someone actually asks what a word means.

### 5. Small talk and tone
Apologies with nothing before them, "how are you", remarks about life, challenges ("do you have a problem?"), jokes and flirting each get persona-shaped answers that can say more (a worry, a complaint about the weather, a dig at a neighbour).

### 6. Larger, layered memory
Today each person saves only a few recent items. That will become three layers:
- **Vivid:** about 12 recent things they lived through, kept word for word.
- **Lasting:** about 40 important memories (grudges, kindnesses, rulings, losses, conversations with you), compressed to a line and a reason.
- **Summary:** older life folded into running totals and a short life story ("quarrelled with Ena eleven times").

Important memories are kept by how much they mattered, not how recent they are. Saves stay well within the browser's storage, and any history that can be rebuilt is worked out again rather than saved.

### 7. The master myth, and residents who build their own models of it

**Step A: build the master myth (once per book).** The six books are translated through one another like a code: book A's key words and themes are swapped for book B's, then the result for C's. The output is one large founding myth, broken into episodes (creation, the first law, the flood, the first death, the founding quarrel). Each episode is stored as plain claims with traces back to the book lines they came from. Only the myth is built this way. Objects, items and ordinary words in the world stay as they are.

**Step B: each resident gets an interpretive model of the myth.** A model is a way of reading, not a list of sayings. Each philosophical school becomes a set of reading moves applied to every episode:
- **Spinozist:** God and nature are one; no miracles and no purposes in nature; the flood is necessity, not punishment; anger is a confused idea; freedom is understanding why things had to happen; a good life increases your power to act.
- **Humean:** cause is only habit; doubt the tellers; custom holds the town together.
- **Kantian:** what duty the episode lays down for everyone, whatever happened.
- **Socratic:** what the episode leaves unanswered; question the tellers.
- **Jamesian:** what believing it does for the people who believe it.
- **Leibnizian:** why this was the best possible way for it to go.

A resident's model is a weighted mix of these moves. Most lean on one school, but with their own twists from temperament, schooling, trade and the book their settlement holds. Two Spinozists can still disagree about the flood. Applying the model to the myth gives each person a **reading**: their own version of each episode, the lesson they take from it, and how sure they are.

**Step C: train them through 10,000+ exchanges before play.** During the history before your arrival, residents meet over a myth episode they read differently and argue it out using webs of belief:
- They state their reading, ask "why?", give reasons and point out contradictions.
- After each exchange, each side updates its model: it adopts a move that beat it, holds firm, or digs in. How they update depends on openness, coherence and kinship.
- Skilled arguers are rewarded strongly. Their readings spread, forming schools, rival readings and local dialects of the myth.
- Every exchange is seeded, so the same book always produces the same history. Load time grows, with the loading screen showing progress.

**Step D: in play.** When you ask about the myth, the gods, death, why the flood came, or what is right, the resident answers from their own model and reading. They can explain how a neighbour reads it differently, and argue with you as they argued with others. Their model keeps shifting during play, from what you say and from new events.

**Will it work?** Yes, as a way of thinking. Each person really applies a distinct reading procedure, and those procedures really evolve by competing, so their answers come from a model rather than a script. It is not a language model: the wording still comes from built-up sentence parts in each person's voice, so the prose will be varied but not unlimited.

### 8. Learned wording from the books
- Pull thousands of sentence shapes out of the six books and any added public-domain text: where the subject sits, how clauses link up ("for as much as…", "and yet…", "it is not that… but that…"), and their rhythm.
- A resident's planned meaning (a claim, a reason, a lesson, a story beat) is poured into a shape from their own book and school, then cleaned up for grammar.
- Wording learns too. In the pre-game exchanges, shapes that win arguments get weighted up and spread to neighbours; shapes that fail fade. Each community ends up with its own phrasing.
- No exact repeats: each person avoids shapes they've already used in the conversation.

### 9. A web of word meanings from the dictionary
- Expand to the full public-domain Webster's 1913, about 100,000 words, loaded in pieces as needed.
- Link every word to the words in its definitions, so meanings form a network that can be followed outward several steps.
- When you say something, the resident follows those links out from your words, through their own lens, to what they know: their beliefs, trade, everyday objects and the myth. That is how they work out what you mean, including words and phrases they've never met.
- **Usage layer:** run the dictionary through every public-domain text we hold. For each word, record which words it actually appears near, and in which book. This adds how words are really used to what they mean, and each book gives a word its own shades (Burton's "melancholy" is not Ecclesiastes' "vanity").
- **Myth layer:** run the dictionary through the master myth as well, so words pick up mythic links (water → the flood → punishment or necessity, depending on how you read it).
- One combined web: definition links, usage links per book, and myth links, each traced to its source.
- **Pre-game training:** in the 10,000+ exchanges, residents use this web to understand each other, find common ground and spot when they mean different things by the same word. Links that help them win or settle an argument get stronger for that person and spread to their neighbours. Links that mislead them weaken.
- **Keeps learning in play:** your conversations and new events keep reshaping each person's links, so their associations grow over a lifetime.

### 10. Encyclopedias: detailed knowledge of the world
- Add the public-domain **Encyclopaedia Britannica, 11th edition (1911)**, possibly with Chambers's, as a bundled offline source. The full Britannica is very large, so we take a chosen selection (crafts, farming, animals, plants, weather, medicine, law, religion, myth, history, astronomy, music, games, about several thousand articles) and load it in pieces as needed.
- Each article becomes facts with a source, and its text also feeds the word web's usage layer.
- **Not everyone knows everything.** What a person knows depends on their trade, schooling, passions, kin and the books their settlement holds. A miller knows mills in depth, a healer knows herbs and fevers, a curious child knows a scattering of odd facts. Knowledge passes between people in conversation and can get garbled as it does.

### 11. What they believe others believe
Each person keeps a model of the people they know:
- **In general:** how they think a neighbour reads the myth, what that neighbour values, what school of thought they hold, and which arguments work on them.
- **About themselves:** whether they think that person trusts, respects, fears, resents or desires them, and what that person wants from them.
- **About you:** what they think you're after and whether you can be trusted.

These models are built from real exchanges, gossip, rulings and watching others. They can be wrong, and are corrected when the two actually talk. They shape behaviour:
- arguing with what they expect the other person to accept;
- knowing who to flatter, avoid or bring in on their side;
- lying when they think the other person won't check;
- answering you with "Ena thinks the flood was punishment, but she only says that because of her father."

## How we check it works
- Your Sango transcript becomes a regression test. Each reply must be relevant to what you just said, must not repeat, must not give a dictionary meaning, and must not tag on an unprompted question.
- A spread test: 30 residents asked the same 10 questions must give clearly different answers, keyed to their personality.
- Story requests must return an actual tale with a source.
- Then I'll play a live conversation in the game and report what I see.

## Honest limit
Characters will feel far more like distinct people with things to say. They still can't produce unlimited free-form prose. Their depth comes from the stories and opinions simulated for each of them.

## Technical section
- New pure modules: `persona.ts` (traits, wants, secret, voice styling), `repertoire.ts` (stories, opinions, know-how, gossip with citations from etiology/mythos/biography/upbringing/events/education/corpus-reasoning), `discourse.ts` (player-move classification, corrections, topic closing, mood).
- `speech.ts`: add acts `correction`, `story-request`, `opinion-request`, `smalltalk`, `flirt`, `challenge`; bare apology goes to smalltalk.
- `open-sentence.ts`: phrase lexicon checked before the dictionary gloss; the gloss only runs for explicit definition requests.
- `dialogue.ts`: discourse runs first (corrections and topic closing), then repertoire, then the existing branches. Remove the blanket curiosity suffix at line ~364 and gate questions on persona curiosity plus discourse state. Every reply goes through persona voice before `cohereResponse`.
- `ConversationMemory` gains optional `moves`, `openTopic` and `mood`, so old saves keep working.
- `master-myth.ts`: seeded book-through-book translation of themes and key words, applied to myth text only; output is episodes of cited propositions, built once per book and cached. Extends the existing `etiology.ts`/`mythos.ts` rather than replacing them.
- `myth-model.ts`: interpretive operators per school (building on `philosophy.ts` thinkers and `hermeneutics.ts` operators); `ModelWeights` per resident (about 20 numbers, saved, optional); `readEpisode(model, episode)` returns a reading of claim, lesson and confidence.
- `myth-colloquy.ts`: pre-game training loop of 10,000+ seeded exchanges in batches that yield to the loading screen; uses `belief-web.ts` for reasons and contradiction; updates weights by reward and openness; records a bounded sample of exchanges for the Chronicle.
- `phrasing.ts`: extracts sentence templates (clause skeletons with slots) from the corpus at boot and caches them; `phrase(meaning, speaker)` fills a template weighted by book heritage, school and learned shape weights; shape weights are trained in `myth-colloquy` and saved compactly per community.
- `word-web.ts`: definition graph (headword → content words of its definitions, stemmed), built lazily from a full Webster 1913 file split into lazy-loaded letter chunks under `public/`; `spread(words, lens, depth)` returns weighted related concepts; `understand(text, c)` maps the result to the resident's web of belief, trade, ontology and myth episodes. Link reinforcement is saved per resident as a small bounded map. `scripts/build-dictionary.py` is extended to produce the full chunked set with licence and provenance.
- `encyclopedia.ts` + `scripts/build-encyclopedia.py`: curated Britannica 1911 subset, chunked lazy JSON under `public/`, articles as cited facts with topic tags; `knowsArticle(c, id)` gates by a seeded pass over schooling, trade, passions, kin and heritage; facts enter `belief-web` as heard/teacher grounds and their text feeds the usage layer.
- `other-minds.ts`: per-resident bounded `models` map (otherId → { beliefs: claim→confidence, aboutMe: trust/respect/fear/grievance/intent guesses }), optional and saved. Updated in `myth-colloquy`, `colloquy`, disputes and gossip; it may be wrong, and is corrected against the other person's real stated readings when the two talk. Consulted by argument planning, recruit/barter, disputes and the player-facing answers ("what does X think of you?").
- Usage and myth layers: an offline build script computes windowed co-occurrence (PMI-weighted, top-k neighbours per word) for each corpus book and for the generated master myth, and ships them as compact per-book edge files; the myth layer is computed at book start from the seeded master myth. `spread` mixes definition, per-heritage usage and myth edges with weights from the resident's lens. Edge weights for each resident are trained in `myth-colloquy` (reinforced when understanding leads to a reward) and saved as a bounded top-N delta map.
- `dialogue.ts`: myth, cosmos, death and morality questions route to `myth-model` readings, including "how does X read it?".
- Memory tiers: `recollections` grow to a vivid list (about 12) plus `lasting` (about 40, kept by how much they mattered) and a `summary` tally, all optional so old saves load.
- Add the deeper-personality and book-lens tasks to `roadmap.md`.
- Record the module rule in `src/lib/AGENTS.md`. Tests: `src/test/persona-depth.test.ts`.
