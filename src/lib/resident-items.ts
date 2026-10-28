// Actual single-owner cards, evolved by career years and active-time economic transactions.
import type { AmnesiacState, CharacterCard, Citation } from './amnesiac';
import { hash } from './library';
import { itemDraft, ownedItems, transferItem, type ItemCard } from './inventory';
import { lifeOf, WARES, FOODS, LIVELIHOOD_STEPS, RESIDENTS_PER_STEP, type Material } from './livelihood';
import { recordWorldEvent } from './events';
import { nicheOf } from './niche';
import { resourcesAt } from './living-natural-history';

const tradeOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? 'neighbour';
const nameOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? c.id;
export const careerYears = (age: number) => Math.max(0, age - 14);
export function tradeKit(trade: string): string {
  const niche = nicheOf(trade);
  if (niche) return niche.kit;
  if (/net|fish|harbour/.test(trade)) return 'hemp fishing net and bone netting needle';
  if (/wood|charcoal/.test(trade)) return 'iron axe and wood carving tools';
  if (/copy|chronic|reeve|bailiff|toll/.test(trade)) return 'reed pen and wooden tally board';
  if (/weav|herd/.test(trade)) return 'wooden spindle and wool shears';
  if (/heal|forag/.test(trade)) return 'herb gathering basket and mortar';
  if (/smith|mason|well|clay|potter/.test(trade)) return 'iron hammer and working chisel';
  if (/tanner/.test(trade)) return 'hide scraper and stitching awl';
  return 'wooden measure and working basket';
}
function makeCard(c: CharacterCard, id: string, text: string, citation: Citation, year: number, source: string, kind?: ItemCard['kind']): ItemCard {
  const draft = itemDraft(text, hash(id) % 16, kind);
  const object = text.replace(/^Worked \w+ into /i, '').replace(/^(a|an) /i, '').replace(/^(hemp|iron|wooden|reed|bone|wood|hide|herb) /i, '');
  const root = draft.title.split(' ')[0] ?? 'Old';
  const name = `${root} ${object.replace(/^./, x => x.toUpperCase())}`;
  return { id, name, kind: draft.kind, description: `${name}. ${source} in year ${year}.`, use: draft.use,
    citation: { ...citation, note: `${source} in year ${year}.` }, owner: { kind: 'character', id: c.id }, equipped: false, chapter: 1 };
}
/** Replay acquisitions by life year once; keep surviving wares rather than every worn-out object. */
export function seedResidentItems(s: AmnesiacState): AmnesiacState {
  let items = [...(s.items ?? [])];
  const now = Math.floor((s.world?.ticks ?? 0) / 12) + 1;
  const characters = s.characters.map(c => {
    if (!c.communityId || c.life?.inventorySeeded) return c;
    const cite = c.entries.find(e => e.field === 'Occupation')?.citation ?? c.memory?.citation ?? c.entries[0]?.citation;
    if (!cite) return c;
    const age = 16 + hash(`${c.id}#age`) % 63, years = careerYears(age), born = now - age, trade = tradeOf(c);
    const generated: ItemCard[] = [makeCard(c, `estate-${c.id}-kit`, tradeKit(trade), cite, born + 14, `Learned the ${trade}'s work with this kit`, 'tool'),
      makeCard(c, `estate-${c.id}-keepsake`, 'childhood keepsake token', cite, born + 8, 'Kept a childhood token', 'relic')];
    for (let y = 0; y < years; y++) {
      if (y % 4 !== hash(c.id) % 4) continue;
      const workingMaterial: Material = /weav|herd/.test(trade) ? 'fleece' : /potter|clay/.test(trade) ? 'clay' : /tanner/.test(trade) ? 'pelt' : /mason|well/.test(trade) ? 'stone' : 'timber';
      const material = y % 8 < 4 ? workingMaterial : (['timber', 'clay', 'fleece', 'pelt', 'stone'] as Material[])[hash(`${c.id}:${y}`) % 5] ?? 'timber';
      const wares = WARES[material];
      const text = wares[hash(`${c.id}:${y}:ware`) % wares.length] ?? 'working basket';
      generated.push(makeCard(c, `estate-${c.id}-${y}`, text, cite, born + 14 + y, y % 8 < 4 ? `Made through ${trade}'s work` : 'Obtained in a household exchange', 'tool'));
    }
    // A surviving collection: older working lives leave more repaired, exchanged possessions.
    const survivors = [...generated.slice(0, 2), ...generated.slice(2).slice(-10)];
    for (const item of survivors) if (!items.some(i => i.id === item.id)) items.push(item);
    const life = lifeOf(c);
    return { ...c, life: { ...life, inventorySeeded: true, coins: life.coins ?? Math.floor(years / 3), itemTick: s.world?.ticks ?? 0 } };
  });
  if (!items.length && !s.items) return { ...s, characters };
  return { ...s, characters, items };
}
const log = (c: CharacterCard, tick: number, text: string, withId?: string): CharacterCard => ({ ...c, life: { ...lifeOf(c), log: [...lifeOf(c).log, { tick, kind: 'barter' as const, text, ...(withId ? { withId } : {}) }].slice(-8) } });

