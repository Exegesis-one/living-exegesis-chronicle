// Upbringing and daily life: childhood incidents, lasting quirks and marks, children's ambitions,
// and the thousands of small meetings between neighbours. Everything is derived on demand from the
// saved world (home ground, real buildings, real neighbours, capacities, kin), so nothing extra is
// saved, old books load unchanged, and both people in a meeting remember the same thing. Pure, offline.
import { hash } from './library';
import { chronicleYear, characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { kinAge, kinOf } from './kinship';
import { capacitiesOf, chooseNiche, nicheContext } from './niche';
import { evolvedLife } from './living-natural-history';
import { FIGURE_OPTIONS, figureFor, type FigureSlot } from './portrait';
import { ledgerOf } from './events';
import { composeOral, habitFromOral } from './oral-atoms';

export type LifeStage = 'child' | 'youth' | 'adult' | 'elder';
export const stageOf = (age: number): LifeStage => age < 13 ? 'child' : age < 18 ? 'youth' : age < 60 ? 'adult' : 'elder';
export const lifeStage = (s: AmnesiacState, c: CharacterCard) => stageOf(kinAge(c, s));

export interface Incident { age: number; year: number; text: string; quirk: string; withId?: string; mark?: { slot: FigureSlot; option: string }; source?: { kind: 'tradition' | 'event'; id: string } }
const at = <T,>(xs: readonly T[], n: number) => xs[(n >>> 0) % xs.length]!;
const nameOf = (c: CharacterCard) => characterName(c, 0);
const trade = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();

function homeOf(s: AmnesiacState, c: CharacterCard) {
  const g = s.world?.communities.find(x => x.id === c.communityId);
  const site = s.world?.infill.find(p => p.id === g?.siteId);
  const buildings = (s.world?.buildings ?? []).filter(b => b.communityId === g?.id && b.completedTick !== undefined);
  const life = site ? evolvedLife(s, site, 0) : { trees: [], plants: [], animals: [] };
  return { g, site, buildings, life, terrain: site?.terrain ?? 'land' };
}

/** People of the same settlement whose childhoods overlapped (within four years of age). */
function peersOf(s: AmnesiacState, c: CharacterCard) {
  const age = kinAge(c, s);
  return s.characters.filter(x => x.id !== c.id && x.communityId && x.communityId === c.communityId && Math.abs(kinAge(x, s) - age) <= 4);
}

/** Childhood is projected only from actual telling receipts and witnessed episodes.
 * No age-clamped encounters, retrospective dares, or twin stories are fabricated. */
export function incidentsOf(s: AmnesiacState, c: CharacterCard): Incident[] {
  const now = chronicleYear(s.world?.ticks ?? 0), born = c.kin?.bornYear ?? now - kinAge(c, s);
  const out: Incident[] = [];
  for (const r of c.oralReceipts ?? []) {
    if (!r.accepted || !r.habit || r.age < 4 || r.age > 13 || r.tick > (s.world?.ticks ?? 0)) continue;
    const teacher = s.characters.find(p => p.id === r.fromId);
    out.push({ age: r.age, year: r.year, text: `heard ${teacher ? nameOf(teacher) : 'a giver whose name is no longer recorded'} say “${r.words}”`, quirk: r.habit,
      withId: r.fromId, source: { kind: 'tradition', id: r.id } });
  }
  for (const e of ledgerOf(s)) {
    const age = e.year - born;
    if (age < 4 || age > 13 || e.year > now || !e.witnesses?.includes(c.id)) continue;
    if (!['flood', 'wreck', 'blight', 'death', 'raid', 'dispute'].includes(e.kind)) continue;
    const geometry = composeOral(e, s.world?.communities.find(g => g.id === e.settlementId) ?? { id: '', name: '' });
    if (!geometry) continue;
    out.push({ age, year: e.year, text: `witnessed ${e.text.replace(/\.$/, '')}`, quirk: habitFromOral(geometry), source: { kind: 'event', id: e.id } });
  }
  return out.sort((a, b) => a.year - b.year).slice(0, 6);
}

/** What incidents others remember involving this person (the other side of the same moment). */
export function incidentsWitnessed(s: AmnesiacState, c: CharacterCard): (Incident & { ofId: string })[] {
  return peersOf(s, c).flatMap(p => incidentsOf(s, p).filter(i => i.withId === c.id).map(i => ({ ...i, ofId: p.id })));
}

/** Children's and youths' ambitions: a trade they lean toward from capacity and local ground, plus an interest. */
export function ambitionOf(s: AmnesiacState, c: CharacterCard): { aim: string; interest: string } | null {
  const age = kinAge(c, s);
  if (age >= 18 || !c.communityId) return null;
  const g = s.world?.communities.find(x => x.id === c.communityId);
  const home = homeOf(s, c), h = hash(`${c.id}#ambition`), k = capacitiesOf(c);
  let aim = trade(c);
  if (g) { try { aim = chooseNiche(k, nicheContext(s, g), h).trade.toLowerCase(); } catch { /* keep the family trade */ } }
  const animal = home.life.animals[h % Math.max(1, home.life.animals.length)]?.name ?? 'hare';
  const plant = home.life.plants[(h >>> 3) % Math.max(1, home.life.plants.length)]?.name ?? 'dock';
  const interest = k.cunning >= 1 ? `games of chance and who owes whom` : k.brawn >= 1 ? `wrestling the other children and lifting what they shouldn't` : k.plasticity >= 1 ? `watching the ${animal} and trying to tame one` : k.dexterity >= 1 ? `carving little figures from offcuts` : `gathering ${plant} and knowing every place it grows`;
  return { aim, interest };
}

// Everyday meetings. A pair who lived in the same settlement have met on most days they shared;
// the count is derived from those shared years, and a few dated episodes are chosen from the pair
// hash — the same for both, so each remembers the other's side of it.
export interface Meeting { otherId: string; count: number; tone: 'close' | 'easy' | 'wary' | 'bitter'; episodes: { year: number; text: string }[] }
const EPISODE: Record<Meeting['tone'], string[]> = {
  close: ['{a} and {b} sat up through a sick night together', '{a} lent {b} a tool and refused it back', '{a} stood with {b} at a burial', '{a} and {b} rebuilt a fallen wall in one day', '{a} taught {b} a song their mother sang'],
  easy: ['{a} and {b} traded gossip at the well', '{a} swapped {b} a basket of {plant} for a mended strap', '{a} and {b} sheltered from a storm under the same eaves', '{a} helped {b} drive a stray beast home', '{a} and {b} argued about the weather and both were wrong'],
  wary: ['{a} caught {b} looking at their stores', '{a} and {b} disputed whose {animal} it was', '{a} heard {b} mock their work', '{a} refused {b} a loan'],
  bitter: ['{a} and {b} came to blows at a feast', '{a} accused {b} of moving a boundary stake', '{a} spat at {b}\'s door', '{a} would not sit at the same fire as {b}'],
};
function pairKey(a: string, b: string) { return a < b ? `${a}|${b}` : `${b}|${a}`; }

export function meetingBetween(s: AmnesiacState, a: CharacterCard, b: CharacterCard): Meeting | null {
  if (!a.communityId || a.communityId !== b.communityId || a.id === b.id) return null;
  const now = chronicleYear(s.world?.ticks ?? 0);
  const aAge = kinAge(a, s), bAge = kinAge(b, s);
  const shared = Math.max(0, Math.min(aAge, bAge) - 3);
  if (!shared) return null;
  const h = hash(pairKey(a.id, b.id));
  const kin = (a.kin?.parents ?? []).includes(b.id) || (b.kin?.parents ?? []).includes(a.id) || kinOf(a).spouseId === b.id;
  const bond = (a.bonds?.[b.id] ?? 0) + (b.bonds?.[a.id] ?? 0) + (kin ? 4 : 0) + ((h % 5) - 2);
  const tone: Meeting['tone'] = bond >= 3 ? 'close' : bond >= 0 ? 'easy' : bond >= -2 ? 'wary' : 'bitter';
  const count = Math.round(shared * (kin ? 300 : 40 + (h >>> 4) % 120));
  const home = homeOf(s, a);
  const n = Math.min(3, 1 + Math.floor(shared / 12));
  const episodes = Array.from({ length: n }, (_, i) => {
    const he = hash(`${pairKey(a.id, b.id)}#ep#${i}`);
    const year = now - ((he >>> 2) % shared);
    const [lo, hi] = a.id < b.id ? [a, b] : [b, a], [first, second] = he % 2 ? [lo, hi] : [hi, lo];
    const text = at(EPISODE[tone], he >>> 6).replaceAll('{a}', nameOf(first)).replaceAll('{b}', nameOf(second))
      .replaceAll('{plant}', home.life.plants[0]?.name ?? 'cress').replaceAll('{animal}', home.life.animals[0]?.name ?? 'goat');
    return { year, text };
  }).filter((e, i, xs) => xs.findIndex(x => x.text === e.text) === i).sort((x, y) => x.year - y.year || x.text.localeCompare(y.text));
  return { otherId: b.id, count, tone, episodes };
}

/** Every neighbour this person has dealt with, most-met first. */
export function neighbourhoodOf(s: AmnesiacState, c: CharacterCard): Meeting[] {
  return s.characters.map(o => meetingBetween(s, c, o)).filter((m): m is Meeting => !!m).sort((x, y) => y.count - x.count);
}

/** Visible consequences: incident marks and children's clothing, layered over the saved figure. */
export function wornFigure(s: AmnesiacState, c: CharacterCard): Record<FigureSlot, number> {
  const fig = { ...figureFor(c) };
  const find = (slot: FigureSlot, prefix: string) => FIGURE_OPTIONS[slot].findIndex(o => o.name.startsWith(prefix));
  for (const i of incidentsOf(s, c)) if (i.mark) { const idx = find(i.mark.slot, i.mark.option); if (idx >= 0) fig[i.mark.slot] = idx; }
  const stage = lifeStage(s, c);
  if (stage === 'child' || stage === 'youth') {
    for (const [slot, opt] of [['top', 'Tunic'], ['beard', 'None'], ['headwear', stage === 'child' ? 'Cap' : 'None'], ['bottom', stage === 'child' ? 'Shorts' : 'Trousers'], ['shoes', stage === 'child' ? 'Barefoot' : 'Shoes']] as [FigureSlot, string][]) {
      const idx = find(slot, opt); if (idx >= 0) fig[slot] = idx;
    }
  }
  if (stage === 'elder') { const idx = find('item', 'Staff'); if (idx >= 0 && !c.figure?.item) fig.item = idx; }
  return fig;
}

/** The settlement's social story: how many meetings, its closest friendships and longest feuds. */
export function settlementStory(s: AmnesiacState, communityId: string) {
  const people = s.characters.filter(c => c.communityId === communityId).slice(0, 60);
  const pairs: Meeting[] = [];
  const own = new Map<Meeting, CharacterCard>();
  people.forEach((a, i) => people.slice(i + 1).forEach(b => { const m = meetingBetween(s, a, b); if (m) { pairs.push(m); own.set(m, a); } }));
  const total = pairs.reduce((n, m) => n + m.count, 0);
  const label = (m: Meeting) => `${nameOf(own.get(m)!)} and ${nameOf(s.characters.find(x => x.id === m.otherId)!)}`;
  const friends = pairs.filter(m => m.tone === 'close').sort((a, b) => b.count - a.count).slice(0, 3).map(label);
  const feuds = pairs.filter(m => m.tone === 'bitter').sort((a, b) => b.count - a.count).slice(0, 3).map(label);
  const children = people.filter(c => lifeStage(s, c) === 'child' || lifeStage(s, c) === 'youth').length;
  return { total, friends, feuds, people: people.length, children };
}
