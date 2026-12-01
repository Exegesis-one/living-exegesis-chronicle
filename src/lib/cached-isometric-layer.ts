export interface DepthEntry { depth: number }
export interface RasterBox { x: number; y: number; w: number; h: number }

/** Chunky sprite look (graphic posit, display only). Art is redrawn on a grid PX times coarser, edges are made hard (no soft fringe),
 * colour falls to a few steps per channel with a small ordered dither so a gradient reads as bands of pixels, and a standing object
 * gets a one-pixel dark edge in its own hue. The picture is then scaled back up without smoothing, so every art pixel is a clean square. */
export const PIXEL = { on: true, /** world pixels per art pixel (tiles) */ px: 3, /** world pixels per art pixel (people, beasts, small props) */ small: 2, /** steps per colour channel */ levels: 6, /** dither strength in steps (0 = flat bands) */ dither: 0, /** how dark the outside edge is */ edge: 0.5 };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Canvases are costly to create, and two of the three a layer needs are only scratch space: one of each is kept and reused.
const scratchPad: Record<string, HTMLCanvasElement> = {};
const scratch = (name: string) => (scratchPad[name] ??= document.createElement('canvas'));
/** Returns the picture and how many art pixels of outline were added on every side (so the caller can move it back by that much). */
export function pixelate(src: HTMLCanvasElement, px: number, outline: boolean): HTMLCanvasElement & { pad?: number } {
  const pad = outline ? 1 : 0, w0 = Math.max(1, Math.ceil(src.width / px)), h0 = Math.max(1, Math.ceil(src.height / px)), w = w0 + 2 * pad, h = h0 + 2 * pad;
  const low = scratch('low'); low.width = w0; low.height = h0;
  const lc = low.getContext('2d', { willReadFrequently: true }); if (!lc) return src;
  lc.imageSmoothingEnabled = true; lc.imageSmoothingQuality = 'high'; lc.drawImage(src, 0, 0, w0, h0);
  const img = lc.getImageData(0, 0, w0, h0), d = img.data, L = PIXEL.levels - 1;
  const res = document.createElement('canvas'); res.width = w; res.height = h; const rc = res.getContext('2d', { willReadFrequently: true }); if (!rc) return src;
  const outImg = rc.createImageData(w, h), o = outImg.data, solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w0 && y < h0 && d[(y * w0 + x) * 4 + 3]! >= 110;
  for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) {
    const i = (y * w0 + x) * 4, j = ((y + pad) * w + x + pad) * 4, a = d[i + 3]!;
    // A soft shadow stays a shadow: one flat dark tone at partial strength, never a fringe of the object's own colour.
    if (a < 110) { if (outline && a >= 22) { o[j] = 20; o[j + 1] = 16; o[j + 2] = 12; o[j + 3] = 70; } continue; }
    o[j + 3] = 255;
    const t = (BAYER[(y & 3) * 4 + (x & 3)]! / 16 - 0.47) * PIXEL.dither;
    // Light and dark fall to a few bands while hue and saturation are kept (stepping each channel on its own turns pale greys pink).
    const r = d[i]!, g = d[i + 1]!, b = d[i + 2]!, lum = 0.3 * r + 0.59 * g + 0.11 * b, ql = Math.max(0, Math.min(255, Math.round(Math.round(lum / 255 * L + t) / L * 255))), k = lum < 1 ? 0 : ql / lum;
    o[j] = Math.min(255, Math.round(r * k + (lum < 1 ? ql : 0))); o[j + 1] = Math.min(255, Math.round(g * k + (lum < 1 ? ql : 0))); o[j + 2] = Math.min(255, Math.round(b * k + (lum < 1 ? ql : 0)));
  }
  if (outline) {
    const mark: number[] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (y * w + x) * 4; if (o[j + 3]! >= 200) continue; const near = [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([dx, dy]) => solid(x - pad + dx!, y - pad + dy!) ? ((y + dy!) * w + x + dx!) * 4 : -1).filter(q => q >= 0); if (near.length) mark.push(j, near[0]!); }
    for (let k = 0; k < mark.length; k += 2) { const j = mark[k]!, q = mark[k + 1]!; for (let c = 0; c < 3; c++) o[j + c] = Math.round(o[q + c]! * (1 - PIXEL.edge)); o[j + 3] = 255; }
  }
  rc.putImageData(outImg, 0, 0);
  const out = document.createElement('canvas') as HTMLCanvasElement & { pad?: number }; out.width = w * px; out.height = h * px;
  const oc = out.getContext('2d'); if (!oc) return src; oc.imageSmoothingEnabled = false; oc.drawImage(res, 0, 0, w * px, h * px); out.pad = pad * px;
  return out;
}
/** Rasterize once with printer bleed included; the frame loop never calls paint. */
export function bakeIsometricLayer(box: RasterBox, paint: (ctx: CanvasRenderingContext2D) => void, style?: { px?: number; outline?: boolean }) {
  // With the pixel look the canvas origin sits on the art grid, so a shape snapped to that grid (iso-wall-art.ts) lands on whole art pixels in every layer.
  const g = PIXEL.on && style ? (style.px ?? PIXEL.px) : 1, x = Math.floor((box.x - 3) / g) * g, y = Math.floor((box.y - 6) / g) * g;
  const keep = !(PIXEL.on && style), image = keep ? document.createElement('canvas') : scratch('src');
  image.width = Math.ceil((Math.ceil(box.x + box.w) - x + 3) / g) * g;
  image.height = Math.ceil((Math.ceil(box.y + box.h) - y + 10) / g) * g;
  const ctx = image.getContext('2d', keep ? undefined : { willReadFrequently: true });
  if (!ctx) return null;
  ctx.translate(-x, -y); paint(ctx);
  if (PIXEL.on && style) { const px = style.px ?? PIXEL.px, art = pixelate(image, px, !!style.outline), pad = art.pad ?? 0; return { image: art, x: x - pad, y: y - pad, w: art.width, h: art.height }; }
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