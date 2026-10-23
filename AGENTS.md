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
- Game state lives client-side in localStorage (`src/lib/engine.ts`); the AI game master is a stateless server function (`src/lib/ai/gm.functions.ts` → `gm.server.ts`) that receives a serialized state each turn — no backend database needed for single-player saves.
- The library (`src/lib/library.ts`) is deterministic from seeds so citations always resolve to the same sentence; keep it pure.
- All visuals use the four-ink tokens (paper, ink, indigo, vermilion) in `src/styles.css`; location art and maps are procedural SVG, not generated images.
