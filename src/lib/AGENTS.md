## src/lib rules
- Conflict rules live in browser-safe `src/lib/conflict.ts`; optional wound/guard fields preserve old saves, and a saved pending outcome captures its own citation before editable journal inscription so consequences apply only once.
- Cited items live in the optional top-level Amnesiac item collection; pure `src/lib/inventory.ts` owns creation, validated single-owner transfers and equipment markers without automatic stat bonuses, preserving old saves and preventing duplicate inventories.
- Social bookkeeping and question rules live in browser-safe `src/lib/social.ts`; optional resident vectors and bounded cited question pools preserve legacy saves, while active atlas ticks select nearby residents or structures without changing player readings.
- Trade tiers and trade-specific questions live in `src/lib/social.ts`; foundational memories, retelling and myth thresholds live in pure `src/lib/memory.ts`; legacy residents recover memories only from their own saved name citation.
- Infill draws from mosaic analogue pools with optional terrain-matched fauna in `src/lib/atlas.ts`; trades map to specific workshop uses (`TRADE_BUILDINGS`).
- Livelihoods, tales and beliefs live in pure `src/lib/livelihood.ts` (optional fields, rotating active-tick slice) and feed council grounds, keeping reasoning deterministic.
- Encounter rubric (intents, trade lore, needs), possessions and believed stories live in pure `src/lib/rubric.ts`/`livelihood.ts`; player-question transcripts are never quoted back as memories.
- Regional master myth and reply composition live in pure `src/lib/mythos.ts`; the myth is derived on demand from the opening triangle (no saved field), and replies are slot-composed from the player's own words so conversations stay offline yet unscripted.
