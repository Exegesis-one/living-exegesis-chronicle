# Chunky, substantial world style

Rebuild how the world's land, plants, creatures, people and homes are drawn toward the approved preview: thick weighty shapes, soft colour shading within each surface, crisp two-tone shadows and dark woodblock ink outlines. Every shape still comes from each world's own biology, rocks and records; nothing new is saved.

## What changes for you
- **Land:** terraced, block-edged ground with thick cliff faces showing layered rock bands, instead of thin smooth slopes. Shorelines get bold white foam lips.
- **Plants:** fewer, fatter parts: thick trunks, bulbous canopies and pods built from the plant's own evolved shape, so a fungal world still looks fungal, just heavier.
- **Creatures and people:** stocky, wide-set bodies with thick limbs and bigger heads, keeping each lineage's body plan, colours and marks. The stepping walk stays.
- **Homes:** thick walls, overhanging chunky roofs and heavy door frames.
- **Outlines:** a steady dark ink line around every shape, not just on edge-on ridges.
- **Speed:** chunkier forms use fewer pieces, so the close-up world should get lighter, not heavier.

## Technical details
- `territory-models.ts`: add a "chunk" pass—inflate radii (~1.3–1.6x), shorten/thicken limbs and trunks, cap parts per organism, round-bevel boxes for buildings; keep MIN_SEG/MIN_RINGS but lower limb divisions. Gradients stay per-vertex (underside→crown).
- `territory-gl.ts` fragment shader: two hard bands (lit/shadow, cool shadow), keep soft within-band gradient from vertex colour, drop surface grain further; stronger constant-width rim ink plus a back-face inverted-hull outline pass for models.
- Terrain mesh: quantize heights into terraces for display only (saved heights unchanged), with steep riser faces coloured by existing strata.
- Portraits already use angular woodblock planes; widen their proportions to match.
- Tests: mesh-budget test (triangle count per organism falls), terrace display never alters saved height, outline pass present. Browser check on Seeds 3 and 19.
