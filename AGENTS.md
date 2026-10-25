<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## EXEGESIS architecture
- Subdirectories have their own `AGENTS.md`; read it before changing files there.
- Game state and seeded mystery generation run entirely in browser-safe TypeScript and save locally; no AI or server game logic, so play is instant and costs no credits.
- Store source-text excerpts with provenance in a local corpus; stable book/folio/paragraph/sentence addresses and rule-based motifs keep interpretation reproducible.
- Validate revelations against the seeded mystery and discovered evidence, never free-text similarity alone, so clues remain mechanically meaningful.
- Library citations stay pure and deterministic. `community-text.ts` keeps immutable origins and append-only mutations; lazy `recursive-reading.ts` captures life readings. `book-save.ts` saves changed/sacred leaves and all logs, restoring unchanged bundled leaves to avoid storage duplication.
- All visuals use the four-ink tokens (paper, ink, indigo, vermilion) in `src/styles.css`; location art and maps are procedural SVG, not generated images.
- Exegesis Amnesiac (`src/lib/amnesiac.ts`, `/amnesiac`) is a pure dice-and-citation rules engine with deterministic editable grammar drafts; interpretations keep citations, while character stat baselines are uncited rules overridden by the latest inscribed field, so old saves and discoveries remain truthful.
- Amnesiac cards show interpretations plus a compact folio reference, not the verbatim passage; full-body character figures come from pure `src/lib/portrait.ts` (feature slots built as shapes × variants, picked by cue words in the written description) with player overrides saved on the character, so name sketches must use words the figure can recognise.
- Naming and attribute gambles live in pure `src/lib/naming.ts`, with shared offline phonetic/domain vocabulary in `src/lib/name-banks.ts`; geographical suggestions receive the saved discovery count for a reversible dialect continuum, while skills exist only as inscribed entries, keeping discoveries deterministic.
- Offline atlas logic lives in pure `src/lib/atlas.ts`; composite illustrations follow inscribed descriptions, existing coordinates never move, and interior details use a convex survey border and explicit terrain analogues rather than external maps.
- Living atlas growth uses pure active-time transitions in `src/lib/amnesiac.ts`, driven by a cleaned-up visible-game browser timer with no wall-clock catchup; inscriptions and visits never advance growth or discard a reading. All atlas places enclose the survey; only new opening coordinates form a broad triangle, preserving old saves. Residents use the same seeded dice/citation/suggestion engine to preserve provenance.
- Construction advances on active ticks with seeded citations, preserving pending readings. `rebirth.ts` explicitly archives deaths and carries deepest-reading fragments; incapacitation is not death. Cross-community semantic conflicts are snapshotted in the ledger.
- The Amnesiac UI opens on The World (atlas two-thirds, focused character sheet + `Conversation` one-third) with Desk, Matters Under Debate, Chronicle and People tabs in `Amnesiac.tsx`; barter/recruit live in pure `encounter.ts` and move items only on acceptance; reading surfaces bank active time instead of applying it, so the world never changes under the reader yet loses no growth. Combat stays in a folio dialog, and person selection uses the searchable `PersonPicker`, never full-list dropdowns.
- New books start via `beginAmnesiac` (three cited places + pending protagonist awakening); saved phase keys stay development/exploration/resolution while players see Read/Interpret/Record.
- Disputes, NPC bonds/recollections and neighbour settlements live in pure `src/lib/dispute.ts`; a dispute has at most two NPC speakers in four fixed turns, and the world pauses while its folio is open so rulings apply once to a stable scene.
- Each land caps its buildings (`LAND_BUILDING_CAP` × lands); when full, `foundFrontier` sends the most aggrieved/frontier-trade resident beyond the convex border as a new founder place, so the survey grows outward without moving old coordinates.
- Councils loop in pure `src/lib/council.ts` (weighted grounds) until rule/adjourn; open books auto-resume so reloads never lose play.
- Visits and council questions share browser-safe speech-act parsing and participant appraisal; pending offers, asserted evidence and reactive attitudes save with conversation context, so topic words cannot override social intent or silently perform inventory and authority changes.
- Common Knowledge lives in pure `src/lib/ontology.ts` (category lexicon attested against the corpus at boot, plus occupation and terrain corpora) and `src/lib/common-knowledge.ts`; recognised everyday objects are answered from owned items, trade, ground and household, so residents never reply with incomprehension to physical things.
- `dictionary.ts` reads bundled public-domain lexical excerpts with provenance and optional ontology categories; definitions are lexical knowledge, never evidence of possessions or world events, so explicit definition requests bypass old narrative threads without overriding social acts.
- `coherence.ts` performs conservative output-only seam cleanup shared by dialogue and objection grounds; embedded player/source quotes stay untouched and facts stay in their original evidence records, preserving voice and provenance.
- Settlement growth is causal: finished buildings spawn dependents from `DEPENDENTS` (e.g. chapel → rectory), placed beside their parent; roads (spanning tree) and ground cover are derived at render time and never saved.
- Heredity is fixed at birth in `kinship.ts`: children save `capacities` (parents' mean + seeded drift + childhood hardship) and heritable `figure` slots with `kin.features` provenance, so resemblance survives parents' later edits; founders keep derived traits. Life epochs (`lifeEpochs` in `biography.ts`) and the per-settlement epic cycle (`mythCycle` in `mythos.ts`) are derived on demand from the ledger and never saved.
- Visit dialogue first passes through pure `src/lib/parley.ts` (per-visit claims, frames, repetition and patience held in component state) before ordinary conversation; spoken recruitment calls the same `recruit()` rules as the button, so talk and actions stay one system.
- The protagonist's 8–10 starting items come from pure `src/lib/starter-kit.ts`, seeded by the awakening passage and memory and added once in `awaken`, so reloads never duplicate them.
