// Upbringing and daily life: childhood incidents, lasting quirks and marks, children's ambitions,
// and the thousands of small meetings between neighbours. Everything is derived on demand from the
// saved world (home ground, real buildings, real neighbours, capacities, kin), so nothing extra is
// saved, old books load unchanged, and both people in a meeting remember the same thing. Pure, offline.
import { hash } from './library';
import { chronicleYear, characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { kinAge, kinOf } from './kinship';
import { capacitiesOf, chooseNiche, nicheContext } from './niche';
import { evolvedLife } from './living-natural-history';
import { twinOf } from './becoming';
import { FIGURE_OPTIONS, figureFor, type FigureSlot } from './portrait';
import { ledgerOf } from './events';
import { teacherOf, traditionsHeard } from './oral-traditions';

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

// Incident grammar: the setting comes from real buildings or the home ground, the creature or plant
// from the field guide of that ground, and the kind of trouble from the child's own capacities.
type Kind = 'dare' | 'blunder' | 'mischief' | 'hunger' | 'wonder' | 'strength';
const INCIDENT: Record<Kind, { text: string; quirk: string; mark?: { slot: FigureSlot; option: string } }[]> = {
  dare: [
    { text: 'was dared by {peer} behind the {place} to swallow a live {animal}, did it, and was sick for three days', quirk: 'cannot abide the sight or sound of a {animal}, and goes pale when one is named' },
    { text: 'ate a handful of {plant} on a bet with {peer} and saw the {place} swim for a whole afternoon', quirk: 'sniffs every dish before eating, and will not touch anything green they did not pick themselves' },
    { text: 'climbed the {place} roof on {peer}\'s dare and came down faster than they went up', quirk: 'will not stand on anything higher than a stool', mark: { slot: 'nose', option: 'Crooked' } },
    { text: 'spent a night alone under the {tree} because {peer} swore a ghost lived there', quirk: 'still talks to the {tree} trees, quietly, when passing' },
  ],
  blunder: [
    { text: 'fell into the water by the {place} chasing a {animal} and was hauled out by {peer}', quirk: 'tests any water with a finger before going near it, and owes {peer} a debt they never name' },
    { text: 'knocked a hot pot over in the {place} and wore the scald for life', quirk: 'keeps the scalded sleeve rolled down, and flinches at any pot in the {place}', mark: { slot: 'top', option: 'Cloak' } },
    { text: 'caught a thorn of the {plant} in one eye while gathering with {peer}', quirk: 'squints at strangers, and will not walk through {plant} without shielding that eye', mark: { slot: 'eyes', option: 'Eyepatch' } },
    { text: 'lost a front tooth to a swinging gate at the {place}, with {peer} laughing the whole time', quirk: 'smiles with a closed mouth and has never quite forgiven {peer}', mark: { slot: 'mouth', option: 'Tight' } },
  ],
  mischief: [
    { text: 'ran a pebble-pitching game behind the {place} and took every child\'s buttons, {peer}\'s included', quirk: 'cannot pass a game of chance without counting the odds aloud' },
    { text: 'let {peer} take the blame for a broken crock at the {place}', quirk: 'over-pays small debts, as if paying back something else' },
    { text: 'stole {plant} from the {place} garden and sold it back to the owner', quirk: 'haggles over everything, even gifts' },
  ],
  hunger: [
    { text: 'ate {plant} in a hungry spring because nothing else was left, and lay ill until {peer}\'s mother came', quirk: 'hoards {plant} and crusts in every pocket, and counts them before sleep' },
    { text: 'trapped a {animal} with {peer} in a lean winter and shared it four ways', quirk: 'always splits food evenly to the crumb, and notices who does not' },
  ],
  wonder: [
    { text: 'followed a {animal} all day past the {tree} trees and came home after dark with {peer} searching', quirk: 'keeps a list of every {animal} they have seen, scratched on a board' },
    { text: 'watched the building of the {place} every day and learned the count of its timbers', quirk: 'counts the timbers of any roof, and still knows the {place} by its number', mark: { slot: 'item', option: 'Book' } },
    { text: 'pressed {plant} flowers into a stone with {peer} and swore to keep them forever', quirk: 'carries a dried sprig of {plant} in every coat', mark: { slot: 'item', option: 'Flower' } },
  ],
  strength: [
    { text: 'fought {peer} over a {animal} pelt beside the {place} and won, badly', quirk: 'settles quarrels with their hands before their words', mark: { slot: 'nose', option: 'Broad' } },
    { text: 'carried a full sack from the {place} to prove to {peer} they could', quirk: 'cannot refuse a task someone says is too heavy for them' },
  ],
};

function kindsFor(c: CharacterCard, hungry: boolean): Kind[] {
  const k = capacitiesOf(c), kinds: Kind[] = [];
  if (k.plasticity >= 1 && k.scruple <= 0) kinds.push('dare');
  if (k.dexterity <= 0) kinds.push('blunder');
  if (k.cunning >= 1 && k.scruple <= 0) kinds.push('mischief');
  if (hungry) kinds.push('hunger');
  if (k.plasticity >= 0 || k.cunning >= 1) kinds.push('wonder');
  if (k.brawn >= 1) kinds.push('strength');
  return kinds.length ? kinds : ['wonder', 'blunder'];
}

// What a heard tradition leaves in a child: the form survives in the body even when the reason is gone.
const TRADITION_QUIRK: Record<string, string> = {
  'threshold-sanctuary': 'will not go past the {place} at dusk',
  'gift-debt-release': 'leaves a crust on the {place} sill, and frets if someone eats it',
  'loss-mourning-continuance': 'hums the low verse of the {place} when anyone falls sick',
  'home-exile': 'counts the heads in any room before sitting down',
  'authority-conscience': 'repeats "what is ruled is ruled" whenever a judgment goes against them',
  'known-unknown': 'goes quiet and asks nothing when the sky turns strange',
  'labor-achievement-decay': 'grows uneasy after a good harvest, and puts something by',
};
// What a real crisis lived through in childhood leaves behind.
const EVENT_QUIRK: Partial<Record<string, string>> = {
  flood: 'tests any water with a finger before going near it',
  wreck: 'watches the water for hours and will not say what for',
  blight: 'hoards crusts in every pocket, and counts them before sleep',
  death: 'cannot bear to leave a sickbed until the sick one sleeps',
  raid: 'sleeps with a hand on the door bar',
  omen: 'reads every odd sky as a message',
  harvest: 'measures every store twice',
  dispute: 'keeps out of any quarrel that is not their own',
  ruling: 'remembers every judgment word for word',
};

/** Childhood incidents (one to three, between ages 4 and 13), each leaving a lasting quirk. Heard
 *  traditions and lived ledger crises come first; capacity incidents use only real peers and life. */
export function incidentsOf(s: AmnesiacState, c: CharacterCard): Incident[] {
  if (!c.communityId) return [];
  const age = kinAge(c, s), now = chronicleYear(s.world?.ticks ?? 0), born = now - age;
  if (age < 4) return [];
  const home = homeOf(s, c), peers = peersOf(s, c);
  const parents = (c.kin?.parents ?? []).map(id => s.characters.find(x => x.id === id)).filter((x): x is CharacterCard => !!x);
  const hungry = parents.some(p => (p.life?.food ?? 3) < 3) || (s.world?.communities.find(g => g.id === c.communityId)?.resentment ?? 0) >= 4;
  const kinds = kindsFor(c, hungry), h = hash(`${c.id}#upbringing`);
  const count = Math.min(1 + h % 3, Math.max(1, Math.floor((Math.min(age, 13) - 3) / 3)));
  const realPlaces = home.buildings.map(b => b.name.toLowerCase().replace(/^the /, ''));
  const out: Incident[] = [];
  const childAge = (year: number) => Math.max(4, Math.min(age, 13, year - born));
  // 1. A tradition heard in childhood, taught by a real witness when one is recorded.
  const heard = traditionsHeard(s, c, born);
  if (heard.length) {
    const t = at(heard, h >>> 4), teacher = teacherOf(s, t, c), a = childAge(t.year + 4 + (h >>> 8) % 6);
    const by = teacher ? `was taught by ${nameOf(teacher)}` : 'heard the grown-ups say';
    out.push({ age: a, year: born + a, text: `${by} the words "${t.words}" — ${t.reason}`,
      quirk: TRADITION_QUIRK[t.clusterId]!.replaceAll('{place}', t.placeName) + (t.reasonState === 'bare' ? ', and cannot say why' : ''),
      ...(teacher ? { withId: teacher.id } : {}), source: { kind: 'tradition', id: t.id } });
  }
  // 2. A real crisis of the home community lived through between four and thirteen.
  const lived = ledgerOf(s).filter(e => e.settlementId === c.communityId && EVENT_QUIRK[e.kind] && e.year >= born + 4 && e.year <= born + 13);
  if (lived.length && out.length < count) {
    const e = at(lived, h >>> 12), a = e.year - born;
    out.push({ age: a, year: e.year, text: `was ${a} the year ${e.text.replace(/\.$/, '')}`, quirk: EVENT_QUIRK[e.kind]!, source: { kind: 'event', id: e.id } });
  }
  for (let i = 0; out.length < count && i < count + 3; i++) {
    const hi = hash(`${c.id}#incident#${i}`);
    const kind = at(kinds, hi + i);
    // Only templates whose every slot can be filled from the real world: no invented cousins or frogs.
    const fits = INCIDENT[kind].filter(t => {
      const x = t.text + t.quirk;
      return (!x.includes('{peer}') || peers.length) && (!x.includes('{place}') || realPlaces.length)
        && (!x.includes('{animal}') || home.life.animals.length) && (!x.includes('{plant}') || home.life.plants.length)
        && (!x.includes('{tree}') || home.life.trees.length);
    });
    if (!fits.length) continue;
    const t = at(fits, hi >>> 3);
    const peer = peers.length ? at(peers, hi >>> 5) : undefined;
    const peerName = peer ? nameOf(peer) : '';
    const fill = (x: string) => x
      .replaceAll('{peer}', peerName)
      .replaceAll('{place}', realPlaces.length ? at(realPlaces, hi >>> 7) : '')
      .replaceAll('{animal}', home.life.animals.length ? at(home.life.animals.map(a => a.name), hi >>> 9) : '')
      .replaceAll('{plant}', home.life.plants.length ? at(home.life.plants.map(p => p.name), hi >>> 11) : '')
      .replaceAll('{tree}', home.life.trees.length ? at(home.life.trees.map(p => p.name), hi >>> 13) : '');
    const a = Math.min(age, 4 + ((hi >>> 15) % 10));
    if (out.some(o => o.text === fill(t.text))) continue;
    const usesPeer = (t.text + t.quirk).includes('{peer}');
    // The same mark settles differently in different temperaments: the quirk is inflected by who carries it.
    const k = capacitiesOf(c);
    const tone = k.scruple >= 1 ? ', and is quietly ashamed of it' : k.cunning >= 1 && usesPeer ? `, and has turned it into a joke at ${peerName}'s expense` : k.brawn >= 1 ? ', and will square up to anyone who remarks on it' : k.dexterity >= 1 ? ', and hides it with busy hands' : '';
    out.push({ age: a, year: born + a, text: fill(t.text), quirk: fill(t.quirk) + ((hi >>> 19) % 3 ? tone : ''), ...(peer && usesPeer ? { withId: peer.id } : {}), ...(t.mark ? { mark: t.mark } : {}) });
  }
  const places = realPlaces.length ? realPlaces : [home.g?.name ?? 'home'];
  // Twins share the moment but not the lesson: one role for the first-born, the opposite for the other.
  const twin = twinOf(s, c);
  if (twin) {
    const pair = [c.id, twin.id].sort(), first = c.id === pair[0], hp = hash(`${pair.join('|')}#twin-incident`);
    const t = at(TWIN_INCIDENT, hp), a = Math.min(age, 5 + (hp >>> 4) % 6);
    const fill = (x: string) => x.replaceAll('{twin}', nameOf(twin)).replaceAll('{place}', at(places, hp >>> 7)).replaceAll('{animal}', at(home.life.animals.map(x => x.name), hp >>> 9) ?? 'adder');
    out.push({ age: a, year: born + a, text: fill(first ? t.first : t.second), quirk: fill(first ? t.firstQuirk : t.secondQuirk), withId: twin.id });
  }
  return out.sort((x, y) => x.age - y.age);
}

const TWIN_INCIDENT = [
  { first: 'took the dare to cross the {place} beam while {twin} ran for help', firstQuirk: 'takes the first step into anything, and never waits to be told twice', second: 'ran for help while {twin} crossed the {place} beam, and was scolded for telling', secondQuirk: 'watches before acting, and keeps what they see to themselves' },
  { first: 'was given the better coat the winter there was only one, while {twin} went cold', firstQuirk: 'expects to be chosen, and is wounded when not', second: 'went cold the winter {twin} was given the only good coat', secondQuirk: 'counts what others are given, and keeps the tally for years' },
  { first: 'killed a {animal} by the {place} while {twin} wept for it', firstQuirk: 'has no patience with soft hearts', second: 'buried the {animal} {twin} had killed by the {place}', secondQuirk: 'tends small hurt creatures, and cannot watch a slaughter' },
  { first: 'was blamed for the fire at the {place} that {twin} had started', firstQuirk: 'distrusts anyone who is quick to accuse', second: 'let {twin} take the blame for the fire at the {place}', secondQuirk: 'is generous to a fault, as if paying off an old account' },
  { first: 'learned the family work at the parent\'s elbow while {twin} was sent out to the fields', firstQuirk: 'thinks of the household as theirs to keep', second: 'was sent to the fields while {twin} learned the family work indoors', secondQuirk: 'belongs more to the open ground than to any roof' },
];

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
