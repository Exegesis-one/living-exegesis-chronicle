/**
 * Tile history: a read-only projection of what residents actually made, and
 * where it now lies. Every mark is an object or shelter feature already in
 * the world record (native-works.ts artifacts, native-shelter.ts features),
 * placed on the tile of the home that keeps it, with the maker, the tick and
 * the unmet need that drove it. Nothing here is saved and nothing is invented:
 * an artifact with no home to rest at is not drawn, and a feature is credited
 * only to the shelter's recorded builders.
 */
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Artifact, Need } from './native-works';
import type { Shelter } from './native-shelter';

export type MarkKind = 'jar' | 'basket' | 'spear' | 'mortar' | 'bundle' | 'fire' | 'windbreak';
export interface TileMark { id: string; tx: number; ty: number; /** sub-tile offset in [-.35,.35] */ ox: number; oy: number; kind: MarkKind; tick: number; makers: string[]; need: Need | 'warmth' | 'shelter'; text: string }

export const MARK_OF: Record<Need, MarkKind> = { draw: 'jar', gather: 'basket', hunt: 'spear', prepare: 'mortar', mend: 'bundle', ward: 'spear' };
const PROBLEM: Record<Need, string> = { draw: 'water lay far or fouled', gather: 'more had to be carried home than hands could hold', hunt: 'meat had to be taken from animals that fled', prepare: 'food had to be broken down before it could be eaten', mend: 'the shelter let in weather', ward: 'something hunted them' };
const FOR: Record<Need, string> = { draw: 'carrying water', gather: 'gathering', hunt: 'hunting', prepare: 'preparing food', mend: 'mending the shelter', ward: 'keeping off what hunts' };

const frac = (s: string, k: number) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) / 4294967296) * .7 - .35; };
const homeShelter = (w: NativeCivilization, p: NativePerson | undefined): Shelter | undefined => p?.home ? w.shelters?.at[p.home] : undefined;
const materialWord = (m: string) => /^[a-z]+:/.test(m) ? m.split(':')[0]! : m;

/** Where a piece rests: with its holder's home, else its maker's home. */
function restingPlace(w: NativeCivilization, a: Artifact): Shelter | undefined {
  const byId = (id?: string) => id ? w.people.find(p => p.id === id) : undefined;
  return homeShelter(w, byId(a.holder)) ?? homeShelter(w, byId(a.maker));
}

/** Marks visible at `tick` (defaults to now). Worn-out pieces are left out. */
export function tileMarks(w: NativeCivilization, tick = w.ticks, perHome = 3): TileMark[] {
  const out: TileMark[] = [], nameOf = (id: string) => w.people.find(p => p.id === id)?.name ?? 'someone', count = new Map<string, number>();
  const arts = [...(w.works?.artifacts ?? [])].filter(a => a.tick <= tick && a.worn < 1).sort((a, b) => b.tick - a.tick || (a.id < b.id ? -1 : 1));
  for (const a of arts) {
    const s = restingPlace(w, a); if (!s) continue; const n = count.get(s.id) ?? 0; if (n >= perHome) continue; count.set(s.id, n + 1);
    out.push({ id: a.id, tx: s.tx, ty: s.ty, ox: frac(a.id, 1), oy: frac(a.id, 2) * .6 + .2, kind: MARK_OF[a.need], tick: a.tick, makers: [a.maker], need: a.need,
      text: `${nameOf(a.maker)} made this of ${materialWord(a.material)} for ${FOR[a.need]}, because ${PROBLEM[a.need]} (tick ${a.tick}).${a.of ? ' It follows the best piece its maker had seen.' : ''}${a.uses ? ` Used ${a.uses} times.` : ''}` });
  }
  for (const s of Object.values(w.shelters?.at ?? {})) {
    if (s.since > tick) continue; const by = s.by.map(nameOf).join(' and ') || 'its first dwellers';
    if (s.features.includes('hearth')) out.push({ id: `${s.id}:hearth`, tx: s.tx, ty: s.ty, ox: -.3, oy: .3, kind: 'fire', tick: s.since, makers: [...s.by], need: 'warmth',
      text: `${by} set a stone hearth ${s.kind === 'cave' || s.kind === 'overhang' || s.kind === 'hollow' ? 'in this rock shelter' : 'at this home'} to keep fire for warmth and food (dwelt since tick ${s.since}).` });
    if (s.features.includes('windbreak') && !s.features.includes('wall')) out.push({ id: `${s.id}:windbreak`, tx: s.tx, ty: s.ty, ox: .3, oy: -.25, kind: 'windbreak', tick: s.since, makers: [...s.by], need: 'shelter',
      text: `${by} piled a windbreak of ${s.materials.includes('stone') ? 'stone' : 'brush'} because the wind came through (dwelt since tick ${s.since}).` });
  }
  return out;
}
