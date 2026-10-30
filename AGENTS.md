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
- Source addresses stay stable; revelations require seeded mystery and discovered evidence.
- Citations are deterministic; community texts retain immutable origins and append-only mutations. Lazy readings and compact book saves retain changed leaves and logs.
- All visuals use the four-ink tokens (paper, ink, indigo, vermilion) in `src/styles.css`; location art and maps are procedural SVG, not generated images.
- Exegesis Amnesiac (`src/lib/amnesiac.ts`, `/amnesiac`) is a pure dice-and-citation rules engine with deterministic editable grammar drafts; interpretations keep citations, while character stat baselines are uncited rules overridden by the latest inscribed field, so old saves and discoveries remain truthful.
- Amnesiac cards show interpretations plus a compact folio reference, not the verbatim passage; full-body character figures come from pure `src/lib/portrait.ts` (feature slots built as shapes × variants, picked by cue words in the written description) with player overrides saved on the character, so name sketches must use words the figure can recognise.
- Naming and attribute gambles live in pure `src/lib/naming.ts`, with shared offline phonetic/domain vocabulary in `src/lib/name-banks.ts`; geographical suggestions receive the saved discovery count for a reversible dialect continuum, while skills exist only as inscribed entries, keeping discoveries deterministic.
- Offline atlas logic lives in pure `src/lib/atlas.ts`; composite illustrations follow inscribed descriptions, existing coordinates never move, and interior details use a convex survey border and explicit terrain analogues rather than external maps.
- Living atlas growth uses pure active-time transitions in `src/lib/amnesiac.ts`, driven by a cleaned-up visible-game browser timer with no wall-clock catchup; inscriptions and visits never advance growth or discard a reading. All atlas places enclose the survey; only new opening coordinates form a broad triangle, preserving old saves. Residents use the same seeded dice/citation/suggestion engine to preserve provenance.
- Construction advances on active ticks with seeded citations, preserving pending readings. `rebirth.ts` explicitly archives deaths and carries deepest-reading fragments; incapacitation is not death. Cross-community semantic conflicts are snapshotted in the ledger.
- The World opens with atlas and character/conversation; debate, Chronicle, People and Natural History have tabs, never Desk. Reading banks active time; barter/recruit move goods only on acceptance. Combat has a folio; people use PersonPicker.
- New books start via `beginAmnesiac` (three cited places + pending protagonist awakening); saved phase keys stay development/exploration/resolution while players see Read/Interpret/Record.
- Disputes, NPC bonds/recollections and neighbour settlements live in pure `src/lib/dispute.ts`; a dispute has at most two NPC speakers in four fixed turns, and the world pauses while its folio is open so rulings apply once to a stable scene.
- Each land caps its buildings (`LAND_BUILDING_CAP` × lands); when full, `foundFrontier` sends the most aggrieved/frontier-trade resident beyond the convex border as a new founder place, so the survey grows outward without moving old coordinates.
- Councils loop in pure `src/lib/council.ts` (weighted grounds) until rule/adjourn; open books auto-resume so reloads never lose play.
- Visits and council questions share browser-safe speech-act parsing and participant appraisal; pending offers, asserted evidence and reactive attitudes save with conversation context, so topic words cannot override social intent or silently perform inventory and authority changes.
- Accepted barter records an observed transaction in resident conversation memory; shared action grounding resolves item references and completed exchanges before bargaining, so speech never invents transfers or purchases companionship.
- Spoken episodes belong to the optional conversation archive, never the historical ledger; lossless load migration and the ledger read/write fence keep legacy speech out of evidence while retaining real transactions and rulings.
- `jurisdiction.ts` selects operations before retrieval; `conversation-context.ts` closes drawers and follows one supported edge per press. `dialogue-gloss.ts` addresses displayed speech with per-reply evidence snapshots and a 5W1H prism: qualified descriptions are particulars (de re), bare heads may be asked as the idea in the resident’s community (de dicto), never dictionary entries; glosses never become historical facts.
- Question-led play shares pure `followups.ts` and `settlement-inquiries.ts`: social continuations use pending moves, explanatory continuations use exact evidence pointers, and field notes derive gaps from the fenced ledger or saved attention boundaries; a lead selects a living resident and pre-fills a question without inventing a quest or outcome.
- Settlement growth is causal: finished buildings spawn dependents from `DEPENDENTS` (e.g. chapel → rectory), placed beside their parent; roads (spanning tree) and ground cover are derived at render time and never saved.

- Deep ecology shares `living-natural-history.ts` across surveys, surroundings and resource niches; opening region anchors seed bounded biological prehistory, all species ancestry is retained, and human institutions branch only through resource/social prerequisites so infill never rewrites origins.
- Bartlett schemas live in pure `src/lib/schemas.ts`: four causal grammars weighted by community values/resentment close a pressed broken warrant at the mythic layer as labelled hearsay (omission → conventionalization → rationalization → importation of real local entities only), so folklore never masquerades as record or quotes conversation.
- Resident attention lives in pure `attentional-learning.ts`: bounded local social episodes (also run as seeded pre-game training rounds, each asked through a temperament-chosen 5W1H lens shared with the player prism) save private/received conjectures and parent pointers on character cards, never in the ledger, so retelling preserves uncertainty and provenance across reloads.
- Drive pressure lives in pure `src/lib/drive-pressure.ts`, read from existing needs/mood/grievance/kinship/capacities with no saved state; evolution rolls its cheap dice before reading pressure so ticks stay fast, and critical force never kills.
- Rapport secrets live in pure `rapport-gated-secrets.ts`, derived from the fenced ledger (own pressure deeds first, grave ones need higher trust); confessions never write to the ledger.
- Attending quality lives in pure `src/lib/attending.ts`; dismantling entries are derived from Field Notes leads in `settlement-inquiries.ts`, and only the Scholar's investigated layer keys, conditions and recognitions are saved (`s.attending`), so leads stay evidence-grounded and old saves load.
- `semiosis.ts` derives myths/identity; `pass2-generation-tick.ts` warms claims on active cadence, reading living warrants from deaths, never saving claims.
- `compendium.ts` projects resident-known experience/beliefs; optional `compendiumReadings` retains actual Scholar observations outside history for same-referent disagreements and Field Notes.
- Awakening promotes a born adult with recorded parents when available, retaining birth inheritance/history but removing autonomous residency; drafts use their body and local upbringing, never inventing a second birth. Kinship recognition follows real parent edges.
- `codex.ts` displays local references without changing citations.
- Typed units share `world.knowledge`; residents save once-initialized sparse horizons. Channel-rotating transmission and strain-bound ritual braids retain parent edges; derived observance, work, reasons, civic grounds and friction make adoption consequential without turning interpretations into events or authority.
- Material residue (workshop exhaust, pre-taint clean ruins, contested salvage) and semantic partitions (repeated cross-community grievances → epithet → boundary custom) are derived at read time in pure `src/lib/residue.ts`, never saved, so old books load and history is not rewritten.
