# Isometric opening and living world

- Replace the old 2D opening canvas with a lightweight isometric territory made from the same world map, evolved organisms and recorded settlements used in play.
- Drive a four-part visual reveal from the existing recorded opening frames: land relief and connected water, plants, animals, then buildings and residents. This remains a projection; it creates no history or species.
- Sharpen the world renderer into crisp two-tone lighting with restrained surface grain, clearer foam/current lines and reduced distance haze.
- Add articulated lower-limb stepping and body cadence for walking residents and wildlife while keeping motion on the graphics card and respecting reduced-motion settings.
- Add focused tests for opening order, final fully formed state, and walk-cycle displacement. Verify the opening and populated world on desktop and phone-sized previews, including console errors and scene readiness.
- Resolve the carried-over strict type errors in `native-technique.ts` and update the roadmap/architecture notes.
