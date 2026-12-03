// Bold plants for the 3/4 ground view (display only): a tree is a trunk under a canopy of overlapping lobes, lit from the upper left and dark under the right;
// a bush is the same low and wide; a tuft is a fan of blades. Size and colour come from the plant's own lineage (passed in); lobes are placed by the plant's seed.
type RGB = readonly number[];
const rgb = (c: RGB, k = 1) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(' ')})`;
const unit = (text: string) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
export function paintPlant(ctx: CanvasRenderingContext2D, kind: 'tree' | 'bush' | 'tuft', x: number, y: number, s: number, col: RGB, seed: string, wood: RGB = [96, 66, 40]) {
  const r = (k: string) => unit(`${seed}:${k}`);
  ctx.save(); ctx.fillStyle = 'rgb(20 16 12 / .28)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 1, (kind === 'tree' ? 13 : 9) * s + 2, 4 * s + 1.5, 0, 0, Math.PI * 2); ctx.fill();
  if (kind === 'tuft') {
    for (let i = 0; i < 6; i++) { const a = -1.1 + i * .44 + r('a' + i) * .2, len = (7 + r('l' + i) * 5) * s + 2; ctx.strokeStyle = rgb(col, i % 2 ? 1.15 : .8); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + (i - 2.5) * 1.2, y); ctx.lineTo(x + (i - 2.5) * 1.2 + Math.sin(a) * len, y - Math.cos(a) * len); ctx.stroke(); }
    ctx.restore(); return;
  }
  const tall = kind === 'tree', trunkH = tall ? 11 * s + 4 : 0, R = (tall ? 11 : 9) * s + 3, top = y - trunkH;
  if (tall) {
    const tw = 3 * s + 1.5; ctx.fillStyle = rgb(wood, .8); ctx.beginPath(); ctx.moveTo(x - tw * 1.3, y); ctx.lineTo(x - tw * .6, top); ctx.lineTo(x + tw * .6, top); ctx.lineTo(x + tw * 1.3, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgb(wood, .5); ctx.beginPath(); ctx.moveTo(x + tw * .1, y); ctx.lineTo(x + tw * .15, top); ctx.lineTo(x + tw * .6, top); ctx.lineTo(x + tw * 1.3, y); ctx.closePath(); ctx.fill();
  }
  const n = tall ? 5 : 4, lobes = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + r('o') * 2; return { cx: x + Math.cos(a) * R * .55 * (i ? 1 : 0), cy: top - R * (tall ? .85 : .55) + Math.sin(a) * R * .35 * (i ? 1 : 0) - (i === n - 1 ? R * .25 : 0), rr: R * (i ? .62 + r('r' + i) * .12 : .85) }; });
  ctx.fillStyle = rgb(col, .58);
  for (const l of lobes) { ctx.beginPath(); ctx.arc(l.cx + 1.6, l.cy + 2, l.rr, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = rgb(col, .34); ctx.lineWidth = Math.max(.8, s);
  for (const l of lobes) { ctx.beginPath(); ctx.arc(l.cx + 1.6, l.cy + 2, l.rr, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = rgb(col, .88);
  for (const l of lobes) { ctx.beginPath(); ctx.arc(l.cx, l.cy, l.rr, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = rgb(col, 1.28); for (const l of lobes) { ctx.beginPath(); ctx.arc(l.cx - l.rr * .22, l.cy - l.rr * .25, l.rr * .62, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = rgb(col, 1.5); for (let i = 0; i < 5; i++) { const l = lobes[i % n]!; ctx.beginPath(); ctx.arc(l.cx - l.rr * (.1 + r('h' + i) * .5), l.cy - l.rr * (.3 + r('v' + i) * .4), 1.6 * s + .8, 0, Math.PI * 2); ctx.fill(); }
  const canopy = new Path2D();
  for (const l of lobes) { canopy.moveTo(l.cx + l.rr, l.cy); canopy.arc(l.cx, l.cy, l.rr, 0, Math.PI * 2); }
  ctx.save(); ctx.clip(canopy);
  const sheen = ctx.createLinearGradient(x - R, top - R, x + R, top + R);
  sheen.addColorStop(0, 'rgb(255 255 255 / .3)'); sheen.addColorStop(.38, 'transparent'); sheen.addColorStop(1, 'rgb(0 0 0 / .2)');
  ctx.fillStyle = sheen; ctx.fillRect(x - R, top - R * 1.5, R * 2, R * 2.8);
  const crown = lobes[0]!;
  ctx.strokeStyle = 'rgb(255 255 255 / .82)'; ctx.globalAlpha = .68; ctx.lineWidth = Math.max(.9, s * 1.1); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(crown.cx - crown.rr * .14, crown.cy - crown.rr * .12, crown.rr * .5, crown.rr * .24, -.35, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  ctx.restore();
  ctx.restore();
}
