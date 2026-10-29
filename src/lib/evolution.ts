// Social evolution on active ticks: cultures drift, inventors combine local substances and known
// techniques into ever new technologies (an open, compounding set rather than a fixed list), each
// niche and invention raises its own building, buildings decay, are repurposed, ruined and cleared,
// and illicit trades act on their neighbours. Pure and deterministic; every field is optional.
import { hash, rng, uniqueId } from './library';
import { characterName, chronicleYear, landCapacity, readAt, rollDice, type AmnesiacState, type CharacterCard, type Citation, type Community, type JournalEntry, type SettlementBuilding } from './amnesiac';
import { surveyBorder, withinSurvey } from './atlas';
import { capacitiesOf, groundOf, nicheOf, nicheContext, rankNiches, ILLICIT_TRADES } from './niche';
import { resourcesAt } from './living-natural-history';
import { emergingCustoms, evolveCulture } from './culture';
import { lifeOf, type Material } from './livelihood';
import { recordWorldEvent, type WorldEvent } from './events';
import { pressureOf, outletOf, ACTS_AT, CRITICAL_AT } from './drive-pressure';

export const EVOLUTION_STEPS = 3;
export const MAX_TECHS = 16;
export const NEGLECT_TICKS = 9;
export interface Technology { id: string; name: string; building: string; detail: string; material: Material; gathers?: Material; substance: string; depth: number; parents?: string[]; inventorId: string; tick: number }

/** Substances a place may offer, read from its ground; inventions are named after what is really there. */
const SUBSTANCES: [RegExp, string, Material][] = [
  [/peat|turf/i, 'peat', 'timber'], [/salt|brine/i, 'salt', 'goods'], [/reed|rush|sedge/i, 'reed', 'timber'], [/slate/i, 'slate', 'stone'],
  [/chalk|lime/i, 'lime', 'stone'], [/clay|silt/i, 'clay', 'clay'], [/eel/i, 'eel', 'fish'], [/trout|pike|fish/i, 'fish', 'fish'],
  [/bee|honey/i, 'honey', 'herbs'], [/hazel|willow|osier|coppice/i, 'withy', 'timber'], [/oak|alder|birch|tree|wood/i, 'oak', 'timber'],
  [/goat|sheep|fleece|wool/i, 'wool', 'fleece'], [/deer|hare|boar|pelt/i, 'hide', 'pelt'], [/bog|iron|rust/i, 'bog iron', 'stone'],
  [/kelp|weed|seal/i, 'kelp', 'goods'], [/grain|barley|stubble|field/i, 'barley', 'grain'], [/herb|flower|heath|gorse/i, 'herb', 'herbs'],
  [/stone|flint|scree|gravel|cairn/i, 'flint', 'stone'], [/pony|ponies|horse/i, 'horse', 'pelt'], [/water|spring|brook|stream|river/i, 'water', 'goods'],
];
/** Processes; each turns a substance into a technique and the house that does it. */
const PROCESSES: [string, string, string, string][] = [
  ['smoking', 'smokehouse', 'with racks under a louvred roof', 'fish eel hide herb'], ['drying', 'drying loft', 'with slatted floors open to the wind', 'fish eel herb reed peat honey barley kelp'], ['boiling', 'boiling shed', 'with pans set over a long hearth', 'salt kelp water honey'],
  ['pressing', 'press house', 'with a screw press and draining trough', 'honey barley herb oak'], ['firing', 'kiln', 'with a vaulted firing chamber', 'clay lime flint slate bog iron'], ['weaving', 'weaving shed', 'with looms set under high windows', 'wool reed withy'],
  ['fermenting', 'cellar', 'with vats sunk into the cool floor', 'barley honey herb'], ['splitting', 'riving shed', 'with benches of wedges and mallets', 'slate oak withy flint'], ['grinding', 'grinding house', 'with millstones turned by hand or beast', 'barley lime flint salt water'],
  ['tanning', 'tan yard', 'with pits of bark liquor', 'hide oak'], ['dyeing', 'dye house', 'with coppers of coloured liquor', 'wool herb oak kelp'], ['casting', 'foundry', 'with sand moulds and a crucible hearth', 'bog iron clay'],
  ['salting', 'salting house', 'with tubs of brine along the wall', 'fish eel hide'], ['carving', 'carving shop', 'with a bench under the window', 'oak hide flint slate'], ['breeding', 'stud yard', 'with paddocks and a covering barn', 'horse wool hide'],
];
/** Ways two known techniques compound into a third, so the set keeps growing. */
const COMPOUNDS: [string, string][] = [['{a}-fired {b}', 'heated by {a}'], ['{a}-driven {b}', 'turned by {a}'], ['{b} sealed with {a}', 'sealed with {a}'], ['{b} by {a} measure', 'gauged by {a} measures'], ['{a}-lined {b}', 'lined with {a}']];

const tradeOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? '';
const pick = <T,>(xs: readonly T[], n: number) => xs[(n >>> 0) % xs.length]!;
const cite = (seed: number, note: string): Citation => { const r = readAt(rollDice(rng(seed))); return { text: r.text, cite: r.cite, note }; };

/** One invention attempt by the settlement's most inventive person. */
export function inventFor(s: AmnesiacState, g: Community, tick: number): Technology | undefined {
  const known = g.techs ?? [];
  if (known.length >= MAX_TECHS) return undefined;
  const people = g.residents.map(id => s.characters.find(c => c.id === id)).filter((c): c is CharacterCard => !!c);
  const inventive = (c: CharacterCard) => { const k = capacitiesOf(c); return k.cunning + k.plasticity + ((g.culture?.openness ?? 0) > 0 ? 1 : 0); };
  const inventor = [...people].sort((a, b) => inventive(b) - inventive(a) || a.id.localeCompare(b.id))[0];
  if (!inventor || inventive(inventor) < 2 || people.length < 3 + known.length) return undefined;
  const seed = hash(`${g.id}#invent#${tick}`);
  const ground = groundOf(s, g);
  const home = s.world?.infill.find(p => p.id === g.siteId);
  const resources = home ? resourcesAt(s, home) : [];
  const evolved: [RegExp, string, Material][] = resources.filter(r => ['fibre', 'timber', 'milk', 'narcotic', 'pigment'].includes(r.value)).map(r => [/./, `${r.name} ${r.value === 'fibre' ? 'wool' : r.value === 'timber' ? 'oak' : r.value === 'milk' ? 'honey' : 'herb'}`, r.value === 'fibre' ? 'fleece' : r.value === 'timber' ? 'timber' : 'herbs']);
  const local = [...SUBSTANCES.filter(([re]) => re.test(ground)), ...evolved];
  if (!local.length) return undefined;
  // Once two techniques exist the inventive combine them; otherwise they apply a process to a local substance.
  if (known.length >= 2 && seed % 2 === 0) {
    const a = pick(known, seed >>> 3), b = pick(known.filter(t => t.id !== a.id), seed >>> 7);
    const [form, how] = pick(COMPOUNDS, seed >>> 11);
    const name = form.replace('{a}', a.substance).replace('{b}', b.name);
    if (known.some(t => t.name === name)) return undefined;
    return { id: `${g.id}-tech-${known.length}`, name, building: `${b.building.split(' (')[0]} (${a.substance})`, detail: `${b.detail}, ${how.replace('{a}', a.substance)}`, material: b.material, gathers: a.material, substance: b.substance, depth: Math.max(a.depth, b.depth) + 1, parents: [a.id, b.id], inventorId: inventor.id, tick };
  }
  const [, substance, material] = pick(local, seed >>> 5);
  const fitting = PROCESSES.filter(p => p[3].split(' ').some(w => substance.includes(w)));
  if (!fitting.length) return undefined;
  const [process, house, detail] = pick(fitting, seed >>> 9);
  const name = `${substance} ${process}`;
  if (known.some(t => t.name === name)) return undefined;
  return { id: `${g.id}-tech-${known.length}`, name, building: `${substance} ${house}`, detail, material, substance, depth: 1, inventorId: inventor.id, tick };
}

function placeNear(s: AmnesiacState, g: Community, buildings: SettlementBuilding[], key: string) {
  const site = s.world?.infill.find(p => p.id === g.siteId); const border = surveyBorder(s.places);
  if (!site) return undefined;
  return Array.from({ length: 40 }, (_, i) => { const a = ((hash(key) >>> 0) % 360 + i * 137.5) * Math.PI / 180, r = 2 + Math.floor(i / 8) * 0.8; return { x: site.x + Math.cos(a) * r, y: site.y + Math.sin(a) * r }; })
    .find(p => withinSurvey(p, border) && buildings.every(b => Math.hypot(b.x - p.x, b.y - p.y) >= 1.2));
}

