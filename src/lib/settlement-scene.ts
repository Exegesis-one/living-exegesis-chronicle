// What the first settlement looks like at street level, derived only from saved world state:
// dwellings from the ground's own relief/moisture/crust and the people living there; each resident's
// attire and carried tool from their own hardship, store, craft and the tools they actually know.
// Pure projection: nothing here is saved, nothing is invented beyond the stated posits.
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { isCivic } from './native-shelter';

export type Material = 'clay' | 'timber' | 'stone' | 'reed';
export interface Dwelling { id: string; dx: number; dy: number; w: number; h: number; material: Material; roof: 'dome' | 'gable' | 'flat' | 'none'; workshop: boolean }
/** Engine posit (labelled): wet ground builds in reed, crust activity in stone, high relief in timber, otherwise clay. */
export function materialOf(ground: { moist: number; elev: number; rock?: string }): Material {
  if (ground.rock === 'orogen' || ground.rock === 'volcano') return 'stone';
  if (ground.moist > 0.65) return 'reed';
  if (ground.elev > 0.55) return 'timber';
  return 'clay';
}
const ROOF: Record<Material, Dwelling['roof']> = { clay: 'dome', reed: 'gable', timber: 'gable', stone: 'flat' };
/** One dwelling per two living residents (at least one), plus a workshop once a practice has been repeated there. */
export function dwellingsOf(w: NativeCivilization, siteId: string, ground: { moist: number; elev: number; rock?: string }): Dwelling[] {
  if (w.shelters) {
    const residents = new Set(w.people.filter(p => p.siteId === siteId).map(p => p.id));
    const homes = new Set(w.people.filter(p => p.siteId === siteId).map(p => p.home).filter(Boolean));
    const civic = new Set((w.works?.places ?? []).filter(p => p.siteId === siteId).map(p => `shelter:${p.purpose === 'hall' ? 'hall' : 'workshop'}:${siteId}:${p.purpose}`));
    return Object.values(w.shelters.at).filter(s => s.since <= w.ticks &&
      (homes.has(s.id) || civic.has(s.id) || s.by.some(id => residents.has(id))) &&
      (s.kind === 'built' || isCivic(s) || s.features.some(f => f === 'wall' || f === 'roof' || f.startsWith('work:'))))
      .sort((a, b) => a.since - b.since || a.id.localeCompare(b.id)).map((s, i) => {
        const a = i * 2.39996, r = 1.4 + Math.sqrt(i) * 1.1;
        const material: Material = s.materials.includes('stone') ? 'stone' : s.materials.includes('wood') ? 'timber' : s.materials.includes('thatch') ? 'reed' : 'clay';
        return { id: s.id, dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.7,
          w: s.kind === 'hall' ? 1.8 : 1, h: s.features.includes('wall') ? 0.7 : 0.3,
          material, roof: s.features.includes('roof') ? ROOF[material] : 'none', workshop: isCivic(s) || s.features.some(f => f.startsWith('work:')) };
      });
  }
  const here = w.people.filter(p => p.siteId === siteId && p.diedAt === undefined), material = materialOf(ground);
  const n = Math.max(1, Math.ceil(here.length / 2)), out: Dwelling[] = [];
  for (let i = 0; i < n + (w.practices.length ? 1 : 0); i++) {
    const h = hash(`${w.descent.seed}:dwelling:${siteId}:${i}`), a = i * 2.39996 + (h % 100) / 200, r = 1.4 + Math.sqrt(i) * 1.1;
    const workshop = i === n;
    out.push({ id: `${siteId}:d${i}`, dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.7, w: workshop ? 1.3 : 0.9 + ((h >>> 5) % 30) / 100, h: workshop ? 0.8 : 0.7, material, roof: workshop ? 'flat' : ROOF[material], workshop });
  }
  return out;
}

export type Garment = 'interlaced-vest' | 'patterned-mantle' | 'torn-wrap' | 'plain-tunic';
export type Carried = 'probe' | 'edge' | 'container' | 'none';
export interface Attire { garment: Garment; carried: Carried; scarred: boolean; stature: number; reach: number; why: string[] }
/** The tool a person knows best: the descent tool referent they have the most received forms for (tool:0 container, tool:1 probe, tool:2 edge). */
function carriedOf(p: NativePerson): Carried {
  const ks = Object.keys(p.known);
  if (ks.some(k => k === 'tool:1' || k.endsWith(':tool:1'))) return 'probe';
  if (ks.some(k => k === 'tool:2' || k.endsWith(':tool:2'))) return 'edge';
  if (ks.some(k => k === 'tool:0' || k.endsWith(':tool:0'))) return 'container';
  return 'none';
}
export function attireOf(p: NativePerson): Attire {
  const trials = p.trials ?? 0, store = p.store ?? 0, health = p.health ?? 1, scars = p.scars ?? 0, why: string[] = [];
  const knowsLattice = Object.keys(p.known).some(k => k === 'tool:3' || k.endsWith(':tool:3'));
  let garment: Garment;
  if (trials >= 2 && knowsLattice) { garment = 'interlaced-vest'; why.push(`interlaced vest after ${trials} trials`); }
  else if (store >= 10 && trials < 2) { garment = 'patterned-mantle'; why.push(`patterned mantle from a store of ${store.toFixed(1)}`); }
  else if (health < 0.5 && store < 5) { garment = 'torn-wrap'; why.push('torn wraps: low health and little store'); }
  else { garment = 'plain-tunic'; why.push('plain tunic'); }
  const carried = carriedOf(p); if (carried !== 'none') why.push(`carries a ${carried} it has learned`);
  const g = p.genes ?? [];
  return { garment, carried, scarred: scars >= 0.08, stature: 0.85 + (g[0] ?? 0.5) * 0.3, reach: 0.8 + (g[1] ?? 0.5) * 0.4, why };
}
