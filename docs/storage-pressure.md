# Do the people need storage? (plan, nothing run yet)

Finding from reading the code: the machinery for storage already exists and is default off.
- `REGIME` (native-regime.ts): good, lean and famine years from a slow hidden cycle and chance; signs before a hard season; people who read the signs lay food by (`cache`, spoils slower with vessels); a lean year eats stores. `REGIME.BLIND` is a built-in control where nobody prepares.
- `STOCK` (native-stock.ts): food set down at a place stays there, spoils at that place's rate, anyone there can take it; who gives and takes is learned from being fed, never assigned.
- Calendar (calendar.ts): seasons from the IAS (amplitude `amp`, flare, fruit rot rate).
- The curated-world people run (docs/curation.md, "People in the curated worlds") used `ALL=1` without `REGIME=1` or `STOCK=1`. ALL does not switch them on. So those worlds had no hard seasons to store against: the lack of a town there says nothing about storage.

What "need storage" must mean here, measurable and not assigned: with preparation switched off (BLIND), people suffer measurably more in lean and famine years than with it on. If BLIND does about as well, storage is not needed in that world and the pressure is too weak.

Test (when the machine is free; one bake at a time because of memory):
1. Seed 14 and 26, `ALL=1 INTENT=1 INTENTMAKE=1 REGIME=1 STOCK=1`, MAXTICKS 6000, against the same with `REGIME_BLIND`/BLIND and against REGIME off. Compare: deaths per lean/famine year, median life, population, share with a cache, pile peak, takers and givers.
2. Seasonality varies by world (IAS: low-geothermal worlds have near-zero swing, per calendar.ts). A world with no swing has no reason to store; curated finalists should be chosen for enough seasonal swing, as a scorecard column, not tuned in.
3. If BLIND does as well: raise the pressure through conditions only (longer or deeper lean seasons via REGIME.LEAN/FAMINE, faster spoilage of fresh food so only prepared food lasts), never by instructing anyone to store.
4. Then, and only then, look at whether a town forms (people staying where the pile is).
