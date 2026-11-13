// Bonds, births and clone lines in a native civilization EMERGE from how people's days go; nothing
// here is a counter that fires. Each person carries a mood, a health and a store of what they have
// gathered. The weather of each site drifts over spells of days; bad weather hurts, good weather
// lifts. A contact lands well or badly from both people's moods, whether the work succeeded, and
// chance; that leaves a warmth (affinity) from each toward the other, which fades and can go sour.
// A BOND is a choice taken on a good moment by two people who have both come to warm to one another
// (one goes to live at the other's site); it can lapse if the warmth sours. A CHILD needs a bonded
// female and male who are both well, in good humour and not lately a parent; a CLONE BUDS when a
// clone is well-stocked, healthy and in good humour. A hurt person does neither. Clones are identical
// to the parent at first and differ only by a mutation (like plants).
// Every constant is an engine posit (stated, not calibrated). Deterministic in the world seed.
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import type { DescentRecord } from './descent-types';
import type { LexiconContext } from './word-lineage';
import { coinWord } from './word-lineage';
import { hash } from './library';

export interface Bond { a: string; b: string; tick: number; siteId: string; moved?: string; endedAt?: number }
export const MAX_PEOPLE = 14, CLONE_MUTATION = 0.35, WARM_AT = 1.6, REFRACTORY = 160, BUDDING_STORE = 3;

const unit = (seed: number, tag: string) => (hash(`${seed}:${tag}`) % 10000) / 10000;
/** Weather at a site on a given day, -1 (hard) .. 1 (fair): smooth over spells of ~4 days, world-wide harshness. */
export function weatherOf(w: NativeCivilization, siteId: string, day: number): number {
  const seed = w.descent.seed, k = Math.floor(day / 4), f = (day % 4) / 4, t = f * f * (3 - 2 * f);
  const at = (i: number) => unit(seed, `weather:${siteId}:${i}`) * 2 - 1;
  const harsh = 0.45 + unit(seed, 'harshness') * 0.4;
  return (at(k) * (1 - t) + at(k + 1) * t) * harsh;
}
export const dayOf = (w: NativeCivilization) => Math.floor(w.ticks / Math.max(1, w.people.length));
const clamp = (x: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, x));
const stateOf = (p: NativePerson) => { p.mood ??= 0; p.health ??= 1; p.store ??= 0; return p as NativePerson & { mood: number; health: number; store: number }; };

