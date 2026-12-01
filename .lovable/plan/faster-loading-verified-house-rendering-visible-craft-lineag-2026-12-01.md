# Faster loading, verified house rendering, visible craft lineage (seed 34 / Johnstown)

Limits that hold throughout: no edits to `src/lib/native-*.ts`, nothing in `public/worlds` rebaked or edited, determinism unchanged. Every step is measured in Chromium at desktop speed and at 4x CPU throttle, before and after, and gets its own small commit.

## Step 0 — Baseline measurement (before any change)
- Playwright script under `/tmp/browser/perf/`: CDP `Emulation.setCPUThrottlingRate` 1 and 4, a PerformanceObserver for `longtask` injected before navigation, `performance.memory` / CDP heap at interactive, and time to first interactive (scene canvas painted and player responds to a key).
- Routes: `/play?seed=34` and `/amnesiac?seed=34`, cold (IndexedDB cleared) and warm.
- Record: longest task, count of tasks over 50 ms and over 100 ms, TTI, heap. Results kept in a table for the final report.

## Part 1 — Load stalls
1. **Parse off the main thread.** Add `open-play` and `open-static` messages to the existing `world-host-worker.ts`: fetch, stream-decompress (`DecompressionStream`), `JSON.parse`, `migrateWorld` / `unpackWorld` all inside the worker. Progress is posted from the real byte count read off the stream against Content-Length (compressed bytes). `play-load.ts` `fetchPlayPack` and `static-worlds.ts` `fetchStaticWorld` become thin clients of it. Returning the result: the light pack is posted back (structured clone, measured; if its clone itself creates a long task, it is sent in chunks the way `chunkWorld` already does). The full world stays held in the worker.
2. **/amnesiac opens from the light pack.** `amnesiac.tsx` shows the scene from `seed-N.play` first; the full world loads in the worker behind it. Person-level history (life events, episodes, records, speech) is asked for from the worker by id when a person, record or conversation is opened, with the existing "still recalling" state until it arrives. `nativeReadiness` runs in the worker. Every current screen is walked through in the browser afterwards to confirm it still works; any screen that genuinely needs the whole world waits for the worker's full world rather than being changed.
3. **No save on every open.** Remove the unconditional `saveNativeWorld(baked)` on load; a baked world is re-fetchable, so it is saved only after it actually changes (advance / rest / sleep / enter), from inside the worker, never awaited by the UI. Saved-game load path stays as is.
4. **Per-frame costs.** Profile 10 s of walking in Johnstown with CDP tracing on SpriteTerrain (and IsoTerrain / GlobeTerrain where reachable). Cheap fixes only: memoize `buildingPlan`, `homeWealth`, tech roots per world identity (WeakMap keyed on the world object, matching the project's array-identity cache rule), keep them out of the draw loop, and skip drawing buildings whose box is off screen. Anything bigger is reported, not fixed.

Target: interactive under ~1 s desktop, under ~3 s at 4x, no main-thread task over 100 ms during load. If parse of 61 MB in the worker plus posting it back can't meet 3 s throttled, that is reported with the numbers.

## Part 2 — House rendering in Johnstown
- Open seed 34 at tick 8192, screenshot crops of homes around the starting town at 1x and 2x.
- Check, against `building-grammar.ts` / `isometric-architecture.ts`:
  - flue hearth → chimney with thin smoke; ring/pit/bank/open → roof smoke, no chimney.
  - wealth rank > 0.7 → better shelter material, ridge finial, trimmed eaves, painted door surround; < 0.3 → roof patches, propped corner; nothing ornamental on halls or workshops.
  - different builder lineages → visibly different pitch, wall raise, width, trim colour.
- Fix what the screenshots show: overlap, clipping, draw order (smoke after roof), finial anchored to the actual ridge point, and any frame-time regression measured against Step 0.
- Tests in `src/test/building-grammar.test.ts`: hearth kind → chimney flag and smoke origin; wealth grade thresholds; ornament only on homes; two lineages give different plans.

## Part 3 — Show hearth, joined and learned practices
- Find where a person's or settlement's techniques/craft are listed (resident card / conversation craft lines, settlement view) and add, per technique, one plain line built only from its record:
  - `mix` → "joined from <maker's way> and <mixed way>" using the named techniques.
  - `far` → "learned from someone at <site name>".
  - `from` / `gen` → "handed down from <name>, <n> hands back".
  - hearth domain shows its existing name (open fire, fire-pit, ring hearth, flued hearth, banked common fire).
- Lines appear only when the field exists; nothing is phrased beyond what the record says. Small test for the line builder.

## Technical details
- Files: `src/lib/world-host-worker.ts`, `src/lib/world-host.ts`, `src/lib/play-load.ts`, `src/lib/static-worlds.ts`, `src/routes/amnesiac.tsx`, `src/routes/play.tsx`, `src/components/exegesis/SpriteTerrain.tsx` (+ IsoTerrain/GlobeTerrain only if profiled costs are there), `src/lib/isometric-architecture.ts`, `src/lib/building-grammar.ts`, the craft-listing component(s), new `src/lib/tech-lineage-line.ts`, tests.
- `native-technique.ts` is read for the `Tech` shape only, never edited.
- Final report: before/after table per route and throttle level, profile top costs, and what was not fixed and why.
