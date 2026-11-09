// Kinship, courtship and births. Residents are traced to founding families; desirability follows
// wealth and spirit, so rivals compete for partners, the rejected nurse grudges, and children
// inherit a share of their parents' stores — rich lines compound and poor lines thin out.
// Pure, deterministic and active-tick only; every field is optional so old saves load unchanged.
import { hash } from './library';
import { chronicleYear, type AmnesiacState, type CharacterCard } from './amnesiac';
import { worldSeedOf } from './community-text';
import { lifeOf, type Material } from './livelihood';
import { personName } from './naming';
import { uniquePersonName, rawName } from './unique-names';
import { ownedItems } from './inventory';
import { recordWorldEvent } from './events';
import { capacitiesOf, chooseNiche, inheritCapacities, keepsFamilyTrade, nicheContext } from './niche';
import { genomeCapacityShift } from './human-genetics';
import { figureFor, FIGURE_OPTIONS, inheritFigure, type FigureSlot } from './portrait';
import { personalMemory } from './memory';
import { divergentCapacities, parentMean } from './becoming';
import { generationText, readingForCitation, retainReading } from './recursive-reading';
import { composedTradeCitation } from './composed-trades';

export interface Kin { lineage: string; generation: number; sex: 'f' | 'm'; parents?: string[]; spouseId?: string; children?: string[]; bornYear?: number; spurned?: number; /** Which parent each inherited bodily feature came from. */ features?: Partial<Record<string, 'mother' | 'father' | 'own'>> }
export const KIN_STEPS = 4;
export const MAX_CHILDREN = 4;
/** Births stop above this many people per land so the world stays playable. */
export const POPULATION_CAP = 160;

const nameOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'A neighbour';
const surnameOf = (c: CharacterCard) => nameOf(c).replace(/"[^"]*"\s*/g, '').trim().split(/\s+/).at(-1) ?? 'Nobody';
const tradeOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'Forager';

export function kinOf(c: CharacterCard): Kin {
  return c.kin ?? { lineage: surnameOf(c), generation: 0, sex: hash(`${c.id}#sex`) % 2 ? 'f' : 'm' };
}
/** Tick a non-born resident arrived: saved stamp, else the `resident-T` id convention; undefined when unknown. */
export function arrivalTickOf(c: CharacterCard): number | undefined {
  if (c.arrivalTick !== undefined) return c.arrivalTick;
  const m = /^resident-(\d+)$/.exec(c.id);
  return m ? Number(m[1]) : undefined;
}
/** Real age for the born; arrivals age from an identity-fixed arrival age; unknown arrivals stay fixed. */
export function kinAge(c: CharacterCard, s?: AmnesiacState): number {
  if (c.kin?.bornYear !== undefined && s) return Math.max(0, chronicleYear(s.world?.ticks ?? 0) - c.kin.bornYear);
  const base = 16 + (hash(`${c.id}#age`) % 63);
  const arrival = arrivalTickOf(c);
  if (!s || arrival === undefined) return base;
  return base + Math.max(0, chronicleYear(s.world?.ticks ?? 0) - chronicleYear(arrival));
}
const stores = (c: CharacterCard) => Object.values(lifeOf(c).stores).reduce<number>((n, v) => n + (v ?? 0), 0);
export function wealthOf(s: AmnesiacState, c: CharacterCard): number {
  return stores(c) + (lifeOf(c).coins ?? 0) + ownedItems(s, { kind: 'character', id: c.id }).length * 2;
}
/** What makes someone sought after: wealth, spirit, and a full larder. */
export const desirability = (s: AmnesiacState, c: CharacterCard) => wealthOf(s, c) + lifeOf(c).morale * 2 + lifeOf(c).food;

const related = (a: Kin, b: Kin, aId: string, bId: string) =>
  (a.lineage === b.lineage && Math.abs(a.generation - b.generation) <= 1) || (a.parents ?? []).some(p => (b.parents ?? []).includes(p)) || (a.parents ?? []).includes(bId) || (b.parents ?? []).includes(aId);

