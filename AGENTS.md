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
- Game state and seeded mystery generation run entirely in browser-safe TypeScript and save locally; no AI or server game logic, so play is instant and costs no credits.
- Store source-text excerpts with provenance in a local corpus; stable book/folio/paragraph/sentence addresses and rule-based motifs keep interpretation reproducible.
- Validate revelations against the seeded mystery and discovered evidence, never free-text similarity alone, so clues remain mechanically meaningful.
- The library (`src/lib/library.ts`) is deterministic from seeds so citations always resolve to the same sentence; keep it pure.
- All visuals use the four-ink tokens (paper, ink, indigo, vermilion) in `src/styles.css`; location art and maps are procedural SVG, not generated images.
- Exegesis Amnesiac (`src/lib/amnesiac.ts`, `/amnesiac`) is a pure dice-and-citation rules engine with deterministic editable grammar drafts; interpretations keep citations, while character stat baselines are uncited rules overridden by the latest inscribed field, so old saves and discoveries remain truthful.
- Conflict rules live in browser-safe `src/lib/conflict.ts`; optional wound/guard fields preserve old saves, and a saved pending outcome captures its own citation before editable journal inscription so consequences apply only once.
- Amnesiac cards show interpretations plus a compact folio reference, not the verbatim passage; full-body character figures come from pure `src/lib/portrait.ts` (feature slots built as shapes × variants, picked by cue words in the written description) with player overrides saved on the character, so name sketches must use words the figure can recognise.
- Naming and attribute gambles live in pure `src/lib/naming.ts`, with shared offline phonetic/domain vocabulary in `src/lib/name-banks.ts`; geographical suggestions receive the saved discovery count for a reversible dialect continuum, while skills exist only as inscribed entries, keeping discoveries deterministic.
- Cited items live in the optional top-level Amnesiac item collection; pure `src/lib/inventory.ts` owns creation, validated single-owner transfers and equipment markers without automatic stat bonuses, preserving old saves and preventing duplicate inventories.
- Offline atlas logic lives in pure `src/lib/atlas.ts`; composite illustrations follow inscribed descriptions, existing coordinates never move, and interior details use a convex survey border and explicit terrain analogues rather than external maps.
- Living atlas growth uses pure active-time transitions in `src/lib/amnesiac.ts`, driven by a cleaned-up visible-game browser timer with no wall-clock catchup; inscriptions and visits never advance growth or discard a reading. All atlas places enclose the survey; only new opening coordinates form a broad triangle, preserving old saves. Residents use the same seeded dice/citation/suggestion engine to preserve provenance.
- Resident construction is an optional saved living-atlas collection advanced by the same active ticks; fresh seeded readings supply cited descriptions, builders and interior coordinates, keeping player discoveries and pending readings unchanged.
- Social bookkeeping and question rules live in browser-safe `src/lib/social.ts`; optional resident vectors and bounded cited question pools preserve legacy saves, while active atlas ticks select nearby residents or structures without changing player readings.
- Trade tiers and trade-specific questions live in `src/lib/social.ts`; foundational memories, retelling and myth thresholds live in pure `src/lib/memory.ts`; legacy residents recover memories only from their own saved name citation.
- The Amnesiac UI is four surfaces (Desk, Atlas, Chronicle, People) in `Amnesiac.tsx`; reading surfaces bank active time instead of applying it, so the world never changes under the reader yet loses no growth. Combat stays in a folio dialog, and person selection uses the searchable `PersonPicker`, never full-list dropdowns.
- New books start via `beginAmnesiac` (three cited places + pending protagonist awakening); saved phase keys stay development/exploration/resolution while players see Read/Interpret/Record.
- Disputes, NPC bonds/recollections and neighbour settlements live in pure `src/lib/dispute.ts`; a dispute has at most two NPC speakers in four fixed turns, and the world pauses while its folio is open so rulings apply once to a stable scene.
- Each land caps its buildings (`LAND_BUILDING_CAP` × lands); when full, `foundFrontier` sends the most aggrieved/frontier-trade resident beyond the convex border as a new founder place, so the survey grows outward without moving old coordinates.
- Infill draws from mosaic analogue pools with optional terrain-matched fauna in `src/lib/atlas.ts`; trades map to specific workshop uses (`TRADE_BUILDINGS`).
- Councils loop in pure `src/lib/council.ts` (weighted grounds) until rule/adjourn; open books auto-resume so reloads never lose play.
- Resident livelihoods (drive, needs, stores, life log, retold tales, community beliefs) live in pure `src/lib/livelihood.ts` as optional fields stepped by active atlas ticks over a rotating slice of residents; council grounds read them so reasoning stays deterministic.
