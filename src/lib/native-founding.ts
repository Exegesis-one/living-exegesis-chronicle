// Daughter settlements: when a site holds more people than its land can feed, the hungriest
// leave together and found a new site at a standing lineage nobody yet works. Nothing is invented:
// the founders, their parent site and the worked lineage are all recorded parents of the new site.
import type { NativeCivilization } from './native-civilization';
import { coinWord, type LexiconContext } from './word-lineage';
import { capacityOf, dayOf } from './native-kinship';
import { hash } from './library';
import { SETTLE, chooseSite } from './native-settle';
import { mapOf } from './native-map';

/** instrument: where each SETTLE founding went and why */
export const FOUNDED: { tick: number; id: string; from: string; tx: number; ty: number; score: number; needs: Record<string, number>; afford: Record<string, number>; parentAfford: Record<string, number> }[] = [];
export const FOUNDING_EVERY = 256, MAX_SITES = 16, CROWDING = 1.3;

/** Called once per tick; acts only on the founding cadence. Mutates the working copy `w`. */
export function foundDaughterSites(w: NativeCivilization, ctx: LexiconContext) {
  if (w.ticks % FOUNDING_EVERY !== 0 || w.sites.length >= MAX_SITES) return;
  const day = dayOf(w), living = w.people.filter(p => p.diedAt === undefined);
  const worked = new Set(w.sites.map(s => s.ecologyId));
  const free = w.descent.radiation.nodes.filter(n => n.extinctAt === undefined && !worked.has(n.id) && (n.niche === 'harvester' || n.niche === 'recycler' || n.niche === 'microbe'));
  if (!free.length) return;
  // The most overcrowded site buds, if any is over its land's capacity.
  const crowd = w.sites.map(s => ({ s, here: living.filter(p => p.siteId === s.id), cap: capacityOf(w, s.id, day) }))
    .filter(c => c.here.length >= 4 && c.here.length > c.cap * CROWDING).sort((a, b) => b.here.length / b.cap - a.here.length / a.cap)[0];
  if (!crowd) return;
  // SETTLE: the founders go where the map best supplies what the parent lacks, and work the nearest standing lineage there.
  const pick = SETTLE.on ? chooseSite(w, crowd.s.id) : undefined, mm = pick ? mapOf(w) : undefined;
  const near = pick && mm ? [...free].map(n => ({ n, d: ((mm.kinds.find(k => k.id === n.id)?.tx ?? -999) - pick.tx) ** 2 + ((mm.kinds.find(k => k.id === n.id)?.ty ?? -999) - pick.ty) ** 2 })).sort((a, b) => a.d - b.d || a.n.id.localeCompare(b.n.id))[0]?.n : undefined;
  const ecology = near ?? free[hash(`${w.descent.seed}:found:${w.ticks}`) % free.length]!;
  const id = `site:${w.sites.length}`, nameId = `name:${id}`;
  const word = coinWord(ctx, { id: nameId, features: [...ecology.parts.map(p => `part:${p}`), `site:${crowd.s.id}`], frequency: 0.25 }, w.descent.lexicon, 40);
  w.descent.lexicon.push(word);
  const taken = new Set([...w.people.map(p => p.name), ...w.sites.map(s => s.name)]);
  let name = word.form.units.join(' ');
  for (let k = 0; taken.has(name) && k < 64; k++) name = `${name} ${word.form.units[k % word.form.units.length] ?? 'a'}`;
  // The hungriest third leave (at least two, so a pair can still talk), leaving the parent viable.
  const leave = Math.max(2, Math.floor(crowd.here.length / 3));
  const founders = [...crowd.here].sort((a, b) => (a.store ?? 0) - (b.store ?? 0) || a.id.localeCompare(b.id)).slice(0, leave);
  const h = hash(`${w.descent.seed}:found-at:${id}`), ang = (h % 360) * Math.PI / 180, dist = 140 + (h >>> 9) % 120;
  const clampN = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  w.sites.push({ id, ecologyId: ecology.id, name, parentIds: [ecology.id, nameId, crowd.s.id, ...founders.map(f => f.id)],
    x: pick && mm ? clampN(60 + (pick.tx / mm.w) * 880, 60, 940) : clampN(crowd.s.x + Math.cos(ang) * dist, 60, 940), y: pick && mm ? clampN(60 + (pick.ty / mm.h) * 580, 60, 640) : clampN(crowd.s.y + Math.sin(ang) * dist, 60, 640), ...(pick ? { at: { tx: pick.tx, ty: pick.ty } } : {}) });
  if (pick) FOUNDED.push({ tick: w.ticks, id, from: crowd.s.id, tx: pick.tx, ty: pick.ty, score: pick.score, needs: pick.needs, afford: pick.afford, parentAfford: pick.parent });
  for (const f of founders) f.siteId = id;
  w.records.push({ id, parents: [crowd.s.id, ecology.id, nameId, ...founders.map(f => f.id)], step: w.ticks, domain: 'usage', process: 'daughter settlement founded',
    parts: ['template', 'tether'], values: { founders: founders.length, crowding: crowd.here.length / crowd.cap },
    reason: 'More lived at the parent site than its land could feed; the hungriest went together to a standing lineage nobody yet worked.' });
}
