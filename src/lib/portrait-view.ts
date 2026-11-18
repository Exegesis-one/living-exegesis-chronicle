// The portrait of a person: their own body, built by the same creature drawing the territory uses (territory-creature.ts) from their world's body plan and their own loci (build, age, health, display
// and brood organs, dress, marks), then painted to a canvas from the front, a little turned, with flat light and an ink edge. Nothing here is chosen for looks: a different body plan, build or age is a
// different picture. Visual only; nothing is saved.
import { Mesh } from './territory-models';
import { creature, type Show } from './territory-creature';
import type { BodyPlan } from './native-bodyplan';
import type { Appearance } from './native-appearance';

export interface Plate { pos: Float32Array; col: Uint8Array; n: number; min: [number, number, number]; max: [number, number, number] }
export function plateOf(id: string, plan: BodyPlan, app: Appearance | undefined, show: Show): Plate {
  const m = new Mesh(); m.at(0, 0, 0, 0, id); creature(m, id, app, plan, show, plan.size);
  const pos = Float32Array.from(m.pos), col = Uint8Array.from(m.col), n = pos.length / 6, min: [number, number, number] = [1e9, 1e9, 1e9], max: [number, number, number] = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = pos[i * 6 + k]!; if (v < min[k]!) min[k] = v; if (v > max[k]!) max[k] = v; }
  return { pos, col, n, min, max };
}

/** Paint the plate: painter's order, one flat colour a facet, lit from above and the left, an ink edge, a soft ground shadow. `turn` is radians about the upright axis (0 faces us). */
export function paintPlate(ctx: CanvasRenderingContext2D, W: number, H: number, p: Plate, turn: number, ink = '#1c2338') {
  ctx.clearRect(0, 0, W, H);
  const cx = (p.min[0] + p.max[0]) / 2, cz = (p.min[2] + p.max[2]) / 2;
  const cos = Math.cos(turn), sin = Math.sin(turn), tilt = 0.16, ct = Math.cos(tilt), st = Math.sin(tilt);
  // Fit what is actually in view: project the vertices at unit scale, then size and place the figure to fill the box.
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < p.n; i++) { const dx = p.pos[i * 6]! - cx, dz = -(p.pos[i * 6 + 2]! - cz), ry = p.pos[i * 6 + 1]! - p.min[1], rx = dx * cos + dz * sin, rz = -dx * sin + dz * cos, sy = ry * ct - rz * st; if (rx < x0) x0 = rx; if (rx > x1) x1 = rx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy; }
  const scale = Math.min(W * 0.86 / Math.max(1e-6, x1 - x0), H * 0.82 / Math.max(1e-6, y1 - y0)), ox = W / 2 - ((x0 + x1) / 2) * scale, oy = H * 0.92 + y0 * scale;
  // The body's own +z is forward; a turn of 0 shows it facing the viewer, so the viewer looks down -z.
  const view = (x: number, y: number, z: number): [number, number, number] => { const dx = x - cx, dz = -(z - cz), rx = dx * cos + dz * sin, rz = -dx * sin + dz * cos, ry = y - p.min[1]; return [ox + rx * scale, oy - (ry * ct - rz * st) * scale, rz * ct + ry * st]; };
  const sr = (x1 - x0) * scale * 0.55, g = ctx.createRadialGradient(ox, oy, 4, ox, oy, sr); g.addColorStop(0, 'rgba(28,35,56,0.28)'); g.addColorStop(1, 'rgba(28,35,56,0)');
  ctx.save(); ctx.translate(0, 0); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ox, oy + 4, sr, sr * 0.22, 0, 0, 7); ctx.fill(); ctx.restore();
  const tris: { z: number; a: [number, number, number]; b: [number, number, number]; c: [number, number, number]; fill: string }[] = [];
  const L = [-0.45, 0.8, 0.4], ll = Math.hypot(L[0]!, L[1]!, L[2]!);
  for (let i = 0; i + 2 < p.n; i += 3) {
    const v = [0, 1, 2].map(k => view(p.pos[(i + k) * 6]!, p.pos[(i + k) * 6 + 1]!, p.pos[(i + k) * 6 + 2]!)) as [number, number, number][];
    const nx = p.pos[i * 6 + 3]!, ny = p.pos[i * 6 + 4]!, nz = p.pos[i * 6 + 5]!, rnx = nx * cos + -nz * sin, rnz = -nx * -sin + -nz * cos; // the normal turned the same way
    const facing = rnz * ct + ny * st; if (facing < -0.05) continue; // turned away
    const lit = Math.max(0, (rnx * L[0]! + (ny * ct - rnz * st) * L[1]! + rnz * L[2]!) / ll), k = 0.74 + 0.5 * lit;
    const c = (j: number) => Math.min(255, Math.round(p.col[(i * 1) * 4 + j]! * k));
    tris.push({ z: (v[0]![2] + v[1]![2] + v[2]![2]) / 3, a: v[0]!, b: v[1]!, c: v[2]!, fill: `rgb(${c(0)},${c(1)},${c(2)})` });
  }
  tris.sort((a, b) => b.z - a.z); ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(0.6, scale * 0.012); ctx.strokeStyle = ink;
  for (const t of tris) { ctx.fillStyle = t.fill; ctx.beginPath(); ctx.moveTo(t.a[0], t.a[1]); ctx.lineTo(t.b[0], t.b[1]); ctx.lineTo(t.c[0], t.c[1]); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 0.55; ctx.stroke(); ctx.globalAlpha = 1; }
}
