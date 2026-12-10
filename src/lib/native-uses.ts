// How a plant or animal came to be used. A body in this world's tree has things it can give (its fibre binds, its stem stands, its sheets cover, its shell cuts, its
// sap seals, its venom kills, its pigment stains): `affordancesOf` reads those off the grown body (organism-phenotype.ts), never from a list of species. A use is
// found by a person: while she is handling the kind for food or the hunt (the chance rises with how much the thing offers, how pressing the want it answers is where she
// lives, and how curious she is), or by watching another animal do it (an animal's venom on its prey, a brooding animal lining its young's place with a plant). The first
// person to find it is kept with the tick, the place and how she came by it. Others at the place take it up by working beside her (kin and the young sooner, native-craft.ts);
// once several hold it, it is a practice of that place, and the place has a material it did not have: cord, pole, vessel, blade, cover, hide, resin, venom, dye, each
// of that very kind. Works (native-works.ts) makes its pieces of those, with the qualities that kind gives, and shelter (native-shelter.ts) reads them as the stuff
// of walls, roofs and bedding, so the first tools and buildings of a place are of what grew there. Rates are engine posits, bounded; nothing is told afterwards.
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { phenotypeOf, type Phenotype } from './organism-phenotype';
import { express } from './native-temperament';
import { ingenuity } from './native-vigilance';
import { noteLearnt, passOn, type LearntHow } from './native-craft';
import { noteThing } from './native-things';
import { kindsNear } from './native-nearby';

