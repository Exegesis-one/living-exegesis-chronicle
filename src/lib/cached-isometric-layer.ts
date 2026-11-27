export interface DepthEntry { depth: number }
export interface RasterBox { x: number; y: number; w: number; h: number }

/** Rasterize once with printer bleed included; the frame loop never calls paint. */
export function bakeIsometricLayer(box: RasterBox, paint: (ctx: CanvasRenderingContext2D) => void) {
  const x = Math.floor(box.x) - 3, y = Math.floor(box.y) - 6;
  const image = document.createElement('canvas');
  image.width = Math.ceil(box.x + box.w) - x + 3;
  image.height = Math.ceil(box.y + box.h) - y + 10;
  const ctx = image.getContext('2d');
  if (!ctx) return null;
  ctx.translate(-x, -y); paint(ctx);
  return { image, x, y, w: image.width, h: image.height };
}

/** Merge sorted scenery and walkers. Each transparent layer composites exactly once. */
export function composeIsometricDepth<S extends DepthEntry, W extends DepthEntry>(
  scenery: readonly S[], walkers: readonly W[], drawScenery: (s: S) => void, drawWalker: (w: W) => void,
) {
  let next = 0;
  for (const walker of walkers) {
    while (next < scenery.length) {
      const layer = scenery[next];
      if (!layer || layer.depth > walker.depth) break;
      drawScenery(layer); next++;
    }
    drawWalker(walker);
  }
  for (; next < scenery.length; next++) {
    const layer = scenery[next]; if (layer) drawScenery(layer);
  }
}