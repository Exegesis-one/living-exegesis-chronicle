import { organismDrawing } from './organism-drawing';
import type { OrganismExpression, OrganismInk } from './organism-expression';
import { paintWoodblock } from './paint-woodblock';
import type { WoodblockPlate } from './person-woodblock';
import { addTokenStops, PIGMENT_STOPS } from './color-gradation';

export interface Sprite { image: HTMLCanvasElement; aspect: number }
const organisms = new WeakMap<OrganismExpression, Sprite[]>(), people = new WeakMap<WoodblockPlate, Sprite[]>();
/** Trim every animation frame by one shared box so feet and bounds never jump between frames. */
function trimShared(canvases: HTMLCanvasElement[]): Sprite[] {
  let left = Infinity, right = -1, top = Infinity, bottom = -1;
  for (const canvas of canvases) {
    const data = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data; if (!data) continue;
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) if ((data[(y * canvas.width + x) * 4 + 3] ?? 0) > 15) { if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y; }
  }
  if (right < left) return canvases.map(c => trim(c));
  return canvases.map(canvas => {
    const out = document.createElement('canvas'); out.width = right - left + 3; out.height = bottom - top + 3;
    out.getContext('2d')?.drawImage(canvas, left, top, right - left + 1, bottom - top + 1, 1, 1, out.width - 2, out.height - 2);
    return { image: out, aspect: out.width / out.height };
  });
}
/** Trim transparent printer margins so the lowest actual cut touches ground. */
function trim(canvas: HTMLCanvasElement): Sprite {
  const ctx = canvas.getContext('2d'); if (!ctx) return { image: canvas, aspect: canvas.width / canvas.height };
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let left = canvas.width, right = 0, top = canvas.height, bottom = 0;
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) if ((data[(y * canvas.width + x) * 4 + 3] ?? 0) > 15) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
  if (left > right) return { image: canvas, aspect: 1 };
  const out = document.createElement('canvas'); out.width = right - left + 3; out.height = bottom - top + 3;
  out.getContext('2d')?.drawImage(canvas, left, top, right - left + 1, bottom - top + 1, 1, 1, out.width - 2, out.height - 2);
  return { image: out, aspect: out.width / out.height };
}
export function personSprites(plate: WoodblockPlate): Sprite[] {
  const hit = people.get(plate); if (hit) return hit;
  const css = getComputedStyle(document.documentElement), paper = css.getPropertyValue('--paper').trim(), ink = css.getPropertyValue('--ink').trim();
  const frames = trimShared(Array.from({ length: 4 }, (_, frame) => {
    const image = document.createElement('canvas'); image.width = 144; image.height = 196;
    const ctx = image.getContext('2d'); if (!ctx) return image;
    let limb = 0, arm = 0;
    // Translate separate inherited carvings; never replace them with a human
    // skeleton. Garments and held tools remain the resident's actual holdings.
    const blocks = plate.blocks.map(b => {
      const side = b.feature === 'limb' ? limb++ % 2 : arm++ % 2;
      const step = Math.sin(frame * Math.PI / 2 + side * Math.PI);
      return b.feature === 'limb' || b.feature === 'arm' || b.feature === 'fingers' ? { ...b, x: b.x + step * (b.feature === 'limb' ? 5 : -3), y: b.y - Math.max(0, step) * 2 } : b;
    });
    paintWoodblock(ctx, image.width, image.height, { ...plate, blocks });
    // A second translucent pigment pass and sparse gouges give the small world
    // figures the same printed grain as their portraits without changing anatomy.
    ctx.save(); ctx.globalCompositeOperation = 'source-atop';
    const glaze = ctx.createLinearGradient(0, 0, image.width, image.height);
    PIGMENT_STOPS.forEach((t, i) => glaze.addColorStop(t, i < 3
      ? `color-mix(in srgb, ${paper} ${20 - i * 3}%, transparent)`
      : `color-mix(in srgb, ${ink} ${5 + i * 2}%, transparent)`));
    ctx.fillStyle = glaze; ctx.fillRect(0, 0, image.width, image.height);
    const bloom = ctx.createRadialGradient(image.width * .34, image.height * .24, 2, image.width * .42, image.height * .38, image.height * .7);
    PIGMENT_STOPS.forEach((t, i) => bloom.addColorStop(t, `color-mix(in srgb, ${i < 3 ? paper : ink} ${Math.max(2, 10 - i)}%, transparent)`));
    ctx.fillStyle = bloom; ctx.fillRect(0, 0, image.width, image.height);
    ctx.strokeStyle = `color-mix(in srgb, ${ink} 18%, transparent)`; ctx.lineWidth = .45;
    for (let y = 8; y < image.height; y += 11) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(image.width, y - 13); ctx.stroke(); }
    ctx.restore();
    return image;
  }));
  people.set(plate, frames); return frames;
}
export function organismSprites(e: OrganismExpression, ink: string, paper: string): Sprite[] {
  const hit = organisms.get(e); if (hit) return hit;
  const d = organismDrawing(e), [x, y, w, h] = d.box;
  const pigment = `rgb(${d.pigment.join(' ')})`, tones: Record<OrganismInk, string> = {
    body: pigment, support: `color-mix(in srgb, ${pigment} 70%, ${ink})`, organ: `color-mix(in srgb, ${pigment} 80%, ${paper})`, display: pigment, eye: ink,
  };
  const frames = trimShared(Array.from({ length: e.phenotype.niche === 'ingestor' ? 4 : 1 }, (_, frame) => {
    const image = document.createElement('canvas'); image.width = 192; image.height = 224;
    const ctx = image.getContext('2d'); if (!ctx) return image;
    const s = Math.min(184 / w, 216 / h); ctx.translate((192 - w * s) / 2 - x * s, (224 - h * s) / 2 - y * s); ctx.scale(s, s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const seen = new Set<string>(); let limb = 0;
    for (const cut of d.cuts) {
      if (seen.has(cut.d + cut.ink)) continue; seen.add(cut.d + cut.ink);
      ctx.save();
      if (/limb|foot|leg/.test(cut.kind)) { const phase = (limb++ % 2) * Math.PI, step = Math.sin(frame * Math.PI / 2 + phase); ctx.translate(step * 1.3, -Math.max(0, step) * .6); }
      const path = new Path2D(cut.d), wash = ctx.createLinearGradient(x, y, x + w * .75, y + h);
      addTokenStops(wash, tones[cut.ink], paper, ink);
      // A broad pigment edge gives evolved foliage and display organs volume;
      // it expands their retained cuts rather than adding stock leaves or limbs.
      if (e.phenotype.niche === 'harvester' && /leaf|frond|crown|petal|display|branch|blade/.test(cut.kind)) {
        ctx.strokeStyle = tones[cut.ink]; ctx.lineWidth = Math.max(.2, 3.2 / s); ctx.stroke(path);
      }
      ctx.fillStyle = wash; ctx.strokeStyle = `color-mix(in srgb, ${ink} 78%, ${tones[cut.ink]})`; ctx.lineWidth = Math.max(.1, .85 / s); ctx.fill(path); ctx.stroke(path);
      // Fine engraved veins, fibres and surface hatching stay clipped to the
      // actual inherited part. Their rhythm is fixed, never random per frame.
      ctx.clip(path); ctx.strokeStyle = `color-mix(in srgb, ${cut.ink === 'eye' ? paper : ink} 30%, transparent)`;
      ctx.lineWidth = Math.max(.08, .38 / s); ctx.globalAlpha = cut.ink === 'eye' ? .35 : .65;
      const density = /leaf|frond|crown|petal|display/.test(cut.kind) ? 6 : 3;
      for (let g = 0; g < density; g++) {
        const gy = y + h * (g + 1) / (density + 1), slant = (g % 2 ? 1 : -1) * w * .08;
        ctx.beginPath(); ctx.moveTo(x + w * .08, gy); ctx.quadraticCurveTo(x + w * .48 + slant, gy - h * .06, x + w * .92, gy + h * .025); ctx.stroke();
      }
      ctx.restore();
    }
    return image;
  }));
  organisms.set(e, frames); return frames;
}