export const USES = { on: false, FIND: 0.012, WATCH: 0.004, TEACH: 0.06, PRACTICE: 3, MIN: 0.3, /** Default off: a plant whose seed pods carry hair (a furred dry fruit) or whose threads are fibrous gives spinnable thread, a soft binding that cord is not. */ THREAD: false, CARRY: 0.02, HANDLE: 0.1 };
export type UseKind = 'cord' | 'pole' | 'vessel' | 'blade' | 'cover' | 'hide' | 'resin' | 'venom' | 'dye' | 'thread';
export type Trait4 = 'hold' | 'reach' | 'edge' | 'bind';
export type Want = 'draw' | 'gather' | 'hunt' | 'prepare' | 'mend' | 'ward';
/** What each use is for (the want it answers), the qualities a piece of it has (posit), and the generic material it stands for in building. */
export const USE: Record<UseKind, { wants: Want[]; q: Record<Trait4, number>; builds?: string }> = {
  cord: { wants: ['mend', 'gather', 'prepare'], q: { hold: 0.4, reach: 0.2, edge: 0.05, bind: 1 }, builds: 'fibre' },
  pole: { wants: ['hunt', 'gather', 'ward'], q: { hold: 0.3, reach: 1, edge: 0.25, bind: 0.2 }, builds: 'wood' },
  vessel: { wants: ['draw', 'gather'], q: { hold: 1, reach: 0.1, edge: 0.05, bind: 0.2 } },
  blade: { wants: ['prepare', 'hunt'], q: { hold: 0.2, reach: 0.3, edge: 1, bind: 0.05 }, builds: 'stone' },
  cover: { wants: ['mend'], q: { hold: 0.6, reach: 0.15, edge: 0.05, bind: 0.6 }, builds: 'thatch' },
  hide: { wants: ['mend', 'draw', 'gather'], q: { hold: 0.8, reach: 0.1, edge: 0.05, bind: 0.45 }, builds: 'thatch' },
  resin: { wants: ['mend', 'draw'], q: { hold: 0.5, reach: 0.05, edge: 0.05, bind: 0.9 }, builds: 'clay' },
  venom: { wants: ['hunt', 'ward'], q: { hold: 0.05, reach: 0.4, edge: 0.9, bind: 0.05 } },
  dye: { wants: [], q: { hold: 0, reach: 0, edge: 0, bind: 0 } },
  thread: { wants: ['mend', 'draw'], q: { hold: 0.5, reach: 0.05, edge: 0.02, bind: 0.8 }, builds: 'fibre' },
};
/** The living kinds at a place (all roles), by their place in the tree. */
const presentAt = (w: NativeCivilization, siteId: string, niche: 'harvester' | 'ingestor') => kindsNear(w, siteId).filter(id => w.descent.radiation.nodes.find(n => n.id === id)?.niche === niche);
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
export interface Afford { use: UseKind; s: number; part: string }
/** What a grown body can give, 0..1 each (posit): the structure of its body decides. */
export function affordancesOf(ph: Phenotype): Afford[] {
  const s = ph.s, maker = ph.niche === 'harvester', animal = ph.niche === 'ingestor', L = ph.length, out: Afford[] = [], add = (use: UseKind, v: number, part: string) => { if (v >= USES.MIN) out.push({ use, s: c01(v), part }); };
  if (maker) {
    add('cord', 0.5 * (s.support === 'fibrous' ? 1 : 0) + 0.3 * (s.organ === 'threads' ? 1 : 0) + 0.15 * (s.branching === 'forked' || s.branching === 'plumed' ? 1 : 0) + 0.15 * (s.cycle === 'many-year' || s.cycle === 'long-lived' ? 1 : 0), s.organ === 'threads' ? 'its threads' : 'its fibre');
    if (USES.THREAD && ph.fibre) { const f = ph.fibre, hair = (s.fruit === 'pod' || s.fruit === 'dry') && s.surface === 'furred', fine = s.support === 'fibrous' && s.organ === 'threads'; add('thread', (hair ? 0.5 : fine ? 0.3 : 0.1 * (s.surface === 'furred' ? 1 : 0)) * (0.3 + 0.7 * f.length) * (0.4 + 0.6 * f.strength) * (0.5 + 0.5 * f.soft) * 2.2, hair ? 'the hair of its seed pods' : 'its fine fibre'); } else if (USES.THREAD) add('thread', 0.6 * ((s.fruit === 'pod' || s.fruit === 'dry') && s.surface === 'furred' ? 1 : 0) + 0.25 * (s.support === 'fibrous' && s.organ === 'threads' ? 1 : 0) + 0.15 * (s.surface === 'furred' ? 1 : 0), (s.fruit === 'pod' || s.fruit === 'dry') && s.surface === 'furred' ? 'the hair of its seed pods' : 'its fine fibre');
    add('pole', (s.form === 'upright' ? 1 : s.form === 'climbing' ? 0.55 : 0) * (s.support === 'soft' ? 0.3 : 1) * c01(L / 2), 'its stem');
    add('vessel', 0.45 * (s.store === 'stem' ? 1 : 0) + 0.3 * (s.organ === 'lobes' ? 1 : 0) + 0.25 * (s.fruit === 'dry' || s.fruit === 'pod' ? 1 : 0) * c01(L / 0.3), s.store === 'stem' ? 'its hollowed stem' : 'its husks and pods');
    add('cover', 0.55 * (s.organ === 'sheets' ? 1 : s.organ === 'threads' ? 0.7 : 0) + 0.3 * (s.form === 'mat' || s.form === 'tufted' || s.form === 'creeping' ? 1 : 0) * c01(L / 0.2) + 0.15 * (s.support !== 'soft' ? 1 : 0), s.organ === 'sheets' ? 'its broad sheets' : 'its growth');
    add('blade', 0.6 * (s.support === 'mineralised' ? 1 : 0) + 0.4 * (s.organ === 'spines' ? 1 : 0) + 0.2 * (s.defence === 'spines' || s.defence === 'armour' ? 1 : 0), s.organ === 'spines' ? 'its spines' : 'its hard tissue');
    add('resin', (s.scent === 'resinous' ? 0.8 : 0) + 0.2 * (ph.chem && ph.chem.toxic < 0.46 ? 1 : 0) * (s.scent === 'resinous' ? 1 : 0), 'its sap');
    if (ph.chem && ph.chem.toxic > 0.46) add('venom', 0.4 + (ph.chem.toxic - 0.46) * 1.2 + 0.2 * (ph.chem.toxType === 'stable' ? 1 : 0), 'its poison');
  }
  if (animal) {
    add('hide', 0.55 * (s.surface === 'furred' ? 1 : s.surface === 'scaled' ? 0.8 : s.surface === 'smooth' ? 0.35 : 0.2) * c01(L / 0.3) + 0.25 * (s.skeleton === 'internal' || s.skeleton === 'hydrostatic' ? 1 : 0), s.surface === 'furred' ? 'its fur' : s.surface === 'scaled' ? 'its scaled skin' : 'its skin');
    add('blade', 0.7 * (s.skeleton === 'shell' ? 1 : s.skeleton === 'jointed' ? 0.7 : s.skeleton === 'internal' ? 0.6 : 0) * c01(L / 0.1) + 0.25 * (s.organ === 'jaws' || s.organ === 'beak' ? 1 : 0), s.skeleton === 'shell' ? 'its shell' : s.skeleton === 'internal' ? 'its bones' : 'its jaws');
    add('cord', 0.5 * (s.skeleton === 'internal' || s.skeleton === 'jointed' ? 1 : 0) * c01(L / 0.5) + 0.2 * (s.surface === 'furred' ? 1 : 0), 'its sinew');
    add('vessel', 0.6 * (s.skeleton === 'shell' ? 1 : 0) * c01(L / 0.2) + 0.3 * (s.skeleton === 'hydrostatic' ? 1 : 0) * c01(L / 0.3), s.skeleton === 'shell' ? 'its shell' : 'its bladder');
    add('venom', (s.defence === 'venom' ? 0.8 : 0) + 0.2 * (ph.chem && ph.chem.toxic > 0.46 ? 1 : 0), 'its venom');
    add('pole', 0.5 * (s.skeleton === 'internal' ? 1 : 0) * c01(L / 1.5), 'its long bones');
  }
  if (ph.chem && ph.chem.compounds >= 10 && (s.hue !== 'a')) add('dye', c01(0.25 + ph.chem.compounds / 40) * (maker ? 1 : 0.6), maker ? 'its sap and petals' : 'its blood');
  return out;
}