export function growEvolution(input: AmnesiacState): AmnesiacState {
  const world = input.world;
  if (!world || world.ticks % EVOLUTION_STEPS !== 1) return input;
  const tick = world.ticks, year = chronicleYear(tick);
  const chars = new Map(input.characters.map(c => [c.id, c]));
  let buildings = [...(world.buildings ?? [])];
  const journal: JournalEntry[] = [];
  const events: WorldEvent[] = [];
  const note = (heading: string, text: string, citation: Citation) => journal.push({ chapter: input.chapter, phase: input.phase, heading, text, citation, tick });
  const capacity = landCapacity(input);
  const communities = world.communities.map(g0 => {
    let g: Community = { ...g0, culture: evolveCulture(input, g0) };
    // One adult reconsiders crowded work on the active cadence, never during a reading.
    // New work requires both a genuinely open niche and a better capacity fit.
    if (tick % 12 === 1) {
      const scene = { ...input, characters: [...chars.values()] };
      const ctx = nicheContext(scene, g);
      const candidates = g.residents.map(id => chars.get(id)).filter((c): c is CharacterCard => !!c && (!c.kin?.bornYear || year - c.kin.bornYear >= 18));
      const mover = candidates[(hash(`${g.id}:${tick}:niche`) >>> 0) % Math.max(1, candidates.length)];
      if (mover) {
        const cap = capacitiesOf(mover), ranked = rankNiches(cap, ctx, hash(`${mover.id}:${tick}`));
        const current = ranked.find(r => r.niche.trade.toLowerCase() === tradeOf(mover).toLowerCase());
        const next = ranked.find(r => (ctx.counts[r.niche.trade.toLowerCase()] ?? 0) === 0 && r.niche.trade !== tradeOf(mover));
        const citation = mover.entries.find(e => e.field === 'Occupation')?.citation ?? mover.memory?.citation;
        if (next && citation && cap.plasticity >= 0 && (!current || next.score > current.score + 1.5)) {
          const source = ctx.resources?.find(r => r.value === next.niche.resource);
          const why = source ? `${source.name} supplies ${source.value}` : `the community now meets the conditions for ${next.niche.building}`;
          const text = `${characterName(mover, 0)} left ${tradeOf(mover)}'s work for ${next.niche.trade.toLowerCase()}: ${why}`;
          chars.set(mover.id, { ...mover, entries: [...mover.entries, { section: 'Basics', field: 'Occupation', value: next.niche.trade, points: null, citation: { ...citation, note: text }, chapter: input.chapter }] });
          events.push({ id: `career-${mover.id}-${tick}`, year, tick, kind: 'craft', text, motifs: ['memory'], citation: { ...citation, note: text }, settlementId: g.id, witnesses: [mover.id] });
          note(`New work at ${g.name}`, text, citation);
        }
      }
    }
    // Customs follow strong values, not the ground alone.
    for (const text of emergingCustoms(g.culture!, g.customs.map(c => c.text)).slice(0, 1)) {
      const citation = g.customs[0]?.citation ?? cite(hash(`${g.id}#custom#${tick}`), text);
      g = { ...g, customs: [...g.customs, { text, citation: { ...citation, note: text } }] };
      events.push({ id: `custom-${g.id}-${tick}`, year, tick, kind: 'custom', text: `${g.name} took up a new custom: ${text}`, motifs: ['memory'], citation: { ...citation, note: text }, settlementId: g.id, witnesses: g.residents.slice(0, 3) });
    }
    // Invention.
    const tech = (hash(`${g.id}#try#${tick}`) >>> 0) % 3 === 0 ? inventFor({ ...input, characters: [...chars.values()] }, g, tick) : undefined;
    if (tech) {
      const who = characterName(chars.get(tech.inventorId)!, 0);
      const citation = cite(hash(`${tech.id}#cite`), `${who} devised ${tech.name}.`);
      g = { ...g, techs: [...(g.techs ?? []), tech] };
      events.push({ id: `invention-${tech.id}`, year, tick, kind: 'invention', text: `${who} of ${g.name} devised ${tech.name}`, motifs: ['memory'], citation, settlementId: g.id, witnesses: [tech.inventorId] });
      note(`Invention at ${g.name}`, `${who} devised ${tech.name}${tech.parents ? ', joining two older techniques' : ''}.`, citation);
    }
    const mine = buildings.filter(b => b.communityId === g.id);
    // Lifecycle: an absent maker's workshop is neglected, then repurposed for a waiting need, or left to ruin and cleared.
    const present = new Set(g.residents);
    const live = (b: SettlementBuilding) => b.state !== 'ruined';
    const wanted = [
      ...g.residents.map(id => chars.get(id)).filter((c): c is CharacterCard => !!c).map(c => ({ c, n: nicheOf(tradeOf(c)) })).filter(x => x.n && !mine.some(b => live(b) && b.use === x.n!.building)).map(x => ({ use: x.n!.building, detail: x.n!.detail, builder: x.c })),
      ...(g.techs ?? []).filter(t => !mine.some(b => live(b) && b.use === t.building)).map(t => ({ use: t.building, detail: t.detail, builder: chars.get(t.inventorId) })),
    ].filter(w => w.builder && present.has(w.builder.id));
    buildings = buildings.flatMap(b => {
      if (b.communityId !== g.id || b.completedTick === undefined || b.kind === 'hall' || b.kind === 'shelter') return [b];
      const absent = !present.has(b.builderId);
      if (!b.state && absent) return [{ ...b, state: 'neglected' as const, since: tick }];
      if (b.state === 'neglected' && tick - (b.since ?? tick) >= NEGLECT_TICKS) {
        const need = wanted.shift();
        if (need) {
          const who = characterName(need.builder!, 0);
          const text = `${who} took over the empty ${b.use ?? b.kind} and made it a ${need.use}, ${need.detail}.`;
          events.push({ id: `repurpose-${b.id}-${tick}`, year, tick, kind: 'repurpose', text, motifs: ['memory'], citation: { ...b.citation, note: text }, settlementId: g.id, witnesses: [need.builder!.id] });
          note(`Repurposed: ${b.name}`, text, { ...b.citation, note: text });
          const { state: _s, since: _t, ...rest } = b;
          return [{ ...rest, use: need.use, formerUse: b.use ?? b.kind, builderId: need.builder!.id, description: text }];
        }
        return [{ ...b, state: 'ruined' as const, since: tick, description: `${b.description} It has fallen to ruin.` }];
      }
      if (b.state === 'ruined' && tick - (b.since ?? tick) >= NEGLECT_TICKS * 2) { note(`Cleared: ${b.name}`, `The ruin of ${b.name} was pulled down and its stone carried off.`, b.citation); return []; }
      return [b];
    });
    // New work raises its own building: niches (inns, jails, race tracks, dens) and inventions alike.
    const busy = buildings.some(b => b.communityId === g.id && b.completedTick === undefined);
    const need = wanted[0];
    if (!busy && need && buildings.length < capacity && mine.length >= 2) {
      const pos = placeNear(input, g, buildings, `${g.id}:${need.use}`);
      if (pos) {
        const who = characterName(need.builder!, 0);
        const description = `${who} builds ${/^[aeiou]/i.test(need.use) ? 'an' : 'a'} ${need.use}, ${need.detail}.`;
        const citation = cite(hash(`${g.id}#niche-building#${need.use}`), description);
        buildings.push({ id: uniqueId(buildings.map(b => b.id), `${g.id}-building-${mine.length}-${tick}`), communityId: g.id, builderId: need.builder!.id, name: need.use.replace(/\b\w/g, m => m.toUpperCase()), kind: 'workshop', use: need.use, description, citation, ...pos, progress: 0, startedTick: tick, chapter: input.chapter });
        note(`Construction: ${need.use}`, description, citation);
      }
    }
    return g;
  });
  // Illicit trades act on neighbours; a constable may catch them.
  const put = (c: CharacterCard) => chars.set(c.id, c);
  const log = (c: CharacterCard, text: string, withId?: string): CharacterCard => { const l = lifeOf(c); return { ...c, life: { ...l, log: [...l.log, { tick, kind: 'social' as const, text, ...(withId ? { withId } : {}) }].slice(-8) } }; };
  for (const g of communities) {
    const people = g.residents.map(id => chars.get(id)).filter((c): c is CharacterCard => !!c);
    const rogues = people.filter(c => ILLICIT_TRADES.includes(tradeOf(c).toLowerCase())).slice(0, 3);
    const constable = people.find(c => tradeOf(c) === 'Constable');
    for (const r0 of rogues) {
      const seed = hash(`${r0.id}#crime#${tick}`) >>> 0;
      const marks = people.filter(p => p.id !== r0.id);
      const mark = marks.length ? chars.get(marks[seed % marks.length]!.id)! : undefined;
      if (!mark) continue;
      let r = chars.get(r0.id)!, m = mark, rl = lifeOf(r), ml = lifeOf(m);
      const trade = tradeOf(r).toLowerCase(), rn = characterName(r, 0), mn = characterName(m, 0);
      let text: string;
      if ((trade === 'hazard keeper' || trade === 'casino keeper') && (ml.coins ?? 0) > 0) { const take = Math.min(2, ml.coins ?? 0); ml = { ...ml, coins: (ml.coins ?? 0) - take, morale: Math.max(0, ml.morale - 1) }; rl = { ...rl, coins: (rl.coins ?? 0) + take }; text = `${mn} lost ${take} coins at ${rn}'s gaming table`; }
      else if (trade === 'moonshiner' || trade === 'dreamweed grower' || trade === 'narcotics seller') { if ((ml.coins ?? 0) < 1) continue; const good = trade === 'moonshiner' ? 'spirit' : 'dreamweed'; ml = { ...ml, morale: Math.min(6, ml.morale + 1), food: Math.max(0, ml.food - 1), coins: (ml.coins ?? 0) - 1 }; rl = { ...rl, coins: (rl.coins ?? 0) + 1 }; text = `${rn} sold ${mn} ${good} in secret`; }
      else if (trade === 'poacher') { rl = { ...rl, stores: { ...rl.stores, meat: (rl.stores.meat ?? 0) + 2 } }; text = `${rn} poached game from ground ${mn} claims`; }
      else if (trade === 'fence') { rl = { ...rl, coins: (rl.coins ?? 0) + 1 }; text = `${rn} moved stolen goods through ${g.name} under ${mn}'s nose`; }
      else continue;
      r = { ...r, life: rl }; m = { ...m, life: ml, bonds: { ...(m.bonds ?? {}), [r.id]: Math.max(-5, (m.bonds?.[r.id] ?? 0) - 1) } };
      const jail = buildings.find(b => b.communityId === g.id && b.use === 'jail' && b.completedTick !== undefined && b.state !== 'ruined');
      const caught = constable && jail && constable.id !== r.id && seed % 3 === 0;
      if (caught) { r = { ...r, life: { ...lifeOf(r), morale: Math.max(0, lifeOf(r).morale - 2), coins: Math.max(0, (lifeOf(r).coins ?? 0) - 2) } }; text += `; ${characterName(constable, 0)} the constable caught them and locked them in the jail`; }
      put(log(r, text, m.id)); put(log(m, text, r.id));
      events.push({ id: `crime-${r.id}-${tick}`, year, tick, kind: 'crime', text, motifs: ['power'], citation: cite(seed, text), settlementId: g.id, witnesses: [r.id, m.id, ...(caught ? [constable.id] : [])] });
    }
  }
  // Motive-driven transgression, expression and compulsion: any resident whose unmet drive has
  // built past ACTS_AT acts on it through whichever outlet their own capacities dispose them to --
  // not just the handful of trade-flagged rogues above, who keep acting as the service economy
  // (gambling dens, moonshine, fencing) they already were. Rate-limited per community (a 1-in-4
  // chance per eligible tick, capped at 3) so this reads as occasional eruption, not constant noise.
  // Critical-tier force stays short of killing anyone: `endLife` in rebirth.ts is explicitly never
  // inferred from a combat wound, by existing design, and actual death belongs to a separate,
  // bigger decision (what a solvable "unsolved murder" needs from investigation and rebirth) that
  // hasn't been made yet.
  const pressureScene: AmnesiacState = { ...input, characters: [...chars.values()], world: { ...world, buildings } };
  for (const g of communities) {
    const people = g.residents.map(id => chars.get(id)).filter((c): c is CharacterCard => !!c);
    const scene = pressureScene;
    // Roll the cheap 1-in-4 dice before reading anyone's mind: same outcome, a quarter of the work.
    const pressured = people
      .filter(c => (hash(`${c.id}#pressure#${tick}`) >>> 0) % 4 === 0)
      .map(c => ({ c, pressure: pressureOf(scene, c), outlet: outletOf(scene, c) }))
      .filter(x => x.pressure >= ACTS_AT)
      .slice(0, 3);
    for (const { c: p0, pressure, outlet } of pressured) {
      const seed = hash(`${p0.id}#outlet#${tick}`) >>> 0;
      const critical = pressure >= CRITICAL_AT;
      let p = chars.get(p0.id)!, pl = lifeOf(p);
      const pn = characterName(p, 0);
      const others = people.filter(x => x.id !== p.id);
      const rivalId = Object.entries(p.bonds ?? {}).filter(([id, v]) => v < 0 && others.some(o => o.id === id)).sort((a, b) => a[1] - b[1])[0]?.[0];
      const targetId = rivalId ?? others[seed % Math.max(1, others.length)]?.id;
      const target = targetId ? chars.get(targetId) : undefined;
      let text: string | undefined; const witnesses = [p.id];
      if (outlet === 'deceit' && target) {
        let t = chars.get(target.id)!, tl = lifeOf(t);
        const take = Math.min(critical ? 3 : 1, tl.coins ?? 0);
        tl = { ...tl, coins: (tl.coins ?? 0) - take, morale: Math.max(0, tl.morale - (critical ? 2 : 1)) };
        pl = { ...pl, coins: (pl.coins ?? 0) + take };
        text = critical
          ? `${pn} forged a claim against ${characterName(t, 0)} and bled coin from the common stores before anyone caught the hand behind it`
          : `${pn} shaved a little off the weights when ${characterName(t, 0)} wasn't looking`;
        t = { ...t, life: tl, bonds: { ...(t.bonds ?? {}), [p.id]: Math.max(-5, (t.bonds?.[p.id] ?? 0) - 1) } };
        put(log(t, text, p.id));
        witnesses.push(t.id);
      } else if (outlet === 'force' && target) {
        let t = chars.get(target.id)!, tl = lifeOf(t);
        tl = { ...tl, morale: Math.max(0, tl.morale - (critical ? 3 : 1)) };
        text = critical
          ? `${pn} set upon ${characterName(t, 0)} in the dark and left them beaten half-senseless; no one has named the hand that did it`
          : `${pn} shoved ${characterName(t, 0)} hard in a dispute at the well, a fist half-raised before others pulled them apart`;
        t = { ...t, life: tl, bonds: { ...(t.bonds ?? {}), [p.id]: Math.max(-5, (t.bonds?.[p.id] ?? 0) - 2) } };
        put(log(t, text, p.id));
        witnesses.push(t.id);
      } else if (outlet === 'expression') {
        pl = { ...pl, morale: Math.min(6, pl.morale + 1) };
        text = critical
          ? `${pn} spent a season carving a totem no one asked for, strange enough that people now cross themselves passing it`
          : `${pn} sang a bitter, half-mocking verse at the hearth that others are already repeating`;
      } else if (outlet === 'compulsion') {
        const loss = Math.min(critical ? 3 : 1, pl.coins ?? 0);
        pl = { ...pl, coins: (pl.coins ?? 0) - loss, morale: Math.max(0, pl.morale - (critical ? 2 : 1)) };
        text = critical
          ? `${pn} is deep in debt to the dreamweed grower now, and it shows in their shaking hands`
          : `${pn} lost another evening to the hazard tables`;
      }
      if (!text) continue;
      p = { ...p, life: pl };
      put(log(p, text));
      events.push({ id: `pressure-${outlet}-${p.id}-${tick}`, year, tick, kind: outlet === 'expression' ? 'craft' : 'crime', text, motifs: [outlet === 'expression' ? 'memory' : 'power'], citation: cite(seed, text), settlementId: g.id, witnesses });
    }
  }
  let next: AmnesiacState = { ...input, characters: input.characters.map(c => chars.get(c.id) ?? c), world: { ...world, communities, buildings }, journal: [...input.journal, ...journal] };
  for (const e of events) next = recordWorldEvent(next, e);
  return next;
}
