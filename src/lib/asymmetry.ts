// Economic asymmetry and radical creeds. Communities poorer than the regional mean accumulate
// resentment toward the richest neighbour; past a threshold they adopt a creed shaped by the
// books their people reason from (see corpus-reasoning). Creeds then act in the background:
// raiding, levelling, renouncing or refusing. Pure, deterministic, active-tick only; optional fields.
import { hash } from './library';
import { chronicleYear, type AmnesiacState, type CharacterCard, type Citation, type Community } from './amnesiac';
import { FOODS, lifeOf, type Material } from './livelihood';
import { heritageOf, precedentFor, type Heritage } from './corpus-reasoning';
import { wealthOf } from './kinship';
import { recordWorldEvent, type WorldEvent } from './events';

export type CreedKind = 'raiders' | 'levellers' | 'ascetics' | 'refusers';
export interface Creed { kind: CreedKind; name: string; tenet: string; against?: string; since: number; citation: Citation }
export const ASYMMETRY_STEPS = 6;
export const RADICAL_THRESHOLD = 6;

const HERITAGE_CREED: Record<Heritage, CreedKind> = { leviathan: 'raiders', contraries: 'levellers', preacher: 'levellers', urn: 'ascetics', melancholy: 'ascetics', refusal: 'refusers' };
export const CREED_TENET: Record<CreedKind, (rich: string) => string> = {
  raiders: rich => `what ${rich} hoards was taken from the land first, and may be taken back`,
  levellers: rich => `no household eats while another starves; ${rich}'s fences mean nothing here`,
  ascetics: rich => `possessions are the rot; let ${rich} drown in its stores while we keep nothing`,
  refusers: rich => `we will not trade, bow or answer to ${rich} again`,
};
const CREED_NAME: Record<CreedKind, string> = { raiders: 'the Taking', levellers: 'the Common Pot', ascetics: 'the Bare Hand', refusers: 'the Closed Door' };

const nameOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'A neighbour';
export const creedOfCommunity = (s: AmnesiacState, c: CharacterCard) => s.world?.communities.find(g => g.id === c.communityId)?.creed;

/** Mean holdings per resident of each community. */
export function standings(s: AmnesiacState): { community: Community; wealth: number; hunger: number }[] {
  return (s.world?.communities ?? []).map(community => {
    const people = community.residents.map(id => s.characters.find(c => c.id === id)).filter((c): c is CharacterCard => !!c);
    const n = Math.max(1, people.length);
    return { community, wealth: people.reduce((t, c) => t + wealthOf(s, c), 0) / n, hunger: people.filter(c => lifeOf(c).food <= 1).length / n };
  });
}

const addStore = (c: CharacterCard, m: Material, d: number): CharacterCard => { const l = lifeOf(c); return { ...c, life: { ...l, stores: { ...l.stores, [m]: Math.max(0, (l.stores[m] ?? 0) + d) } } }; };
const logOn = (c: CharacterCard, tick: number, text: string, withId?: string): CharacterCard => { const l = lifeOf(c); if (l.log.some(e => e.text === text && e.withId === withId)) return c; return { ...c, life: { ...l, log: [...l.log, { tick, kind: 'social' as const, text, ...(withId ? { withId } : {}) }].slice(-8) } }; };

