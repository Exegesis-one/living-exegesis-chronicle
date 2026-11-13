// The load-screen picture of the first cells, computed from FirstCells.events and nothing else: every
// gene dot is a gene the model holds at that moment, every cell a cell the model has. Nothing is
// invented for the picture except where dots sit inside a cell (a stable spiral) and how long each event is held.
import type { CellGene, Fn, FirstCells, FirstCellEvent } from './first-cell';

export interface SceneGene { key: string; fn: Fn; x: number; y: number; fresh: boolean }
export interface SceneCell { role: 'host' | 'partner' | 'organelle'; x: number; y: number; r: number; genes: SceneGene[]; inner: number }
export interface Scene { cells: SceneCell[]; caption: string; heading: 'LUCA' | 'LECA' | 'between'; done: boolean; counts: { host: number; partner: number; organelle: number } }
const MAJOR = new Set(['enclose', 'specialise', 'engulf', 'compartments']);
/** Held longest where something decisive happens; the minor gene changes that follow one another are shown a few at a time and then run past quickly. */
export const holdOf = (events: readonly FirstCellEvent[], i: number): number => {
  const e = events[i]!; if (MAJOR.has(e.kind)) return e.kind === 'specialise' ? 2.4 : e.kind === 'compartments' ? 3.2 : 3;
  let run = 0; for (let j = i - 1; j >= 0 && !MAJOR.has(events[j]!.kind); j--) run++;
  return e.kind === 'relocate' ? 0.04 : run < 3 ? 0.3 : 0.06;
};
export const sceneLength = (fc: FirstCells) => fc.events.reduce((a, _, i) => a + holdOf(fc.events, i), 0) + 1;
const ease = (t: number) => t * t * (3 - 2 * t), lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export function sceneAt(fc: FirstCells, t: number): Scene {
  let at = 0, idx = 0, p = 0;
  for (let i = 0; i < fc.events.length; i++) { const h = holdOf(fc.events, i); if (t < at + h || i === fc.events.length - 1) { idx = i; p = Math.min(1, Math.max(0, (t - at) / h)); break; } at += h; }
  const done = t >= sceneLength(fc), ev = fc.events[idx]!, upto = (kind: FirstCellEvent['kind']) => fc.events.slice(0, idx + 1).some(e => e.kind === kind);
  const host: CellGene[] = fc.luca.map(g => ({ ...g })), ever: string[] = host.map(g => g.id), partner: CellGene[] = fc.partnerStart.map(g => ({ ...g })), org: CellGene[] = [];
  let engulfed = false, fresh = '';
  for (let i = 0; i <= idx; i++) {
    const e = fc.events[i]!, last = i === idx;
    if (e.kind === 'duplicate' && e.gene) { host.push({ id: e.gene, fn: e.fn!, origin: 'dup' }); ever.push(e.gene); if (last) fresh = e.gene; }
    else if (e.kind === 'transfer' && e.gene) { host.push({ id: `t:${e.gene}`, fn: e.fn!, origin: 'transfer' }); ever.push(`t:${e.gene}`); if (last) fresh = `t:${e.gene}`; }
    else if (e.kind === 'loss' && e.gene) { if (e.gene.startsWith('partner:')) { const k = partner.findIndex(g => `partner:${g.id}` === e.gene), j = org.findIndex(g => `partner:${g.id}` === e.gene); if (k >= 0) partner.splice(k, 1); else if (j >= 0) org.splice(j, 1); } else { const k = host.findIndex(g => g.id === e.gene); if (k >= 0) host.splice(k, 1); } }
    else if (e.kind === 'engulf') { engulfed = true; org.push(...partner); partner.length = 0; }
    else if (e.kind === 'relocate' && e.gene) { const k = org.findIndex(g => g.id === e.gene); if (k >= 0) org.splice(k, 1); if (!e.note.includes('already held')) { host.push({ id: `e:${e.gene}`, fn: e.fn!, origin: 'endosymbiotic' }); ever.push(`e:${e.gene}`); if (last) fresh = `e:${e.gene}`; } }
  }
  const spot = (i: number, n: number, cx: number, cy: number, r: number) => { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / Math.max(1, n)) * r * 0.82; return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d }; };
  const reveal = ev.kind === 'enclose' ? Math.floor(p * host.length) : host.length;
  const dots = (list: CellGene[], cx: number, cy: number, r: number, order: string[], cap = Infinity): SceneGene[] =>
    list.slice(0, cap).map(g => { const i = Math.max(0, order.indexOf(g.id)), q = spot(i, order.length, cx, cy, r); return { key: g.id, fn: g.fn, x: q.x, y: q.y, fresh: g.id === fresh }; });
  const sp = upto('specialise') ? ev.kind === 'specialise' ? ease(p) : 1 : 0, en = engulfed ? ev.kind === 'engulf' ? ease(p) : 1 : 0;
  const hx = lerp(lerp(500, 330, sp), 500, en), hy = 330, hr = lerp(lerp(235, 185, sp), 228, en);
  const cells: SceneCell[] = [{ role: 'host', x: hx, y: hy, r: hr, genes: dots(host.slice(0, reveal), hx, hy, hr, ever), inner: upto('compartments') ? Math.max(0, fc.compartments - 1) : 0 }];
  if (upto('specialise') && !engulfed) { const px = lerp(1000, 770, sp), pr = 90; cells.push({ role: 'partner', x: px, y: 330, r: pr, genes: dots(partner, px, 330, pr, fc.partnerStart.map(g => g.id)), inner: 0 }); }
  else if (engulfed) { const ox = lerp(770, hx + hr * 0.38, en), oy = lerp(330, hy + hr * 0.12, en), or = lerp(90, 58, en); cells.push({ role: 'organelle', x: ox, y: oy, r: or, genes: dots(org, ox, oy, or, fc.partnerStart.map(g => g.id)), inner: 0 }); }
  const caption = ev.kind === 'enclose' ? 'LUCA: ' + ev.note : ev.kind === 'compartments' ? 'LECA: ' + ev.note : ev.note;
  return { cells, caption, heading: ev.kind === 'compartments' ? 'LECA' : engulfed ? 'between' : 'LUCA', done, counts: { host: host.length, partner: partner.length, organelle: org.length } };
}
