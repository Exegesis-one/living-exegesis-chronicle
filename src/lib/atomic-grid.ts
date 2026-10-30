/**
 * Kinetic gear substrate, derived from the real settlement map on demand (never saved).
 * Buildings seed cells; each step passes torque between meshing neighbours, workshops deposit
 * residue, jammed gears shed teeth, quiet halls far from industry turn CATHEDRAL, and strong
 * resident convictions (sellarsian.ts) lock their community's gears, while residents' intake strain
 * (beliefs contradicted by what they saw) drags the torque of their community's cells.
 */
import type { AmnesiacState } from './amnesiac';
import { hash } from './library';
import { convictionByCommunity, dragByCommunity } from './sellarsian';
import { composeDepths } from './depth-engine';

export type CellKind = 'SOIL' | 'WORKSHOP' | 'BOUNDARY' | 'CATHEDRAL' | 'HALL';
export interface Cell { kind: CellKind; teeth: number; angle: number; torque: number; residue: number; stress: number; locked: boolean; communityId?: string; drag?: number; cathedralEligible?: boolean }
export interface Grid { size: number; cells: Cell[]; step: number }

export const GRID_SIZE = 24;
export const JAM_STEPS = 6;
export const LOCK_THRESHOLD = 3;

export function seedGrid(s: AmnesiacState, size = GRID_SIZE): Grid {
  const bs = s.world?.buildings ?? [];
  const xs = bs.map(b => b.x), ys = bs.map(b => b.y);
  const x0 = Math.min(0, ...xs), x1 = Math.max(1, ...xs), y0 = Math.min(0, ...ys), y1 = Math.max(1, ...ys);
  const seed = s.worldSeed ?? 1, lock = convictionByCommunity(s), drags = dragByCommunity(s);
  const means = [...lock.values()].sort((a, b) => a - b), median = means[Math.floor(means.length / 2)] ?? 0;
  const bar = Math.max(LOCK_THRESHOLD, median * 1.5); // only unusually dogmatic communities seize up
  const theology = new Map((s.world?.communities ?? []).map(g => { const d = composeDepths(g.atomic?.history); return [g.id, d.firstCauseDepth >= 5 && d.type === 'cascading']; }));
  const cells: Cell[] = Array.from({ length: size * size }, (_, i) => ({ kind: 'SOIL', teeth: 4 + (hash(`${seed}:${i}`) % 5), angle: 0, torque: 0, residue: 0, stress: 0, locked: false }));
  for (const b of bs) {
    if (!b.completedTick || b.state === 'ruined') continue;
    const cx = Math.min(size - 1, Math.floor(((b.x - x0) / (x1 - x0 || 1)) * size)), cy = Math.min(size - 1, Math.floor(((b.y - y0) / (y1 - y0 || 1)) * size));
    const cell = cells[cy * size + cx]; if (!cell) continue;
    cell.kind = b.kind === 'workshop' ? 'WORKSHOP' : b.kind === 'hall' ? 'HALL' : cell.kind === 'SOIL' ? 'BOUNDARY' : cell.kind;
    cell.communityId = b.communityId;
    cell.cathedralEligible = theology.get(b.communityId) ?? false;
    cell.locked = (lock.get(b.communityId) ?? 0) >= bar;
    cell.teeth = 8;
    const pressure = s.world?.communities.find(g => g.id === b.communityId)?.atomic?.signals.find(v => v.id === 'kinetic_drag')?.value ?? 0;
    const dr = Math.max(drags.get(b.communityId) ?? 0, pressure); if (dr > 0) cell.drag = dr;
  }
  return { size, cells, step: 0 };
}

const around = (g: Grid, i: number) => { const x = i % g.size, y = Math.floor(i / g.size);
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx = 0, dy = 0]) => [x + dx, y + dy]).filter(([a = -1, b = -1]) => a >= 0 && b >= 0 && a < g.size && b < g.size).map(([a = 0, b = 0]) => b * g.size + a); };

export function stepGrid(g: Grid): Grid {
  const cells = g.cells.map((c, i) => {
    const ns = around(g, i).flatMap(j => g.cells[j] ? [g.cells[j]] : []);
    if (c.locked) return { ...c, torque: 0 };
    const src = c.kind === 'WORKSHOP' ? 1 : 0;
    const meshed = ns.filter(n => !n.locked && Math.abs(n.teeth - c.teeth) <= 2);
    const pull = meshed.length ? -meshed.reduce((a, n) => a + n.torque, 0) / meshed.length : 0;
    const torque = Math.max(-1, Math.min(1, src + pull * 0.9)) * (1 - (c.drag ?? 0) * 0.6); // cognitive strain slows the gear
    const jammed = ns.some(n => n.locked) || (ns.length - meshed.length >= 2 && Math.abs(pull) > 0.2);
    let stress = jammed ? c.stress + 1 : Math.max(0, c.stress - 1), teeth = c.teeth;
    if (stress >= JAM_STEPS && teeth > 3) { teeth -= 1; stress = 0; } // anti-lock valve
    const residue = Math.min(10, c.residue * 0.98 + src * 0.4 + ns.reduce((a, n) => a + n.residue, 0) * 0.01);
    let kind = c.kind;
    if (kind === 'HALL' && c.cathedralEligible && residue < 0.5 && Math.abs(torque) < 0.05) kind = 'CATHEDRAL';
    if (kind === 'SOIL' && residue > 3) kind = 'BOUNDARY';
    return { ...c, kind, teeth, stress, residue, torque, angle: (c.angle + torque * (24 / c.teeth)) % 360 };
  });
  return { size: g.size, cells, step: g.step + 1 };
}

export function runGrid(g: Grid, n: number): Grid { let x = g; for (let i = 0; i < n; i++) x = stepGrid(x); return x; }