/** Same rotating slice as livelihoods. No clock catchup, speaking or hidden-tab item creation. */
export function growResidentItems(input: AmnesiacState): AmnesiacState {
  let s = seedResidentItems(input);
  const world = s.world;
  if (!world || world.ticks % LIVELIHOOD_STEPS !== 0) return s;
  const tick = world.ticks, year = Math.floor(tick / 12) + 1;
  const residents = s.characters.filter(c => c.communityId && world.communities.some(g => g.residents.includes(c.id)));
  const start = tick / LIVELIHOOD_STEPS * RESIDENTS_PER_STEP;
  for (let i = 0; i < Math.min(RESIDENTS_PER_STEP, residents.length); i++) {
    const ref = residents[(start + i) % residents.length];
    let c = s.characters.find(x => x.id === ref?.id);
    if (!c || c.life?.itemTick === tick) continue;
    const cite = c.entries[0]?.citation;
    if (!cite) continue;
    let l = lifeOf(c);
    const owner = { kind: 'character' as const, id: c.id };
    const seed = hash(`${c.id}:${tick}:economy`);
    const crafted = l.log.find(e => e.tick === tick && e.kind === 'craft');
    if (crafted && ownedItems(s, owner).length < 16) {
      const item = makeCard(c, `craft-${c.id}-${tick}`, crafted.text, cite, year, crafted.text, 'tool');
      const home = world.infill.find(p => p.id === world.communities.find(g => g.id === c?.communityId)?.siteId);
      const resourceKind = nicheOf(tradeOf(c))?.resource;
      const resource = home ? resourcesAt(s, home).find(r => r.value === resourceKind || (r.value === 'fibre' && /fleece/.test(crafted.text)) || (r.value === 'timber' && /timber/.test(crafted.text))) : undefined;
      if (resource) item.description += ` Material from ${resource.name}, valued for ${resource.value}.`;
      s = { ...s, items: [...(s.items ?? []), item] };
      l = { ...l, stores: { ...l.stores, goods: Math.max(0, (l.stores.goods ?? 0) - 1) } };
      s = recordWorldEvent(s, { id: item.id, year, tick, kind: 'craft', text: `${nameOf(c)} made ${item.name} through ${tradeOf(c)}'s work`, motifs: ['memory'], citation: item.citation, settlementId: c.communityId, witnesses: [c.id] });
    }
    // A glut can be preserved as a portable supply; remove exactly the goods represented by the card.
    const supply = FOODS.find(f => (l.stores[f] ?? 0) >= 4);
    if (supply && seed % 3 === 0 && ownedItems(s, owner).length < 16) {
      const item = makeCard(c, `supply-${c.id}-${tick}`, WARES[supply][0] ?? supply, cite, year, `Preserved ${supply} from household stores`, 'provision');
      l = { ...l, stores: { ...l.stores, [supply]: (l.stores[supply] ?? 0) - 2 } };
      s = { ...s, items: [...(s.items ?? []), item] };
      s = recordWorldEvent(s, { id: item.id, year, tick, kind: 'craft', text: `${nameOf(c)} preserved ${supply} as ${item.name}`, motifs: ['power'], citation: item.citation, settlementId: c.communityId, witnesses: [c.id] });
    }
    const own = ownedItems(s, owner);
    const item = own.find(x => !x.equipped && !x.id.endsWith('-kit') && !x.id.endsWith('-keepsake'));
    const crossBorder = seed % 7 === 0 && s.world?.communities.find(g => g.id === c?.communityId)?.creed?.kind !== 'refusers';
    let other = s.characters.find(x => x.id !== c?.id && x.communityId && x.diedAt === undefined && (crossBorder ? x.communityId !== c?.communityId && s.world?.communities.find(g => g.id === x.communityId)?.creed?.kind !== 'refusers' : x.communityId === c?.communityId) && lifeOf(x).inventorySeeded && ownedItems(s, { kind: 'character', id: x.id }).length < 16);
    if (item && other && seed % 3 === 0) {
      let ol = lifeOf(other);
      const payment = (ol.coins ?? 0) > 0 && seed % 2 === 0;
      const swap = ownedItems(s, { kind: 'character', id: other.id }).find(x => !x.equipped && !x.id.endsWith('-kit') && !x.id.endsWith('-keepsake') && x.kind !== item.kind);
      const gift = (c.bonds?.[other.id] ?? 0) > 0 && (item.kind !== 'provision' || ol.food <= 2);
      if (payment || swap || gift) {
        s = transferItem(s, item.id, { kind: 'character', id: other.id });
        if (!payment && swap) s = transferItem(s, swap.id, owner);
        if (payment) { l = { ...l, coins: (l.coins ?? 0) + 1 }; ol = { ...ol, coins: (ol.coins ?? 0) - 1 }; }
        const text = `${nameOf(c)} ${payment ? 'sold' : swap ? 'exchanged' : 'shared'} ${item.name} with ${nameOf(other)}${payment ? ' for one coin' : swap ? ` for ${swap.name}` : ''}`;
        c = log({ ...c, life: l }, tick, text, other.id); other = log({ ...other, life: ol }, tick, text, c.id);
        l = lifeOf(c);
        s = recordWorldEvent(s, { id: `exchange-${c.id}-${tick}`, year, tick, kind: 'trade', text, motifs: ['power'], citation: item.citation, settlementId: c.communityId, witnesses: [c.id, other.id] });
        s = { ...s, characters: s.characters.map(x => x.id === other?.id ? other ?? x : x) };
      }
    }
    s = { ...s, characters: s.characters.map(x => x.id === c?.id ? { ...c, life: { ...l, itemTick: tick } } : x) };
  }
  // Keep old descriptive possession lists in sync with the authoritative ownership collection.
  return { ...s, characters: s.characters.map(c => c.communityId ? { ...c, life: { ...lifeOf(c), possessions: ownedItems(s, { kind: 'character', id: c.id }).map(i => i.name) } } : c) };
}