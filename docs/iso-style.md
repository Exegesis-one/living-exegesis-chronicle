# Stylized isometric look (display only, after the bake; never touches the simulation or hash)

Reference set from Tony (8 images, 2026-12-08). Common points, as rules:
1. Few large plateaus, each a flat grass top with a light turf rim, then one smooth rock/earth cliff face (big stones, not a repeating brick). No one-tile steps.
2. Levels are linked by one stair, ramp or bridge per seam; that link is also the walkable path. Gentle hills render as continuous slopes into a plateau; only steep drops get a cliff.
3. Pale winding path ribbons that follow where people actually walk; water sits below plateaus with a dark inner edge and a bright rim.
4. Rounded painted forms: clustered lumpy tree canopies (light top, dark underside), smooth rounded rocks, one soft light direction with long shadows.
5. Warm limited palette: green, terracotta, stone grey, teal water; roofs are the accent.
6. Small props on plateaus (fences, flowers, stones, pots) give each plateau character.

Current look (screenshot 2026-12-08): ground quantized to many one-tile steps, each with its own brick-pattern wall; pixelation and dither on top (`PIXEL` in cached-isometric-layer.ts; `broadGround`, `settleTerraces`, `applyTileRules` in isometric-scene.ts).

Build order:
1. Plateau pass: merge height levels into few broad regions (majority filter, minimum area), keep true coast and river edges; ramp or stair at each seam where the real ground changes gradually (reuse `passageBetween`); cliffs only on plateau edges.
2. Cliff and turf rendering: light turf rim, smooth face, one large-stone texture.
3. Painterly pass in place of pixelation: smoothing filter, warm palette, one light direction, soft shadows.
4. Trees, rocks, path ribbons, props, drawn last on top of the terrain.
Behind a switch with the old look kept. Prototype first: one curated world as a still image, compared with the screenshot.