export function growKinship(input: AmnesiacState): AmnesiacState {
  if (!input.world || input.world.ticks % KIN_STEPS !== 0) return input;
  const world = { ...input.world, communities: [...input.world.communities] };
  let s = input;
  const tick = world.ticks, year = chronicleYear(tick);
  const chars = new Map(s.characters.map(c => [c.id, c]));
  const put = (c: CharacterCard) => chars.set(c.id, c);
  // Count each person's belongings once per cycle; ranking suitors otherwise rescans every item.
  const owned = new Map<string, number>();
  for (const i of s.items ?? []) if (i.owner.kind === 'character') owned.set(i.owner.id, (owned.get(i.owner.id) ?? 0) + 1);
  const worth = (_: AmnesiacState, c: CharacterCard) => stores(c) + (lifeOf(c).coins ?? 0) + (owned.get(c.id) ?? 0) * 2 + lifeOf(c).morale * 2 + lifeOf(c).food;
  const residentIds = new Set(world.communities.flatMap(g => g.residents));
  const residents = () => [...chars.values()].filter(c => c.communityId && residentIds.has(c.id));
  // 1. Trace everyone to a family: the first two of a community found lines; later arrivals are
  // kin of an established local household, and keep their own given and family names.
  for (const g of world.communities) {
    g.residents.forEach((id, i) => {
      const c = chars.get(id);
      if (!c || c.kin) return;
      const elders = g.residents.slice(0, i).map(r => chars.get(r)).filter((x): x is CharacterCard => !!x?.kin?.spouseId);
      const parent = i >= 2 ? elders[hash(`${id}#line`) % Math.max(1, elders.length)] : undefined;
      // Founders stay derived (nothing saved); later arrivals are attached to a married local household.
      // About a third of the household's later members are still children when the book opens.
      const young = hash(`${id}#young`) % 3 === 0 ? { bornYear: chronicleYear(world.ticks) - (3 + hash(`${id}#youngage`) % 14) } : {};
      // Generation is one deeper than the deeper of both recorded parents, so lineage stays well-founded.
      const spouse = chars.get(parent?.kin?.spouseId ?? '');
      if (parent) put({ ...c, kin: { ...kinOf(c), lineage: kinOf(parent).lineage, generation: Math.max(kinOf(parent).generation, spouse ? kinOf(spouse).generation : 0) + 1, parents: [parent.id, parent.kin!.spouseId!], ...young } });
    });
  }
  const events: Parameters<typeof recordWorldEvent>[1][] = [];
  // 2. Courtship on a rotating slice. Each seeker courts the most desirable free partner;
  // that partner weighs every suitor and takes the best — losers remember who won.
  const free = residents().filter(c => !kinOf(c).spouseId && kinAge(c, s) >= 18 && kinAge(c, s) <= 55);
  const start = (tick / KIN_STEPS) * 2;
  for (let n = 0; n < Math.min(2, free.length); n++) {
    const seeker = chars.get(free[(start + n) % free.length]!.id)!;
    const sk = kinOf(seeker);
    if (sk.spouseId) continue;
    const pool = residents().filter(o => o.id !== seeker.id && !kinOf(o).spouseId && kinOf(o).sex !== sk.sex && kinAge(o, s) >= 18 && kinAge(o, s) <= 55
      && !related(sk, kinOf(o), seeker.id, o.id) && (seeker.bonds?.[o.id] ?? 0) > -2);
    const near = pool.filter(o => o.communityId === seeker.communityId);
    const target = [...(near.length ? near : pool)].sort((a, b) => worth(s, b) - worth(s, a) || a.id.localeCompare(b.id))[0];
    if (!target) continue;
    const rivals = free.filter(r => r.id !== seeker.id && r.id !== target.id && kinOf(r).sex === sk.sex && !kinOf(chars.get(r.id)!).spouseId && r.communityId === target.communityId);
    const suitors = [seeker, ...rivals.slice(0, 2).map(r => chars.get(r.id)!)];
    const chosen = [...suitors].sort((a, b) => worth(s, b) + (target.bonds?.[b.id] ?? 0) * 3 - worth(s, a) - (target.bonds?.[a.id] ?? 0) * 3 || a.id.localeCompare(b.id))[0]!;
    if (worth(s, chosen) < worth(s, target) / 3) {
      // Too poor to be considered: the spurned seeker sours.
      const l = lifeOf(seeker);
      put({ ...seeker, kin: { ...sk, spurned: (sk.spurned ?? 0) + 1 }, bonds: { ...seeker.bonds, [target.id]: (seeker.bonds?.[target.id] ?? 0) - 1 },
        life: { ...l, morale: Math.max(0, l.morale - 1), log: [...l.log, { tick, kind: 'social' as const, withId: target.id, text: `Courted ${nameOf(target)} and was turned away for having too little` }].slice(-8) } });
      continue;
    }
    for (const loser of suitors.filter(x => x.id !== chosen.id)) {
      const lk = kinOf(loser), l = lifeOf(loser);
      put({ ...loser, kin: { ...lk, spurned: (lk.spurned ?? 0) + 1 }, bonds: { ...loser.bonds, [chosen.id]: (loser.bonds?.[chosen.id] ?? 0) - 2 },
        recollections: [...(loser.recollections ?? []), { text: `${nameOf(target)} chose ${nameOf(chosen)} over me`, withId: chosen.id, tick, cite: target.memory?.citation.cite ?? '', stance: 'denied' as const }].slice(-8),
        life: { ...l, morale: Math.max(0, l.morale - 1) } });
    }
    const a = chars.get(chosen.id)!, b = chars.get(target.id)!;
    put({ ...a, kin: { ...kinOf(a), spouseId: b.id }, bonds: { ...a.bonds, [b.id]: (a.bonds?.[b.id] ?? 0) + 2 } });
    put({ ...b, kin: { ...kinOf(b), spouseId: a.id }, bonds: { ...b.bonds, [a.id]: (b.bonds?.[a.id] ?? 0) + 2 } });
    const losers = suitors.filter(x => x.id !== chosen.id);
    const citation = b.memory?.citation ?? b.entries[0]!.citation!;
    events.push({ id: `marriage-${a.id}-${b.id}`, year, tick, kind: 'marriage', motifs: ['memory'], citation, settlementId: b.communityId, witnesses: [a.id, b.id, ...losers.map(x => x.id)],
      text: `${nameOf(a)} and ${nameOf(b)} joined households${losers.length ? `, though ${losers.map(nameOf).join(' and ')} had also sought ${nameOf(b)}` : ''}` });
  }
  // 3. Births to fed couples. The child takes the father's family name and a third of both larders.
  const total = residents().length;
  const capacity = POPULATION_CAP * (1 + input.places.filter(p => p.founder).length);
  const mothers = residents().filter(c => { const k = kinOf(c); return k.sex === 'f' && k.spouseId && kinAge(c, s) <= 44 && (k.children?.length ?? 0) < MAX_CHILDREN; });
  for (const mother of mothers.slice(0, total < capacity ? 4 : 0)) {
    const mk = kinOf(mother), father = chars.get(mk.spouseId!);
    if (!father || lifeOf(mother).food + lifeOf(father).food < 5 || hash(`${mother.id}:${tick}:birth`) % 2) continue;
    const g = world.communities.find(x => x.id === mother.communityId);
    if (!g) continue;
    const fk = kinOf(father), id = `born-${tick}-${mother.id}`;
    const fem = hash(`${id}#sex`) % 2 === 1;
    const dialectIndex = Math.max(0, world.infill.findIndex(p => p.id === g.siteId));
    const text = mother.memory?.citation.text ?? mother.entries[0]!.citation!.text;
    const recursive = readingForCitation({ ...s, world }, g, mother.memory?.citation.cite ?? mother.entries[0]?.citation.cite ?? '');
    const localText = generationText(recursive, text);
    const given = personName(`${localText} ${id}`, tick % 7, fem, dialectIndex).name.split(/\s+/)[0] ?? 'Child';
    const name = uniquePersonName(`${given} ${fk.lineage}`, id, localText, [...chars.values()].map(rawName), dialectIndex);
    const share = (p: CharacterCard) => Object.fromEntries(Object.entries(lifeOf(p).stores).map(([m, v]) => [m, Math.floor((v ?? 0) / 3)])) as Partial<Record<Material, number>>;
    const keep = (p: CharacterCard, given: Partial<Record<Material, number>>) => ({ ...lifeOf(p), stores: Object.fromEntries(Object.entries(lifeOf(p).stores).map(([m, v]) => [m, (v ?? 0) - (given[m as Material] ?? 0)])) });
    const fromM = share(mother), fromF = share(father);
    const inherited: Partial<Record<Material, number>> = { ...fromM };
    for (const [m, v] of Object.entries(fromF)) inherited[m as Material] = (inherited[m as Material] ?? 0) + (v ?? 0);
    const familyTrade = tradeOf(hash(id) % 3 ? father : mother);
    // Causal heritability: body from the two parents (with a little that is the child's own),
    // capacities from their mean bent by the house the child grows up in.
    const poorHouse = lifeOf(mother).food + lifeOf(father).food < 8 && (lifeOf(mother).coins ?? 0) + (lifeOf(father).coins ?? 0) < 6;
    const capacities = inheritCapacities(id, mother, father, { hungry: lifeOf(mother).food + lifeOf(father).food < 6, poor: poorHouse });
    const { figure, features, genome } = inheritFigure(id, mother, father, worldSeedOf(s));
    for (const [k, d] of Object.entries(genomeCapacityShift(genome))) capacities[k as keyof typeof capacities] = Math.max(-2, Math.min(2, capacities[k as keyof typeof capacities] + (d ?? 0))) || 0;
    const probe: CharacterCard = { id, entries: [], capacities, ...(mother.memory ? { memory: mother.memory } : {}) };
    const ctx = nicheContext({ ...s, characters: [...chars.values()], world }, g);
    const trade = keepsFamilyTrade(capacitiesOf(probe), familyTrade, ctx) ? familyTrade : chooseNiche(capacitiesOf(probe), ctx, hash(`${id}#niche`), '', genome).trade;
    const citation = { ...(mother.memory?.citation ?? mother.entries[0]!.citation!), note: `${name}, child of ${nameOf(mother)} and ${nameOf(father)}.` };
    const own = personalMemory(text, id, 4 + hash(`${id}#memage`) % 6);
    const child: CharacterCard = {
      id, communityId: g.id, ...(recursive ? { reading: recursive } : {}), questions: [], heard: [...(mother.heard ?? []), ...(mother.memory ? [mother.memory.text] : [])].slice(-3), capacities, figure, genome,
      ...(mother.memory ? { memory: { ...mother.memory, text: own.replace(/^./, x => x.toUpperCase()), citation: { ...mother.memory.citation, note: own } } } : {}),
      kin: { lineage: fk.lineage, generation: Math.max(fk.generation, mk.generation) + 1, sex: fem ? 'f' : 'm', parents: [mother.id, father.id], bornYear: year, features },
      bonds: { [mother.id]: 2, [father.id]: 2 },
      life: { drive: lifeOf(hash(id) % 2 ? mother : father).drive, food: 3, morale: 3, stores: inherited, log: [], coins: Math.floor(((lifeOf(mother).coins ?? 0) + (lifeOf(father).coins ?? 0)) / 4) },
      entries: [
        { section: 'Basics', field: 'Name', value: name, points: null, citation, chapter: input.chapter },
        { section: 'Basics', field: 'Occupation', value: trade, points: null, citation: composedTradeCitation(trade, trade === familyTrade ? `${name} learns the family trade.` : `${name} turns from the crowded ${familyTrade.toLowerCase()}'s work to become a ${trade.toLowerCase()}.`) ?? { ...citation, note: trade === familyTrade ? `${name} learns the family trade.` : `${name} turns from the crowded ${familyTrade.toLowerCase()}'s work to become a ${trade.toLowerCase()}.` }, chapter: input.chapter },
      ],
    };
    // Twins: one cradle, two lives. The second is bent away from the first, crowded out of the trade
    // the first took, and each parent's favour falls on a different child, seeding household triads.
    const tid = `${id}-twin`, twinned = (hash(`${id}#twin`) >>> 0) % 6 === 0;
    const born = [id];
    let twinName = '';
    let mBonds = mother.bonds ?? {}, fBonds = father.bonds ?? {};
    if (twinned) {
      const tfem = hash(`${tid}#sex`) % 2 === 1;
      const tgiven0 = personName(`${localText} ${tid}`, (tick + 3) % 7, tfem, dialectIndex).name.split(/\s+/)[0] ?? 'Twin';
      const tgiven = tgiven0 === given ? `${tgiven0}${tfem ? 'a' : 'o'}` : tgiven0;
      const tname = uniquePersonName(`${tgiven} ${fk.lineage}`, tid, localText, [...[...chars.values()].map(rawName), name], dialectIndex);
      twinName = tname;
      const tcap = divergentCapacities(capacities, parentMean(mother, father), tid);
      const tf = inheritFigure(tid, mother, father, worldSeedOf(s));
      for (const [k, d] of Object.entries(genomeCapacityShift(tf.genome))) tcap[k as keyof typeof tcap] = Math.max(-2, Math.min(2, tcap[k as keyof typeof tcap] + (d ?? 0))) || 0;
      const key = trade.toLowerCase();
      const ttrade = chooseNiche(tcap, { ...ctx, counts: { ...ctx.counts, [key]: (ctx.counts[key] ?? 0) + 2 } }, hash(`${tid}#niche`), '', tf.genome).trade;
      const motherFavoursTwin = hash(`${id}#favour`) % 2 === 0;
      const half = (st: Partial<Record<Material, number>>, up: boolean) => Object.fromEntries(Object.entries(st).map(([m, v]) => [m, up ? Math.ceil((v ?? 0) / 2) : Math.floor((v ?? 0) / 2)])) as Partial<Record<Material, number>>;
      const tcite = { ...citation, note: `${tname}, twin of ${name}.` };
      const tlife = { ...child.life!, drive: lifeOf(motherFavoursTwin ? mother : father).drive, stores: half(inherited, false), coins: Math.floor((child.life!.coins ?? 0) / 2) };
      child.life = { ...child.life!, drive: lifeOf(motherFavoursTwin ? father : mother).drive, stores: half(inherited, true), coins: Math.ceil((child.life!.coins ?? 0) / 2) };
      child.bonds = { [mother.id]: motherFavoursTwin ? 1 : 3, [father.id]: motherFavoursTwin ? 3 : 1, [tid]: 0.5 };
      put({
        id: tid, communityId: g.id, ...(recursive ? { reading: recursive } : {}), questions: [], heard: [...(father.heard ?? []), ...(father.memory ? [father.memory.text] : [])].slice(-3), capacities: tcap, figure: tf.figure, genome: tf.genome,
        ...(mother.memory ? { memory: { ...mother.memory, text: personalMemory(text, tid, 4 + hash(`${tid}#memage`) % 6).replace(/^./, x => x.toUpperCase()), citation: { ...mother.memory.citation, note: tname } } } : {}),
        kin: { lineage: fk.lineage, generation: Math.max(fk.generation, mk.generation) + 1, sex: tfem ? 'f' : 'm', parents: [mother.id, father.id], bornYear: year, features: tf.features },
        bonds: { [mother.id]: motherFavoursTwin ? 3 : 1, [father.id]: motherFavoursTwin ? 1 : 3, [id]: 0.5 },
        life: tlife,
        entries: [
          { section: 'Basics', field: 'Name', value: tname, points: null, citation: tcite, chapter: input.chapter },
          { section: 'Basics', field: 'Occupation', value: ttrade, points: null, citation: composedTradeCitation(ttrade, ttrade === trade ? `${tname} shares ${name}'s trade.` : `${tname} leaves the ${trade.toLowerCase()}'s bench to ${name} and becomes a ${ttrade.toLowerCase()}.`) ?? { ...tcite, note: ttrade === trade ? `${tname} shares ${name}'s trade.` : `${tname} leaves the ${trade.toLowerCase()}'s bench to ${name} and becomes a ${ttrade.toLowerCase()}.` }, chapter: input.chapter },
        ],
      });
      mBonds = { ...mBonds, [id]: motherFavoursTwin ? 1 : 3, [tid]: motherFavoursTwin ? 3 : 1 };
      fBonds = { ...fBonds, [id]: motherFavoursTwin ? 3 : 1, [tid]: motherFavoursTwin ? 1 : 3 };
      born.push(tid);
    }
    put({ ...mother, bonds: mBonds, kin: { ...mk, children: [...(mk.children ?? []), ...born] }, life: keep(mother, fromM) });
    put({ ...father, bonds: fBonds, kin: { ...fk, children: [...(fk.children ?? []), ...born] }, life: keep(father, fromF) });
    put(child);
    for (const childId of born) residentIds.add(childId);
    world.communities = world.communities.map(x => x.id === g.id ? { ...retainReading(x, recursive), residents: [...x.residents, ...born] } : x);
    events.push({ id: `birth-${id}`, year, tick, kind: 'birth', motifs: ['memory'], citation, settlementId: g.id, witnesses: [mother.id, father.id, ...born], text: `${name}${twinned ? ` and ${twinName}, twins,` : ''} ${twinned ? 'were' : 'was'} born to ${nameOf(mother)} and ${nameOf(father)} of the ${fk.lineage} line` });
  }
  const order = [...s.characters.map(c => c.id), ...[...chars.keys()].filter(id => !s.characters.some(c => c.id === id))];
  s = { ...s, characters: order.map(id => chars.get(id)!), world: { ...world, communities: world.communities } };
  for (const e of events) s = recordWorldEvent(s, e);
  return s;
}

