// A person drawn from the body their world's lineage actually has (native-bodyplan.ts), not from a human outline: sections of trunk in a row, a pair of limbs to a section, each limb as many
// joints as its lineage grew, arms and their fingers on the raised front section, a head with as many eyes as the lineage has, the world's own mouth, and the extra organs its genes left on
// other parts. One person differs from the next by their own loci: build (stature, girth, reach), size, how much they show of the species' display and brood organs, age and health.
// Local axes: +z is forward, +y up. Visual only.
import type { Mesh } from './territory-models';
import { rnd, mix } from './territory-models';
import type { BodyPlan } from './native-bodyplan';
import { PAINT, type Appearance } from './native-appearance';
import type { Artifact } from './native-works';

type V3 = [number, number, number]; type RGB = [number, number, number];
const hsl = (h: number, s: number, l: number): RGB => { const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [255 * f(0), 255 * f(8), 255 * f(4)]; };
export interface Show { display: number; investment: number; organ?: string | undefined; care?: string | undefined; female: boolean; aged?: number; tool?: Artifact; detail?: boolean }

export function creature(m: Mesh, id: string, app: Appearance | undefined, plan: BodyPlan, show: Show, size: number) {
  const A = app ?? { pigment: 0.5, coat: 0.5, curl: 0.5, tone: 0.5, stature: 0.5, girth: 0.5, reach: 0.5, grown: 1, hale: 1, length: 1, paint: undefined, wear: undefined };
  const u = (0.55 + 0.6 * size) * (0.8 + 0.4 * A.stature) * A.grown * (0.94 + 0.06 * A.hale), gw = (0.75 + 0.5 * A.girth * (0.9 + 0.1 * A.hale))*(plan.form?.trunkWidth??1), lr = (0.85 + 0.3 * A.reach)*(plan.form?.limbReach??1);
  const base = hsl(plan.hue, plan.sat + 0.15 * A.coat, 0.7 - 0.42 * A.pigment), belly = mix(base, 1.18) as RGB, back = mix(base, 0.78) as RGB, accent = hsl((plan.hue + 150) % 360, 0.55, 0.55), dark: RGB = [26, 22, 22], paint = A.paint ? PAINT[A.paint] : undefined;
  const form = plan.phenotype?.s.form, surface = plan.phenotype?.s.surface;
  const n = plan.trunk, upright = form ? form === 'walking' || form === 'upright' : plan.limbs <= 2,
    segLen = (1.1 + Math.min(.8, Math.log2(1 + (plan.phenotype?.length ?? .3)))) * u,
    segR = 0.6 * u * gw * (0.85 + 0.15 * plan.cohesion), joints = plan.joints,
    Hleg = (plan.limbs ? (form === 'burrowing' ? .35 : form === 'crawling' ? .55 : .75) + .3 * joints : .15) * u * lr;
  const aged = show.aged ?? 0;
  // The spine: sections from the rear to the front; the front one is raised when there are arms to use.
  const rise = (upright ? 1 : form === 'burrowing' || form === 'swimming' ? .05 : .2 + .25 * plan.manipulation) * u * (1 - 0.18 * aged), sp: V3[] = [];
  for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) : 1; sp.push(upright ? [0, Hleg + i * segLen * 0.85, 0] : [0, Hleg + 0.55 * u + rise * f * f, (i - (n - 1) / 2) * segLen * 1.05]); }
  sp.forEach((p, i) => { const r = segR * (i === 0 && n > 1 ? 0.88 : 1); m.blob(p[0], p[1], p[2], r, r * 0.88, upright ? r : segLen * 0.62, i === n - 1 ? base : mix(back, 1 + i * 0.04) as RGB, 0.1, 8, 4, 10 + i); if (i > 0) m.limb(sp[i - 1]!, p, segR * 0.7, segR * 0.7, back, 7); m.blob(p[0], p[1] - r * 0.45, p[2], r * 0.8, r * 0.4, upright ? r * 0.8 : segLen * 0.5, belly, 0.08, 7, 3, 40 + i); });
  const F = sp[n - 1]!;
  // Surface structures are inherited phenotype, not a universal skin/hair cap.
  // Bounded meshing conventions interpret those states without growing genes.
  if (surface && surface !== 'smooth') for (let i = 0; i < sp.length; i++) {
    const p = sp[i]; if (!p) continue;
    for (let k = 0; k < 8; k++) {
      const angle = k / 8 * Math.PI * 2, x = p[0] + Math.cos(angle) * segR * .94, y = p[1] + Math.sin(angle) * segR * .82;
      if (surface === 'furred') m.limb([x,y,p[2]], [x+Math.cos(angle)*.14*u,y+Math.sin(angle)*.14*u,p[2]-.25*u*A.length], .055*u, .006*u, mix(back,.8+.2*A.tone) as RGB, 4);
      else if (surface === 'crusted' || surface === 'scaled') m.blob(x,y,p[2],segR*.26,segR*.12,segLen*.24,mix(base,.88+k*.015) as RGB,0, surface==='crusted'?5:7,2,300+i*8+k);
      else if (surface === 'ridged') m.limb([x,y,p[2]-segLen*.35],[x,y,p[2]+segLen*.35],.035*u,.035*u,back,4);
    }
  }
  // Limbs, a pair to a section, each of as many joints as the lineage has; the gait puts alternate legs forward.
  for (let j = 0; j < plan.limbs; j++) {
    const s = upright ? 0 : Math.min(n - 1, j >> 1), side = j % 2 ? 1 : -1, P = sp[s]!, ax = side * segR * 0.78, ay = P[1] - segR * 0.2, az = P[2], fwd = (((j >> 1) + j) % 2 ? 1 : -1) * 0.28 * u, reachX = (0.6 + 0.12 * joints) * u * lr;
    const pts: V3[] = [[ax, ay, az]]; for (let i = 1; i < joints; i++) { const t = i / joints; pts.push([side * (segR * 0.78 + reachX * (0.55 * Math.sin(Math.PI * t) + 0.6 * t)), ay * (1 - t) + 0.06 * t + 0.08 * u * (i % 2 ? 1 : -1), az + fwd * t + 0.22 * u * (i % 2 ? 1 : -1)]); }
    pts.push([side * (segR * 0.78 + reachX), 0.05, az + fwd]);
    for (let i = 0; i < pts.length - 1; i++) { const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1); m.limb(pts[i]!, pts[i + 1]!, (0.2 - 0.11 * t0) * u * gw, (0.2 - 0.11 * t1) * u * gw, mix(base, 0.92 - 0.1 * t1) as RGB, 6); if (i > 0) m.blob(pts[i]![0], pts[i]![1], pts[i]![2], 0.13 * u, 0.13 * u, 0.13 * u, back, 0.1, 5, 3, 60 + j * 4 + i); }
    const ft = pts[pts.length - 1]!; m.blob(ft[0] + side * 0.05 * u, 0.06 * u, ft[2] + 0.09 * u, 0.17 * u, 0.07 * u, 0.24 * u, mix(back, 0.8) as RGB, 0.1, 6, 3, 90 + j);
  }
  // Head, and eyes where the lineage grew them.
  const hr = (0.3 + 0.12 * plan.sensing) * u, H: V3 = plan.head ? [0, F[1] + (upright ? 0.55 : 0.5) * u, F[2] + (upright ? 0.1 : 0.8) * u] : F;
  const headStart = m.pos.length;
  if (plan.head) {
    m.limb([F[0], F[1] + 0.1 * u, F[2] + 0.2 * u], H, segR * 0.5, hr * 0.7, back, 6);
    // Display posits, not new genetic loci: the same parent-inherited girth,
    // stature and reach shape the vault, cheek and jaw in both illustrations.
    const vault = hr * (0.56 + 0.82 * A.girth)*(plan.form?.headWidth??1), height = hr * (0.65 + 0.65 * A.stature)*(plan.form?.headHeight??1), projection = hr * (0.72 + 0.85 * A.reach)*(plan.form?.jaw??1);
    m.blob(H[0], H[1], H[2], vault, height, projection, base, show.detail ? 0 : 0.08, 8, 4, 120);
    m.blob(0, H[1] - height * 0.46, H[2] + projection * 0.37, hr * (0.35 + 0.65 * A.girth), hr * (0.34 + 0.23 * A.stature + 0.08 * aged), projection * 0.78, mix(base, 0.96) as RGB, 0, 10, 5, 121);
    const er = (plan.darkSight ? 0.12 : 0.085) * u, spots: V3[] = [[-hr * 0.82, H[1] + hr * 0.12, H[2] + hr * 0.55], [hr * 0.82, H[1] + hr * 0.12, H[2] + hr * 0.55], [0, H[1] + hr * 0.82, H[2] + hr * 0.3], [0, H[1] + hr * 0.1, H[2] + hr * 1.0], [-hr * 0.5, H[1] + hr * 0.6, H[2] + hr * 0.85], [hr * 0.5, H[1] + hr * 0.6, H[2] + hr * 0.85]];
    // Facial landmarks are expressions of the existing inherited build loci,
    // not independently assigned facial genes or an assumed human nose.
    for (let e = 0; e < plan.eyes; e++) {
      const spot = spots[e % spots.length]; if (!spot) continue;
      const q: V3 = [spot[0] * vault / hr, H[1] + (spot[1] - H[1]) * height / hr, H[2] + (spot[2] - H[2]) * projection / hr + Math.floor(e / spots.length) * er * 0.5];
      const aperture = er * (0.55 + 0.8 * A.reach), lid = er * (0.45 + 0.55 * A.stature);
      m.blob(q[0], q[1] + lid * 0.75, q[2] - er * 0.1, aperture * 1.45, lid * 0.7, er * 1.05, mix(base, 0.88) as RGB, 0, 8, 4, 125 + e);
      m.blob(q[0], q[1], q[2], aperture, lid, er, plan.darkSight ? mix(accent, 0.6) as RGB : [236, 232, 214], 0, 8, 4, 130 + e);
      m.blob(q[0], q[1], q[2] + er * 0.8, aperture * 0.46, lid * 0.72, er * 0.3, dark, 0, 8, 4, 140 + e);
      if (e < 2) m.blob(q[0] * 0.83, q[1] - lid * 1.6, q[2] - er * 0.45, aperture * (1.1 + A.girth), lid * 1.15, er * 0.9, mix(base, 1.04) as RGB, 0, 8, 4, 145 + e);
    }
    // The mouth the world's body recorded.
    const mz = H[2] + projection * 1.05, my = H[1] - height * 0.3, bill = mix(accent, 0.9) as RGB;
    if (plan.mouth === 'jaw' || plan.mouth === 'teeth') {
      if (!plan.phenotype) m.blob(0, H[1] - height * 0.02, H[2] + projection * 0.94, hr * (0.10 + 0.18 * A.girth), height * (0.2 + 0.2 * A.stature), hr * (0.12 + 0.38 * A.reach), base, 0, 10, 5, 148);
      m.blob(0, my - hr * 0.28, mz - hr * 0.05, hr * (0.28 + 0.3 * A.girth), hr * 0.17, hr * 0.22, mix(base, 1.06) as RGB, 0, 10, 5, 149);
    }
    if (plan.mouth === 'beak') m.limb([0, my + 0.06 * u, mz - 0.1 * u], [0, my - 0.06 * u, mz + 0.55 * u], 0.17 * u, 0.02 * u, bill, 5);
    else if (plan.mouth === 'proboscis') m.limb([0, my, mz - 0.1 * u], [0, my - 0.2 * u, mz + 0.95 * u], 0.07 * u, 0.025 * u, bill, 5);
    else if (plan.mouth === 'mandible') for (const sd of [-1, 1]) m.limb([sd * 0.12 * u, my, mz - 0.1 * u], [sd * 0.04 * u, my - 0.05 * u, mz + 0.5 * u], 0.07 * u, 0.015 * u, bill, 4);
    else if (plan.mouth === 'filter') m.blob(0, my, mz + 0.05 * u, 0.34 * u, 0.05 * u, 0.2 * u, bill, 0.05, 6, 2, 150);
    else if (plan.mouth !== 'none') { m.blob(0, my - 0.05 * u, mz, 0.2 * u, 0.1 * u, 0.2 * u, mix(base, 0.7) as RGB, 0.06, 6, 3, 150); if (plan.mouth === 'teeth') for (const sd of [-1, 1]) m.cyl(sd * 0.1 * u, my - 0.2 * u, mz + 0.1 * u, 0.025 * u, 0.0, 0.14 * u, [240, 236, 224], 4); }
    if (show.detail) {
      // Age affects the surface and coat, never the count of inherited organs.
      for (let i = 0; i < Math.floor(aged * 5); i++) {
        const y = H[1] + height * (0.36 + i * 0.075);
        const z = H[2] + projection * Math.sqrt(Math.max(0, 1 - ((y - H[1]) / height) ** 2));
        for (let k = 0; k < 8; k++) {
          const x0 = hr * (-0.35 + k * 0.0875), x1 = x0 + hr * 0.0875;
          const surface = (x: number) => H[2] + projection * Math.sqrt(Math.max(0, 1 - ((y - H[1]) / height) ** 2 - (x / vault) ** 2)) + hr * .004;
          m.limb([x0, y, surface(x0)], [x1, y, surface(x1)], hr * 0.003, hr * 0.003, mix(base, 0.93) as RGB, 4);
        }
      }
      const grownCoat = (!plan.phenotype || surface === 'furred') ? A.coat * A.length : 0;
      if (grownCoat > 0.08) {
        const hair = mix(base, 0.45 + 0.35 * A.tone) as RGB;
        const grey = hair.map(c => c * (1 - aged * 0.55) + 205 * aged * 0.55) as RGB;
        m.blob(0, H[1] + height * 0.65, H[2] - projection * 0.32, vault * (1 + 0.3 * A.curl), height * (0.25 + 0.9 * grownCoat), projection * 0.95, grey, A.curl * 0.07, 16, 8, 152);
      }
    }
    // Display organs: a crest, throat folds or fans, as strong as this person shows.
    if (show.display > 0.05 && plan.ornaments > 0) {
      const oc = show.organ === 'resonance folds' ? 0 : plan.ornaments;
      if (show.organ === 'resonance folds') m.blob(0, H[1] - hr * 0.9, H[2] + hr * 0.4, hr * (0.5 + 0.7 * show.display), hr * (0.4 + 0.6 * show.display), hr * 0.6, mix(base, 1.05) as RGB, 0, 7, 3, 160);
      else for (let o = 0; o < oc; o++) { const a = (o - (oc - 1) / 2) * 0.45; m.limb([Math.sin(a) * hr * 0.3, H[1] + hr * 0.75, H[2] - hr * 0.3], [Math.sin(a) * hr * 1.6, H[1] + hr * 0.9 + (0.5 + 1.2 * show.display) * u, H[2] - hr * 1.2 - 0.3 * u], 0.07 * u, 0.015 * u, accent, 4); }
    }
  }
  const headEnd = m.pos.length;
  // Arms and their fingers, from the raised front section.
  for (let a = 0; a < plan.arms; a++) {
    const pair = a >> 1, side = a % 2 ? 1 : -1, mid = a === plan.arms - 1 && plan.arms % 2 === 1 && plan.arms > 1, sx = mid ? 0 : side * segR * 0.85, sy = F[1] + (mid ? -0.1 : 0.25) * u - pair * 0.34 * u, sz = F[2] + 0.35 * u - pair * 0.2 * u, bendF = 0.4 * u; // arms in pairs down the front, an odd one in the middle
    const el: V3 = [sx + (mid ? 0 : side * 0.3 * u), sy - 0.2 * u, sz + 0.35 * u], hd: V3 = [sx + (mid ? 0 : side * 0.18 * u), sy - 0.15 * u, sz + 0.35 * u + 0.7 * u * (0.8 + 0.2 * A.reach) + bendF * 0.2];
    m.limb([sx, sy, sz], el, 0.12 * u, 0.09 * u, base, 5); m.limb(el, hd, 0.09 * u, 0.065 * u, mix(base, 0.92) as RGB, 5); m.blob(hd[0], hd[1], hd[2], 0.1 * u, 0.08 * u, 0.1 * u, mix(back, 0.9) as RGB, 0.08, 5, 3, 170 + a);
    for (let f = 0; f < plan.fingers; f++) { const sp2 = (f - (plan.fingers - 1) / 2) * 0.32; m.limb(hd, [hd[0] + Math.sin(sp2) * 0.34 * u, hd[1] - 0.04 * u + (mid ? 0 : 0), hd[2] + Math.cos(sp2) * 0.32 * u], 0.035 * u, 0.012 * u, mix(back, 0.8) as RGB, 4); }
    // A learned word is not a possession. Only an actual held, used artifact
    // enters Show.tool; its material and functional traits determine its form.
    if (a === 0 && show.tool) {
      const t = show.tool, tc: RGB = t.material === 'stone' ? [130, 135, 138] : t.material === 'clay' ? [170, 118, 83] : t.material === 'fibre' || t.material === 'thatch' ? [172, 158, 98] : [119, 94, 66];
      if (t.traits.hold > t.traits.reach && t.traits.hold > t.traits.edge) m.blob(hd[0], hd[1] - 0.2 * u, hd[2] + 0.25 * u, 0.22 * u, 0.3 * u, 0.22 * u, tc, 0.03, 10, 5, 230);
      else {
        const end: V3 = [hd[0], hd[1] + (0.5 + t.traits.reach) * u, hd[2] + 0.15 * u];
        m.limb([hd[0], hd[1] - 0.25 * u, hd[2]], end, 0.035 * u, 0.025 * u, tc, 8);
        if (t.traits.edge > t.traits.bind) m.blob(end[0], end[1], end[2], 0.13 * u, 0.23 * u, 0.04 * u, tc, 0.02, 8, 3, 231);
      }
    }
  }
  // Brood organs: where the young are carried or sheltered, as much as this person's own investment.
  if (show.investment > 0.15 && plan.stores > 0 && show.care) {
    const mid = sp[Math.floor((n - 1) / 2)]!, k = 0.5 + show.investment;
    if (show.care === 'brood folds' || show.care === 'bud seam') m.blob(mid[0], mid[1] - segR * 0.7, mid[2], segR * 0.85 * k, segR * 0.5 * k, segLen * 0.4, mix(belly, 1.05) as RGB, 0.06, 7, 3, 180);
    else if (show.care === 'clutch cradle') m.blob(sp[0]![0], sp[0]![1] - segR * 0.6, sp[0]![2] - segLen * 0.2, segR * 0.8, segR * 0.45 * k, segLen * 0.4, mix(belly, 1.05) as RGB, 0.06, 7, 3, 181);
    else for (let r = 0; r < 4; r++) m.blob(mid[0], mid[1] + segR * 0.85, mid[2] + (r - 1.5) * segLen * 0.22, segR * 0.25, 0.1 * u * k, segLen * 0.1, accent, 0.05, 5, 2, 182 + r);
  }
  // Extra organs: genes beyond the canonical slots, each a part on whatever part its lineage had where the gene arose; shape by host.
  plan.grafts.slice(0, 8).forEach((g, gi) => {
    const sz = (0.18 + 0.5 * Math.min(1, g.w)) * u, r = (k: number) => rnd(g.id, k), col = mix(accent, 0.8 + 0.4 * r(1)) as RGB;
    if (g.host === 'limb') { const j = Math.min(plan.limbs - 1, g.index), side = j % 2 ? 1 : -1, P = sp[upright ? 0 : Math.min(n - 1, j >> 1)]!; m.limb([side * (segR + 0.5 * u), P[1] - 0.5 * u, P[2]], [side * (segR + 0.5 * u + 0.4 * sz / u * u), P[1] - 0.35 * u, P[2] + 0.1 * u], 0.07 * u, 0.012 * u, col, 4); }
    else if (g.host === 'trunk') { const P = sp[Math.min(n - 1, g.index)]!; m.limb([0, P[1] + segR * 0.8, P[2] - 0.2 * u], [0, P[1] + segR * 0.8 + sz * 1.6, P[2] - 0.05 * u], 0.2 * u, 0.02 * u, col, 4); }
    else if (g.host === 'eye' && plan.head) m.limb([(g.index % 2 ? 1 : -1) * hr * 0.82, H[1] + hr * 0.4, H[2] + hr * 0.5], [(g.index % 2 ? 1 : -1) * hr * 0.9, H[1] + hr * 0.4 + sz * 1.2, H[2] + hr * 0.35], 0.05 * u, 0.01 * u, col, 4);
    else if (g.host === 'mouth' && plan.head) for (const sd of [-1, 1]) m.limb([sd * 0.1 * u, H[1] - hr * 0.5, H[2] + hr], [sd * 0.18 * u, H[1] - hr * 0.5 - sz * 0.9, H[2] + hr * 1.1], 0.03 * u, 0.008 * u, col, 3);
    else if (g.host === 'arm' && plan.arms) m.limb([0, F[1] + 0.1 * u, F[2] + 0.3 * u], [0.1 * u * (gi % 2 ? 1 : -1), F[1] + 0.1 * u + sz, F[2] + 0.5 * u], 0.06 * u, 0.01 * u, col, 4);
    else m.limb([0, sp[0]![1] + segR * 0.4, sp[0]![2] - segLen * 0.5], [0, sp[0]![1] + segR * 0.2 + sz * 0.4, sp[0]![2] - segLen * 0.5 - sz * 1.6], 0.14 * u, 0.02 * u, col, 4); // a hanging organ at the rear
  });
  // Dress and marks, only what the person's world has come to.
  const wear = A.wear, cloth: RGB = wear === 'hide wrap' ? [118, 84, 56] : wear === 'bark wrap' ? [112, 88, 62] : wear === 'woven mantle' ? [176, 150, 98] : [190, 160, 100];
  if (wear) { const mid = sp[Math.floor(n / 2)] ?? F; m.blob(mid[0], mid[1], mid[2], segR * 1.1, segR * (wear === 'fibre skirt' ? 0.7 : 0.92), segLen * 0.32, cloth, 0.05, 8, 3, 200); }
  if (paint) for (let i = 0; i < Math.min(n, 3); i++) { const P = sp[i]!; m.blob(P[0], P[1] + segR * 0.82, P[2], segR * 0.6, segR * 0.1, segLen * 0.4, paint, 0.03, 6, 2, 210 + i); }
  return { headStart, headEnd };
}
