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
- Naming, terrain and attribute gambles live in pure `src/lib/naming.ts` (small fixed lexicon of translated roots + anglicizing rules); skills have no preset list and exist only as inscribed entries, so saves stay truthful and deterministic.
- Offline atlas logic lives in pure `src/lib/atlas.ts`; derive composite features from inscribed descriptions (excluding naming notes), preserve existing coordinates, and place new discoveries nearby with an optional saved adjoining ID, so old saves gain illustrations without changing history.
