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

### 7. Book-lens language model ("offline LLM")
**Will it work?** Partly, and the part that works is worth building. A small model trained offline on the books can give every character a distinct, fluent-sounding voice and an evolving mythic vocabulary. It cannot understand questions or reason the way Claude does; meaning still comes from the persona, repertoire and web-of-belief systems above. The model's job is wording, not thinking.

How it works:
- **Lens = a transformation of a text, not just a label.** Reading book A through book B swaps A's key words and themes for B's (A's "king" becomes B's "urn", A's "harvest" becomes B's "vanity"), shifts its sentence patterns, and keeps a trace of which words came from where.
- **Chained readings.** The output of A-through-B becomes a new lens for reading C, and so on. Each settlement's founding myth and each resident's reading sits at some point in this chain, so the myth drifts from one community and generation to the next.
- **A phrase model per lens.** From each transformed text, build a compact phrase table: which words tend to follow which, and the shapes of common sentences. It's built when a book starts, small enough to save, and seeded so it's repeatable.
- **Speaking with it.** When a resident answers, the persona and repertoire pick what to say (a story, an opinion, a reason). The phrase model then chooses how to say it: the words, images and rhythm of that resident's lens. Two people telling the same founding tale will word it differently, and their grandchildren differently again.
- **More text for more voice.** About 240 KB of book text is too little for rich phrasing. We'll add more public-domain prose and verse (still offline, about 1–3 MB) as extra material for the phrase models, each piece with its source recorded.
- **Recovering the original.** Because every word keeps its trace back to the source, a player can still work back toward the original text. That keeps the endgame you described.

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
- `lens-model.ts`: lens transformation (vocabulary and motif substitution between books, with source traces), chained readings, seeded phrase tables (trigram plus sentence shapes) per lens, cached per community, and `voice(content, lens)` that words a planned reply. `phrase-corpus.json` adds extra public-domain text with sources. Phrase tables are derived and cached; only the chain position is saved.
- Memory tiers: `recollections` grow to a vivid list (about 12) plus `lasting` (about 40, kept by how much they mattered) and a `summary` tally, all optional so old saves load.
- Add the deeper-personality and book-lens tasks to `roadmap.md`.
- Record the module rule in `src/lib/AGENTS.md`. Tests: `src/test/persona-depth.test.ts`.
