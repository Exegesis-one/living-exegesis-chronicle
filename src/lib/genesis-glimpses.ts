// Loading-screen glimpses: read-only projections of the world as it is generated.
// Every glimpse is a real entity of this playthrough (surveyed life, a resident, an item, a building);
// the 16×16 sprite is a deterministic function of its kind and name, so nothing is invented or saved.
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { hash } from './library';

export type GlimpseKind = 'animal' | 'plant' | 'person' | 'object' | 'house';
export interface Glimpse { id: string; kind: GlimpseKind; seed: string }
export const SPRITE = 16;

const bare = (t: string) => t.split(' — ')[0]?.trim() ?? t;

export function glimpsesOf(s: AmnesiacState | null | undefined, limit = 40): Glimpse[] {
  if (!s) return [];
  const out: Glimpse[] = [];
  for (const site of s.world?.infill ?? []) {
    if (site.fauna) out.push({ id: `a:${site.id}`, kind: 'animal', seed: bare(site.fauna) });
    for (const f of (site.flora ?? []).slice(0, 2)) out.push({ id: `p:${site.id}:${f}`, kind: 'plant', seed: bare(f) });
  }
  for (const c of s.characters.slice(0, 30)) out.push({ id: `c:${c.id}`, kind: 'person', seed: c.id });
  for (const it of (s.items ?? []).slice(0, 20)) out.push({ id: `i:${it.id}`, kind: 'object', seed: it.name });
  for (const b of (s.world?.buildings ?? []).slice(0, 15)) out.push({ id: `b:${b.id}`, kind: 'house', seed: b.id });
  // Interleave kinds deterministically so a shuffle shows variety.
  return out.sort((a, b) => (hash(a.id) >>> 0) - (hash(b.id) >>> 0)).slice(0, limit);
}

/** Silhouette masks (8 columns, mirrored to 16) give each kind a recognisable outline. */
const MASK: Record<GlimpseKind, (x: number, y: number) => boolean> = {
  animal: (x, y) => y >= 5 && y <= 12 && x >= 1 && (y < 11 || x % 3 !== 0),
  plant: (x, y) => (x >= 6 && y >= 8) || (y < 10 && Math.hypot(x - 4, y - 5) < 5),
  person: (x, y) => (y < 5 && x >= 5) || (y >= 5 && y < 12 && x >= 3) || (y >= 12 && (x === 5 || x === 6)),
  object: (x, y) => (x >= 6 && y >= 2) || (y >= 11 && y <= 14 && x >= 3),
  house: (x, y) => (y >= 3 && y < 8 && x >= 8 - (y - 2) * 1.6) || (y >= 8 && y < 15 && x >= 1),
};

/** Ink index per pixel: -1 empty, 0 ink, 1 indigo, 2 vermilion, 3 paper. */
export function spriteOf(g: Pick<Glimpse, 'kind' | 'seed'>): number[] {
  const h = hash(`${g.kind}:${g.seed}`) >>> 0;
  const px: number[] = [];
  for (let y = 0; y < SPRITE; y++) for (let x = 0; x < SPRITE; x++) {
    const hx = x < 8 ? x : 15 - x;
    if (!MASK[g.kind](hx, y)) { px.push(-1); continue; }
    const n = (hash(`${h}:${hx}:${y}`) >>> 0) % 10;
    const edge = !MASK[g.kind](hx - 1, y) || !MASK[g.kind](hx, y - 1) || !MASK[g.kind](hx, y + 1);
    px.push(edge ? 0 : n < 5 ? 1 : n < 7 ? 3 : n < 8 ? 2 : (h % 2 ? 1 : 3));
  }
  return px;
}

export const nameOfCard = (c: CharacterCard) => characterName(c, 0);