export interface Use { id: string; /** the place it was carried from, when it was not found here */ carriedFrom?: string | undefined; ref: string; use: UseKind; siteId: string; tick: number; by: string; how: 'handling' | 'need' | 'watched' | 'carried'; /** the animal watched, when she saw another animal do it */ from?: string | undefined; part: string; s: number; keepers: string[]; /** when it became the practice of the place */ since?: number | undefined }
export const cloneUses = (x: Use[] | undefined): Use[] | undefined => x && x.map(a => ({ ...a, keepers: [...a.keepers] }));
const alive = (w: NativeCivilization, id: string) => { const p = w.people.find(x => x.id === id); return !!p && p.diedAt === undefined; };
/** The want a use answers at a place, 0..1 (the place's own pressures, as native-works.ts reads them). */
function wantAt(w: NativeCivilization, siteId: string, use: UseKind, press: Record<string, number> | undefined): number {
  if (!press) return 0.4; const ws = USE[use].wants; return ws.length ? ws.reduce((t, k) => Math.max(t, press[k] ?? 0), 0) : 0.3;
}
/** The want of a place for each purpose (as native-works.ts reads the place's own state). */
function pressOf(w: NativeCivilization, siteId: string): Record<string, number> | undefined {
  const e = w.eco?.sites[siteId]; if (!e) return undefined;
  return { draw: c01(Math.max(e.dirt, 0.6 - 2 * e.surface)), gather: c01(0.3 + 0.5 * (1 - e.plants)), hunt: e.herb > 0.04 ? c01(0.3 + e.herb) : 0, prepare: c01(0.25 + 0.4 * e.plants), mend: 0.4, ward: c01(2 * e.pred + 0.1) };
}
const key = (ref: string, use: UseKind, siteId: string) => `use:${ref}:${use}:${siteId}`;
const known = (w: NativeCivilization, ref: string, use: UseKind, siteId: string) => (w.uses ?? []).find(x => x.id === key(ref, use, siteId));
function found(w: NativeCivilization, p: NativePerson, ref: string, a: Afford, how: Use['how'], from?: string) {
  const id = key(ref, a.use, p.siteId), uses = (w.uses ??= []); if (uses.some(x => x.id === id)) return;
  const first = !uses.some(x => x.ref === ref && x.use === a.use);
  uses.push({ id, ref, use: a.use, siteId: p.siteId, tick: w.ticks, by: p.id, how, ...(from ? { from } : {}), part: a.part, s: +a.s.toFixed(2), keepers: [p.id] });
  noteLearnt(p, id, w.ticks, 'devised'); (p.skills ??= []).push(id as never);
  noteThing(w, `thing:${id}`, ref, `${a.use} of ${ref}`, { kind: 'shaped', by: p.id, site: p.siteId });
  w.records.push({ id, parents: [p.siteId, p.id, ref], step: w.ticks, domain: 'usage', process: `found a use: ${a.use} of ${ref}${first ? ' (first in the world)' : ''}`, parts: [], values: { strength: +a.s.toFixed(2) }, reason: `${p.name} found that ${a.part} would serve as ${a.use}${how === 'watched' ? `, from watching ${from ?? 'another beast'}` : how === 'need' ? ', pressed by the want' : ', handling it'}.` } as never);
}
/** She is handling this kind (for food or the hunt): she may notice what else it gives. Called from foraging. */
export function meet(w: NativeCivilization, p: NativePerson, ref: string) {
  if (!USES.on) return; const ph = phenotypeOf(w, ref); if (!ph || (ph.niche !== 'harvester' && ph.niche !== 'ingestor')) return;
  const press = pressOf(w, p.siteId), cur = (express(w, p, 'manipulation') + express(w, p, 'flexibility') + express(w, p, 'sensing')) / 3, led = p.ledger?.[ref], handled = led ? Math.min(1, (led.work + led.fed) / 6) : 0;
  for (const a of affordancesOf(ph)) { if (known(w, ref, a.use, p.siteId) || p.skills?.includes(key(ref, a.use, p.siteId) as never)) continue;
    const want = wantAt(w, p.siteId, a.use, press), pr = USES.FIND * a.s * a.s * (0.4 + cur) * (0.3 + want) * (0.6 + 0.6 * handled) * ingenuity(p);
    if (u(w.descent.seed, 'find', p.id, ref, a.use, w.ticks) < pr) found(w, p, ref, a, want > 0.6 ? 'need' : 'handling'); }
}
/** Once a tick per place: someone watches another animal, and teaching and practice. */
export function stepUses(w: NativeCivilization, tick: number) {
  if (!USES.on) return; const seed = w.descent.seed, by = new Map<string, NativePerson[]>();
  for (const p of w.people) if (p.diedAt === undefined && p.bornAt !== undefined) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const [siteId, here] of by) {
    const adults = here.filter(p => tick - (p.bornAt ?? 0) >= 600); if (!adults.length) continue;
    // Handling: where people keep to the few kinds about the place, each now and then handles one of them (as a forager does elsewhere, native-foraging.ts).
    const about = [...presentAt(w, siteId, 'harvester'), ...presentAt(w, siteId, 'ingestor')];
    if (about.length) for (const p of adults) if (u(seed, 'handle', p.id, tick) < USES.HANDLE) meet(w, p, about[Math.floor(u(seed, 'hk', p.id, tick) * about.length)]!);
    // Watching: a beast's venom on its prey; a brooding beast lining its young's place with some plant.
    const animals = presentAt(w, siteId, 'ingestor'), plants = presentAt(w, siteId, 'harvester');
    if (animals.length && u(seed, 'watch', siteId, tick) < USES.WATCH * Math.min(3, adults.length)) {
      const p = adults[Math.floor(u(seed, 'whom', siteId, tick) * adults.length)]!, an = animals[Math.floor(u(seed, 'which', siteId, tick) * animals.length)]!, aph = phenotypeOf(w, an);
      if (aph) { const ven = affordancesOf(aph).find(a => a.use === 'venom');
        if (ven && aph.s.defence === 'venom' && !known(w, an, 'venom', siteId)) found(w, p, an, ven, 'watched', an);
        else if (aph.s.rearing === 'brood' || aph.s.rearing === 'eggs') { const best = plants.map(r => ({ r, a: affordancesOf(phenotypeOf(w, r)!).find(x => x.use === 'cover' || x.use === 'cord') })).filter(x => x.a).sort((x, y) => y.a!.s - x.a!.s)[0]; if (best && !known(w, best.r, best.a!.use, siteId)) found(w, p, best.r, best.a!, 'watched', an); } }
    }
    // Carried: what a keeper knows she takes with her as an idea (this kind of body serves for this), and where the same kind of body does not grow she tries what here is nearest to it.
    for (const us of (w.uses ?? []).slice()) { if (us.siteId === siteId) continue; const k = here.find(p => us.keepers.includes(p.id)); if (!k || (w.uses ?? []).some(x => x.siteId === siteId && x.use === us.use) || u(seed, 'carry', k.id, us.id, tick) >= USES.CARRY) continue;
      const pool = (USE[us.use].wants.length && (us.use === 'venom' || us.use === 'hide' || us.use === 'blade' || us.use === 'vessel') ? [...plants, ...animals] : plants.concat(animals)), best = pool.map(r => ({ r, a: affordancesOf(phenotypeOf(w, r)!).find(x => x.use === us.use) })).filter(x => x.a).sort((x, y) => y.a!.s - x.a!.s || (x.r < y.r ? -1 : 1))[0]; if (!best) continue;
      const id = key(best.r, us.use, siteId); if ((w.uses ?? []).some(x => x.id === id)) continue; (w.uses ??= []).push({ id, ref: best.r, use: us.use, siteId, tick, by: us.by, how: 'carried', part: best.a!.part, s: +best.a!.s.toFixed(2), keepers: [k.id], carriedFrom: us.siteId }); (k.skills ??= []).push(id as never); noteLearnt(k, id, tick, 'shown', us.by); }
    // Teaching: those who hold a use work beside those who do not.
    for (const us of (w.uses ?? [])) { if (us.siteId !== siteId) continue; us.keepers = us.keepers.filter(id => alive(w, id));
      const keep = here.filter(p => us.keepers.includes(p.id)); if (keep.length) for (const l of here) { if (us.keepers.includes(l.id)) continue; const t = keep[Math.floor(u(seed, 'tch', l.id, us.id, tick) * keep.length)]!, po = passOn(w, t, l);
        if (u(seed, 'lrn', l.id, us.id, tick) < USES.TEACH * po.mult * (0.5 + express(w, l, 'flexibility'))) { us.keepers.push(l.id); (l.skills ??= []).push(us.id as never); noteLearnt(l, us.id, tick, po.how as LearntHow, t.id); } }
      if (us.since === undefined && us.keepers.length >= USES.PRACTICE) { us.since = tick; noteThing(w, `thing:${us.id}`, us.ref, `${us.use} of ${us.ref}`, { kind: 'taught', by: us.by, site: siteId }); w.records.push({ id: `${us.id}:practice`, parents: [siteId, us.id], step: tick, domain: 'usage', process: `a practice of ${siteId}: ${us.use} of ${us.ref}`, parts: [], values: { keepers: us.keepers.length }, reason: `${us.keepers.length} here now know how, since ${(w.people.find(x => x.id === us.by) ?? { name: 'someone' }).name} first found it.` } as never); } }
  }
}
/** What the practices of a place give it: tokens (`cord:life:123`) with the quality each has, strongest per kind. */
export function usedAt(w: NativeCivilization, siteId: string): { token: string; use: UseKind; ref: string; s: number }[] {
  return (w.uses ?? []).filter(x => x.siteId === siteId && x.since !== undefined && x.keepers.length > 0 && x.use !== 'dye').map(x => ({ token: `${x.use}:${x.ref}`, use: x.use, ref: x.ref, s: x.s }));
}
/** The qualities of a piece made of such a token (the use's own, scaled by how much the body gives). */
export function qualityOfToken(token: string, w?: NativeCivilization, siteId?: string): Record<Trait4, number> | undefined {
  const use = token.split(':')[0] as UseKind, d = USE[use]; if (!d) return undefined; const s = w && siteId ? (usedAt(w, siteId).find(x => x.token === token)?.s ?? 0.6) : 0.6;
  return Object.fromEntries((Object.keys(d.q) as Trait4[]).map(k => [k, d.q[k] * (0.7 + 0.5 * s)])) as Record<Trait4, number>; // a material its keepers know well serves a little better than the same stuff found lying about
}
/** The generic building materials the practices of a place stand for (so a roof can be of thatch where no grass grows, if a plant's sheets are kept for it). */
export const buildsFrom = (w: NativeCivilization, siteId: string): string[] => [...new Set(usedAt(w, siteId).map(x => USE[x.use].builds).filter((x): x is string => !!x))];