/** Plain words for "who are your people?" grounded in the kin record. */
export function familyLine(s: AmnesiacState, c: CharacterCard): string {
  const k = kinOf(c), find = (id?: string) => s.characters.find(x => x.id === id);
  const parents = (k.parents ?? []).map(find).filter((x): x is CharacterCard => !!x).map(nameOf);
  const spouse = find(k.spouseId), kids = (k.children ?? []).map(find).filter((x): x is CharacterCard => !!x).map(nameOf);
  const parts = [parents.length ? `I'm ${parents.join(' and ')}'s child, of the ${k.lineage} line` : k.generation === 0 ? `My people founded the ${k.lineage} line here` : `I come of the ${k.lineage} line`];
  if (spouse) parts.push(`I'm joined to ${nameOf(spouse)}`);
  else if ((k.spurned ?? 0) > 0) parts.push(`nobody would have me — I was turned away ${k.spurned === 1 ? 'once' : `${k.spurned} times`}`);
  if (kids.length) parts.push(`we've ${kids.length === 1 ? `a child, ${kids[0]}` : `children: ${kids.join(', ')}`}`);
  return `${parts.join('; ')}.`;
}

/** Recognition shares the real parent graph; a matching surname alone is not proof of kin. */
export function familyRecognition(s: AmnesiacState, resident: CharacterCard, person: CharacterCard): string | undefined {
  if (resident.id === person.id) return undefined;
  const rp = resident.kin?.parents ?? [], pp = person.kin?.parents ?? [];
  const shared = pp.find(id => rp.includes(id));
  const relation = pp.includes(resident.id) ? `You are my child, ${nameOf(person)}`
    : rp.includes(person.id) ? `You are my parent, ${nameOf(person)}`
    : resident.kin?.spouseId === person.id ? `We joined households, ${nameOf(person)}`
    : shared ? `We are children of ${nameOf(s.characters.find(c => c.id === shared) ?? resident)}` : undefined;
  if (!relation) return undefined;
  const features = person.kin?.features;
  const slot = (['face', 'eyes', 'nose', 'hair', 'body'] as FigureSlot[]).find(k => {
    const from = features?.[k];
    const parentId = from === 'mother' ? pp[0] : from === 'father' ? pp[1] : undefined;
    return parentId !== undefined && (parentId === resident.id || rp.includes(parentId));
  });
  const likeness = slot ? ` I recognise that ${FIGURE_OPTIONS[slot][figureFor(person)[slot]]?.name.split(' · ')[0]?.toLowerCase()} ${slot} in our family.` : '';
  return `${relation}.${likeness}`;
}
