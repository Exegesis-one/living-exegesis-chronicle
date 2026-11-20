// The portrait of a person: their own body, built by the same creature drawing the territory uses (territory-creature.ts) from their world's body plan and their own loci (build, age, health, display
// and brood organs, dress, marks), then painted to a canvas from the front, a little turned, with flat light and an ink edge. Nothing here is chosen for looks: a different body plan, build or age is a
// different picture. Visual only; nothing is saved.
import { Mesh } from './territory-models';
import { creature, type Show } from './territory-creature';
import type { BodyPlan } from './native-bodyplan';
import type { Appearance } from './native-appearance';

export interface Plate { pos: Float32Array; col: Uint8Array; n: number; min: [number, number, number]; max: [number, number, number] }
/** Higher tessellation only for the inspected resident, not the whole terrain. */
class PortraitMesh extends Mesh {
  private surface: [number, number, number] | undefined;
  override tri(a: [number, number, number], b: [number, number, number], c: [number, number, number], rgb: [number, number, number]) {
    super.tri(a, b, c, this.surface ?? rgb);
  }
  override blob(x: number, y: number, z: number, rx: number, ry: number, rz: number, rgb: [number, number, number], jit = 0.18, seg = 7, rings = 4, tag = 0) {
    this.surface = rgb;
    super.blob(x, y, z, rx, ry, rz, rgb, 0, Math.max(seg, 24), Math.max(rings, 16), tag);
    this.surface = undefined;
  }
  override limb(a: [number, number, number], b: [number, number, number], r0: number, r1: number, rgb: [number, number, number], seg = 6) {
    this.surface = rgb;
    super.limb(a, b, r0, r1, rgb, Math.max(12, seg));
    this.surface = undefined;
  }
}
function meshPlate(m: Mesh, start = 0, end = m.pos.length): Plate {
  const pos = Float32Array.from(m.pos.slice(start, end)), col = Uint8Array.from(m.col.slice(start / 6 * 4, end / 6 * 4)), n = pos.length / 6;
  const min: [number, number, number] = [Infinity, Infinity, Infinity], max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) for (const k of [0, 1, 2] as const) { const v = pos[i * 6 + k]; if (v === undefined) continue; min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v); }
  return { pos, col, n, min, max };
}
export function portraitPairOf(id: string, plan: BodyPlan, app: Appearance | undefined, show: Show) {
  const m = new PortraitMesh(); m.at(0, 0, 0, 0, id);
  const bounds = creature(m, id, app, plan, { ...show, detail: true }, plan.size);
  return { body: meshPlate(m), face: plan.head && bounds.headEnd > bounds.headStart ? meshPlate(m, bounds.headStart, bounds.headEnd) : null };
}
export function plateOf(id: string, plan: BodyPlan, app: Appearance | undefined, show: Show): Plate {
  const m = new Mesh(); m.at(0, 0, 0, 0, id); creature(m, id, app, plan, show, plan.size);
  const pos = Float32Array.from(m.pos), col = Uint8Array.from(m.col), n = pos.length / 6, min: [number, number, number] = [1e9, 1e9, 1e9], max: [number, number, number] = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = pos[i * 6 + k]!; if (v < min[k]!) min[k] = v; if (v > max[k]!) max[k] = v; }
  return { pos, col, n, min, max };
}