export function growAsymmetry(input: AmnesiacState): AmnesiacState {
  if (!input.world || input.world.ticks % ASYMMETRY_STEPS !== 0 || input.world.communities.length < 2) return input;
  const tick = input.world.ticks, year = chronicleYear(tick);
  const table = standings(input);
  const mean = table.reduce((t, x) => t + x.wealth, 0) / table.length;
  const richest = [...table].sort((a, b) => b.wealth - a.wealth || a.community.id.localeCompare(b.community.id))[0]!.community;
  const chars = new Map(input.characters.map(c => [c.id, c]));
  const events: WorldEvent[] = [];
  const journal: AmnesiacState['journal'] = [];
  const communities = input.world.communities.map(g => {
    const row = table.find(x => x.community.id === g.id)!;
    const poorer = g.id !== richest.id && row.wealth < mean * 0.75;
    const resentment = Math.min(12, Math.max(0, (g.resentment ?? 0) + (poorer ? 1 + Math.round(row.hunger * 2) : -1)));
    let next: Community = { ...g, resentment };
    if (!g.creed && resentment >= RADICAL_THRESHOLD) {
      // The creed follows the reasoning tradition most of its people were raised in.
      const people = g.residents.map(id => chars.get(id)).filter((c): c is CharacterCard => !!c);
      const counts = new Map<Heritage, number>();
      for (const c of people) counts.set(heritageOf(c).id, (counts.get(heritageOf(c).id) ?? 0) + 1);
      const heritage = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? 'contraries';
      const kind = HERITAGE_CREED[heritage];
      const voice = people[0];
      const p = voice ? precedentFor(voice, `${richest.name} hoards`) : undefined;
      const citation = p?.citation ?? g.customs[0]?.citation ?? { text: '', cite: '', note: '' };
      const creed: Creed = { kind, name: CREED_NAME[kind], tenet: CREED_TENET[kind](richest.name), against: richest.id, since: tick, citation: { ...citation, note: `${g.name} turns to ${CREED_NAME[kind]}.` } };
      next = { ...next, creed };
      events.push({ id: `creed-${g.id}`, year, tick, kind: 'creed', motifs: ['power'], citation: creed.citation, settlementId: g.id, witnesses: g.residents.slice(0, 4),
        text: `Hungry and shut out, ${g.name} took up ${creed.name}: ${creed.tenet}` });
      journal.push({ chapter: input.chapter, phase: input.phase, heading: `${g.name} turns radical`, text: `Poorer than its neighbours for too long, ${g.name} now holds that ${creed.tenet}.`, citation: creed.citation, tick });
    }
    return next;
  });
  // Creeds act. Each acting community moves once per cycle; effects are bounded and logged.
  for (const g of communities.filter(x => x.creed)) {
    const people = g.residents.map(id => chars.get(id)).filter((c): c is CharacterCard => !!c);
    if (!people.length) continue;
    const seed = hash(`${g.id}:${tick}:creed`);
    const actor = people[seed % people.length]!;
    const target = communities.find(x => x.id === g.creed!.against);
    const victims = (target?.residents ?? []).map(id => chars.get(id)).filter((c): c is CharacterCard => !!c);
    if (g.creed!.kind === 'raiders' && victims.length) {
      const victim = [...victims].sort((a, b) => wealthOf(input, b) - wealthOf(input, a))[0]!;
      const food = FOODS.find(f => (lifeOf(victim).stores[f] ?? 0) >= 1);
      if (!food) continue;
      let a = addStore(actor, food, 1), v = addStore(victim, food, -1);
      a = logOn({ ...a, bonds: { ...a.bonds, [v.id]: (a.bonds?.[v.id] ?? 0) - 1 } }, tick, `Took ${food} from ${nameOf(v)}'s store, as is owed`, v.id);
      v = logOn({ ...v, bonds: { ...v.bonds, [a.id]: (v.bonds?.[a.id] ?? 0) - 2 }, recollections: [...(v.recollections ?? []), { text: `${nameOf(a)} of ${g.name} raided my ${food}`, withId: a.id, tick, cite: g.creed!.citation.cite, stance: 'denied' as const }].slice(-8) }, tick, `${nameOf(a)} raided my ${food}`, a.id);
      chars.set(a.id, a); chars.set(v.id, v);
      events.push({ id: `raid-${g.id}-${tick}`, year, tick, kind: 'raid', motifs: ['power'], citation: g.creed!.citation, settlementId: target!.id, witnesses: [a.id, v.id], text: `${nameOf(a)} of ${g.name} took ${food} from ${nameOf(v)} by force` });
    } else if (g.creed!.kind === 'levellers') {
      // Pool every food store and divide it evenly.
      for (const f of FOODS) {
        const sum = people.reduce((t, c) => t + (lifeOf(chars.get(c.id)!).stores[f] ?? 0), 0);
        const each = Math.floor(sum / people.length);
        for (const c of people) { const cur = chars.get(c.id)!; const l = lifeOf(cur); chars.set(c.id, { ...cur, life: { ...l, stores: { ...l.stores, [f]: each } } }); }
      }
      chars.set(actor.id, logOn(chars.get(actor.id)!, tick, `Shared out the common pot of ${g.name}`));
    } else if (g.creed!.kind === 'ascetics') {
      const cur = chars.get(actor.id)!, l = lifeOf(cur);
      if ((l.stores.goods ?? 0) > 0) chars.set(actor.id, logOn({ ...cur, life: { ...l, stores: { ...l.stores, goods: 0 }, morale: Math.min(6, l.morale + 1) } }, tick, 'Burned my made goods; owning them was the sickness'));
    } else if (g.creed!.kind === 'refusers') {
      for (const v of victims.slice(0, 3)) { const cur = chars.get(actor.id)!; chars.set(actor.id, { ...cur, bonds: { ...cur.bonds, [v.id]: Math.min(cur.bonds?.[v.id] ?? 0, -1) } }); }
      chars.set(actor.id, logOn(chars.get(actor.id)!, tick, `Turned away a trader from ${target?.name ?? 'the rich'}`));
    }
  }
  let s: AmnesiacState = { ...input, characters: input.characters.map(c => chars.get(c.id) ?? c), world: { ...input.world, communities }, journal: [...input.journal, ...journal] };
  for (const e of events) s = recordWorldEvent(s, e);
  return s;
}
