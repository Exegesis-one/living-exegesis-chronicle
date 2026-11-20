// Herds that have been somewhere. Each herd of grazers and each pack of hunters the ecology kept at a settlement lives out several years of seasons on the territory's own ground:
// each season it moves toward better feeding and water (the plant cover the world recorded), turns to lower ground in the cold, keeps off hunters (grazers), keeps off people and
// follows grazers (hunters). Where it stands at the end is where it has got to, and the way it faces is the way it last went. Its members are drawn about that centre as tightly as
// the kind holds together; the young are smaller, and each is as grown as the feeding there allows. Nothing is saved; the numbers of herds and packs are the ecology's own (herb, pred).
import { hash } from './library';
import { SEASON_TICKS } from './hydrology';

export interface HerdIn { id: string; role: 'herb' | 'hunt'; n: number; cohesion: number; size: number; sensing: number; at: [number, number]; col: [number, number, number] }
export interface Beast { id: string; lineageId: string; role: 'herb' | 'hunt'; gx: number; gz: number; heading: number; s: number; col: [number, number, number]; sensing: number; calf: boolean }
export interface HerdCtx { seed: number; ticks: number; food: (gx: number, gz: number) => number; water: (gx: number, gz: number) => number; elev: (gx: number, gz: number) => number; land: (gx: number, gz: number) => boolean; habitable?: (herd: HerdIn, gx:number,gz:number)=>boolean; people: { gx: number; gz: number }[]; years?: number }
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;

export function herdsOf(ctx: HerdCtx, herds: HerdIn[]): Beast[] {
  const canStand=(h:HerdIn,gx:number,gz:number)=>ctx.habitable?ctx.habitable(h,gx,gz):ctx.land(gx,gz);
  const pos = herds.map(h => ({ x: h.at[0], z: h.at[1], a: u(ctx.seed, 'h0', h.id, h.at[0]) * 6.283 })), seasons = (ctx.years ?? 6) * 4, base = Math.floor(ctx.ticks / SEASON_TICKS);
  for (let s = 0; s < seasons; s++) {
    const winter = (base - seasons + s) % 4 === 3, snap = pos.map(p => ({ x: p.x, z: p.z }));
    herds.forEach((h, i) => {
      const p = pos[i]!, step = 6 + 6 * h.size; let best = -1e9, bx = p.x, bz = p.z, ba = p.a;
      for (let d = 0; d < 8; d++) {
        const a = d * 0.7854 + (u(ctx.seed, 'h', h.id, s, 'rot') - 0.5) * 0.5, x = p.x + Math.cos(a) * step, z = p.z + Math.sin(a) * step; if (!canStand(h,x,z)) continue;
        let sc = 1.0 * ctx.food(x, z) + 0.6 * ctx.water(x, z) - (winter ? 0.025 * (ctx.elev(x, z) - ctx.elev(p.x, p.z)) : 0) + 0.2 * Math.cos(a - p.a) + 0.3 * u(ctx.seed, 'h', h.id, s, d);
        for (const q of ctx.people) sc -= (h.role === 'herb' ? 0.5 : 0.8) * Math.exp(-Math.hypot(q.gx - x, q.gz - z) / 12);
        herds.forEach((o, j) => { if (j === i) return; const dd = Math.hypot(snap[j]!.x - x, snap[j]!.z - z); if (h.role === 'herb' && o.role === 'hunt') sc -= 0.9 * Math.exp(-dd / 20); else if (h.role === 'hunt' && o.role === 'herb') sc += 0.7 * Math.exp(-dd / 25); else if (h.role === o.role && o.id === h.id) sc += 0.0; });
        if (sc > best) { best = sc; bx = x; bz = z; ba = a; }
      }
      p.x = bx; p.z = bz; p.a = ba;
    });
  }
  const out: Beast[] = [];
  herds.forEach((h, i) => {
    const p = pos[i]!, fed = Math.max(0, Math.min(1, ctx.food(p.x, p.z)));
    const mine: Beast[] = [];
    for (let k = 0; k < h.n; k++) {
      const size = (0.6 + 1.1 * h.size), calf = k > 0 && u(ctx.seed, 'm', h.id, i, k, 'c') < 0.22; let gx = 0, gz = 0, ok = false;
      // spread by how loosely the kind keeps together, and never on top of one another
      for (let tr = 0; tr < 8 && !ok; tr++) { const r = (3 + (1 - h.cohesion) * 7 + tr * 0.6) * Math.sqrt(u(ctx.seed, 'm', h.id, i, k, 'r', tr)), a = u(ctx.seed, 'm', h.id, i, k, 'a', tr) * 6.283; gx = p.x + Math.cos(a) * r; gz = p.z + Math.sin(a) * r; ok = canStand(h,gx,gz) && mine.every(b => Math.hypot(b.gx - gx, b.gz - gz) > 2.6 * size); }
      if (!ok) continue;
      mine.push({ id: `${h.id}:${i}:${k}`, lineageId:h.id, role: h.role, gx, gz, heading: p.a + (u(ctx.seed, 'm', h.id, i, k, 'h') - 0.5) * 0.9, s: size * (calf ? 0.55 : 1) * (0.85 + 0.15 * fed), col: h.col, sensing: h.sensing, calf });
    }
    out.push(...mine);
  });
  return out;
}