/** Called once per contact: moods and health move, warmth is kept, and bonds, children and buds may follow. */
export function kinStep(w: NativeCivilization, ctx: LexiconContext, actorId: string, listenerId: string, e: NativeReceipt, r: () => number) {
  const rp = w.descent.reproduction; if (!rp) return;
  const A = w.people.find(p => p.id === actorId), B = w.people.find(p => p.id === listenerId); if (!A || !B) return;
  const a = stateOf(A), b = stateOf(B), day = dayOf(w);
  // The day: weather where each stands, a chance of being hurt in hard weather, slow mending.
  for (const p of [a, b]) {
    const wx = weatherOf(w, p.siteId, day);
    p.mood = clamp(p.mood * 0.85 + 0.15 * (wx * 1.4 + (p.health - 0.6) + (r() - 0.5) * 0.8));
    if (r() < 0.012 + 0.05 * Math.max(0, -wx)) { p.health = clamp(p.health - (0.25 + r() * 0.4), 0, 1); p.mood = clamp(p.mood - 0.4); }
    else p.health = clamp(p.health + 0.015, 0, 1);
    p.store = Math.max(0, p.store * 0.995 + (e.outcome > 0 ? e.outcome : 0) * (p === a ? 1 : 0.5) * 1.5);
  }
  // How it went between them, and the warmth each keeps of it.
  const went = clamp((a.mood + b.mood) / 2 + (e.success ? 0.35 : -0.25) + (r() - 0.5) * 0.6);
  const aff = (w.affinity ??= {}), ab = `${a.id}>${b.id}`, ba = `${b.id}>${a.id}`;
  aff[ab] = (aff[ab] ?? 0) * 0.95 + 0.3 * went * (a.health < 0.3 ? 0.3 : 1);
  aff[ba] = (aff[ba] ?? 0) * 0.95 + 0.3 * went * (b.health < 0.3 ? 0.3 : 1);
  const bonds = (w.bonds ??= []), key = [a.id, b.id].sort().join('>');
  const open = bonds.find(x => !x.endedAt && [x.a, x.b].sort().join('>') === key);
  const well = (p: typeof a) => p.health > 0.5 && p.mood > 0.1;
  if (open) {
    if ((aff[ab] ?? 0) < 0.2 && (aff[ba] ?? 0) < 0.6 && r() < 0.25) {
      open.endedAt = w.ticks;
      w.records.push({ id: `bond-lapsed:${a.id}:${b.id}:${w.ticks}`, parents: [a.id, b.id], step: w.ticks, domain: 'usage', process: 'a bond lapsed', parts: ['tether'], values: { warmth: aff[ab] ?? 0 }, reason: 'Warmth soured between two who had chosen to live among one another.' });
    }
  } else if ((aff[ab] ?? 0) >= WARM_AT && (aff[ba] ?? 0) >= WARM_AT && well(a) && well(b) && r() < 0.3) {
    // A good moment, and both have come to warm to the other: they decide. The poorer in stores goes to the other's site.
    const mover = a.store <= b.store ? a : b, stays = mover === a ? b : a, moved = mover.siteId !== stays.siteId ? mover.id : undefined;
    if (moved) mover.siteId = stays.siteId;
    bonds.push({ a: a.id, b: b.id, tick: w.ticks, siteId: stays.siteId, ...(moved ? { moved } : {}) });
    w.records.push({ id: `bond:${a.id}:${b.id}:${w.ticks}`, parents: [a.id, b.id], step: w.ticks, domain: 'usage', process: 'two chose to live among one another', parts: ['tether'], values: { warmth: Math.min(aff[ab] ?? 0, aff[ba] ?? 0), mood: (a.mood + b.mood) / 2 },
      reason: 'Kin are made by choice: after contacts that went well on days that were good, two decided to live at one site.' });
  }
  if (w.people.length >= MAX_PEOPLE) return;
  const idle = (p: typeof a) => !p.lastBirth || w.ticks - p.lastBirth > REFRACTORY;
  const bear = (parents: ReturnType<typeof stateOf>[], sex: NonNullable<NativePerson['sex']>, extra: Partial<NativePerson>) => {
    const from = parents[0]; if (!from) return;
    const site = w.sites.find(s => s.id === from.siteId); if (!site) return;
    const id = `person:born:${w.ticks}`, nameId = `name:${id}`;
    if (w.people.some(p => p.id === id)) return;
    const word = coinWord(ctx, { id: nameId, features: [`participant:kin:${from.id}`, 'part:tether', `site:${site.id}`], frequency: 0.25 }, w.descent.lexicon, 40);
    w.descent.lexicon.push(word);
    const rec: DescentRecord = { id: nameId, parents: [...parents.map(p => p.id), word.parent.startsWith('need:') ? 'body:derived' : word.parent], step: w.ticks, domain: 'usage', process: 'locally coined identifying form', parts: ['template', 'tether'], values: { distinct: word.homophone ? 0 : 1 }, reason: "A child is named from the parent's held forms, varied until contrastive." };
    w.records.push(rec, { id, parents: parents.map(p => p.id), step: w.ticks, domain: 'body', process: extra.mutations !== undefined ? 'a clone budded from one parent' : 'a child born of two bonded parents', parts: ['template'], values: { mutations: extra.mutations ?? 0, mood: from.mood, store: from.store }, reason: "Reproduction by the world's recorded mode, when the parents were well and in good humour; a clone is identical at first and differs only by mutation." });
    w.people.push({ id, name: word.form.units.join(' '), nameParents: [nameId, ...parents.map(p => p.id)], siteId: site.id, ancestorId: from.ancestorId, originEpisodeId: from.originEpisodeId,
      known: {}, stories: [], games: [], sex, bornAt: w.ticks, parentIds: parents.map(p => p.id), mood: 0.3, health: 1, store: 0, ...extra });
    for (const p of parents) { p.lastBirth = w.ticks; p.health = clamp(p.health - 0.2, 0, 1); p.store *= 0.5; }
  };
  // A child: a bonded female and male who are here together, well, in good humour and not lately parents.
  if (open && a.sex !== 'clone' && b.sex !== 'clone' && a.sex !== b.sex && well(a) && well(b) && idle(a) && idle(b) && weatherOf(w, a.siteId, day) > -0.1 && r() < 0.06) { bear([a, b], r() < 0.5 ? 'female' : 'male', {}); return; }
  // A bud: a clone that is stocked, healthy and in good humour.
  for (const c of [a, b]) if (c.sex === 'clone' && well(c) && c.health > 0.7 && c.store >= BUDDING_STORE && idle(c) && r() < 0.05) {
    bear([c], 'clone', { mutations: (c.mutations ?? 0) + (r() < CLONE_MUTATION ? 1 : 0), lineId: c.lineId ?? c.id }); return;
  }
}