/** Paint the plate: painter's order, one flat colour a facet, lit from above and the left, an ink edge, a soft ground shadow. `turn` is radians about the upright axis (0 faces us). */
export function paintPlate(ctx: CanvasRenderingContext2D, W: number, H: number, p: Plate, turn: number, ink = '#1c2338', smooth = false) {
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
  // Smooth vertex lighting on the inspected mesh: geometry stays identical.
  // Shared face normals average at a vertex; the linear light field over each
  // triangle is painted as a gradient rather than outlined like a carapace.
  const vertexNormals = new Map<string, number[]>();
  const keyAt = (i: number) => `${p.pos[i * 6]?.toFixed(5)},${p.pos[i * 6 + 1]?.toFixed(5)},${p.pos[i * 6 + 2]?.toFixed(5)}`;
  if (smooth) for (let i = 0; i < p.n; i++) {
    const key = keyAt(i), normal = vertexNormals.get(key) ?? [0, 0, 0];
    for (let k = 0; k < 3; k++) normal[k] = (normal[k] ?? 0) + (p.pos[i * 6 + 3 + k] ?? 0);
    vertexNormals.set(key, normal);
  }
  const gradients = new Map<string, CanvasGradient>();
  for (let i = 0; i + 2 < p.n; i += 3) {
    const v = [0, 1, 2].map(k => view(p.pos[(i + k) * 6]!, p.pos[(i + k) * 6 + 1]!, p.pos[(i + k) * 6 + 2]!)) as [number, number, number][];
    const nx = p.pos[i * 6 + 3]!, ny = p.pos[i * 6 + 4]!, nz = p.pos[i * 6 + 5]!, rnx = nx * cos + -nz * sin, rnz = -nx * -sin + -nz * cos; // the normal turned the same way
    const facing = rnz * ct + ny * st; if (facing < -0.05) continue; // turned away
    const lit = Math.max(0, (rnx * L[0]! + (ny * ct - rnz * st) * L[1]! + rnz * L[2]!) / ll), k = 0.74 + 0.5 * lit;
    const c = (j: number) => Math.min(255, Math.round(p.col[(i * 1) * 4 + j]! * k));
    const fill = `rgb(${c(0)},${c(1)},${c(2)})`, token = `${i}:${fill}`;
    if (smooth) {
      const lights = [0, 1, 2].map(j => {
        const q = vertexNormals.get(keyAt(i + j)) ?? [0, 1, 0], length = Math.hypot(q[0] ?? 0, q[1] ?? 0, q[2] ?? 0) || 1;
        const x = (q[0] ?? 0) / length, y = (q[1] ?? 0) / length, z = (q[2] ?? 0) / length;
        const rx = x * cos - z * sin, rz = x * sin - z * cos;
        return 0.74 + 0.5 * Math.max(0, (rx * (L[0] ?? 0) + (y * ct - rz * st) * (L[1] ?? 0) + rz * (L[2] ?? 0)) / ll);
      });
      const a = v[0], b = v[1], c0 = v[2];
      if (a && b && c0) {
        const dx1 = b[0] - a[0], dy1 = b[1] - a[1], dx2 = c0[0] - a[0], dy2 = c0[1] - a[1], det = dx1 * dy2 - dx2 * dy1;
        const l0 = lights[0] ?? k, l1 = lights[1] ?? k, l2 = lights[2] ?? k;
        if (Math.abs(det) > 0.0001) {
          const gx = ((l1 - l0) * dy2 - (l2 - l0) * dy1) / det, gy = (dx1 * (l2 - l0) - dx2 * (l1 - l0)) / det, norm = gx * gx + gy * gy;
          const low = Math.min(l0, l1, l2), high = Math.max(l0, l1, l2);
          if (norm > 0.000001 && high - low > 0.001) {
            const g = ctx.createLinearGradient(a[0] + gx * (low - l0) / norm, a[1] + gy * (low - l0) / norm, a[0] + gx * (high - l0) / norm, a[1] + gy * (high - l0) / norm);
            const colour = (light: number) => `rgb(${[0, 1, 2].map(j => Math.min(255, Math.round((p.col[i * 4 + j] ?? 0) * light))).join(',')})`;
            g.addColorStop(0, colour(low)); g.addColorStop(1, colour(high)); gradients.set(token, g);
          }
        }
      }
    }
    tris.push({ z: (v[0]![2] + v[1]![2] + v[2]![2]) / 3, a: v[0]!, b: v[1]!, c: v[2]!, fill: smooth ? token : fill });
  }
  tris.sort((a, b) => b.z - a.z); ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(0.6, scale * 0.012); ctx.strokeStyle = ink;
  for (const t of tris) { const fill = gradients.get(t.fill) ?? (smooth ? t.fill.slice(t.fill.indexOf(':') + 1) : t.fill); ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(t.a[0], t.a[1]); ctx.lineTo(t.b[0], t.b[1]); ctx.lineTo(t.c[0], t.c[1]); ctx.closePath(); ctx.fill(); ctx.strokeStyle = smooth ? fill : ink; ctx.globalAlpha = smooth ? 1 : 0.55; ctx.lineWidth = smooth ? 0.5 : Math.max(0.6, scale * 0.012); ctx.stroke(); ctx.globalAlpha = 1; }
}