const SAY: Record<UseKind, string> = { thread: 'spinning and mending', cord: 'binding and mending', pole: 'poles for the hunt and the ward', vessel: 'holding and carrying', blade: 'cutting', cover: 'covering roofs and beds', hide: 'wrapping, carrying and keeping warm', resin: 'sealing and sticking', venom: 'tipping what is thrown', dye: 'staining' };
const HOW: Record<Use['how'], string> = { handling: 'while handling it for food', need: 'when the want of it was pressing', carried: 'by trying here what was known elsewhere', watched: 'from watching another beast do it' };
export interface UseAccount { text: string; finder: string; siteId: string; tick: number; kept: boolean; ref: string }
/** What a kind is used for where she lives (what she has seen kept, or been shown), and who first found it, in her words: told as a story of its finding. */
export function useAccounts(w: NativeCivilization, p: NativePerson, ref: string, nameOf: (id: string) => string, siteName: (id: string) => string): UseAccount[] {
  const all = (w.uses ?? []).filter(x => x.ref === ref), out: UseAccount[] = [];
  for (const x of all.filter(y => y.siteId === p.siteId && (y.since !== undefined || y.keepers.includes(p.id)))) {
    const first = all.filter(y => y.use === x.use).sort((a, b) => a.tick - b.tick)[0]!, mine = x.keepers.includes(p.id), who = x.by === p.id ? 'I' : nameOf(x.by), other = first.id !== x.id || !!x.carriedFrom;
    const origin = other ? `${nameOf(first.by)} was first to find it, at ${siteName(first.siteId)}, and it came here by word` : `${who === 'I' ? 'I was' : `${who} was`} the first to find it, ${HOW[x.how]}${x.from ? '' : ''}`;
    out.push({ text: `${x.part.charAt(0).toUpperCase() + x.part.slice(1)} ${/\band\b/.test(x.part) || /[^s]s$/.test(x.part) ? 'are' : 'is'} kept here for ${SAY[x.use]}${mine ? ', and I know how' : ''}. ${origin.charAt(0).toUpperCase() + origin.slice(1)}${x.since !== undefined ? `; ${x.keepers.length} keep it now` : ''}`, finder: other ? first.by : x.by, siteId: other ? first.siteId : x.siteId, tick: x.tick, kept: x.since !== undefined, ref });
  }
  return out;
}
