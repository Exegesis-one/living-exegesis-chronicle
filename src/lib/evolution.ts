// Social evolution on active ticks: cultures drift, inventors combine local substances and known
// techniques into ever new technologies (an open, compounding set rather than a fixed list), each
// niche and invention raises its own building, buildings decay, are repurposed, ruined and quarried (never deleted), new work reusing their spolia,
// and illicit trades act on their neighbours. Pure and deterministic; every field is optional.
import { hash, rng, uniqueId } from './library';
import { characterName, chronicleYear, landCapacity, readAt, rollDice, type AmnesiacState, type CharacterCard, type Citation, type Community, type JournalEntry, type SettlementBuilding } from './amnesiac';
import { surveyBorder, withinSurvey } from './atlas';
import { capacitiesOf, nicheOf, nicheContext, rankNiches, ILLICIT_TRADES } from './niche';
import { proposeApparatus } from './civilization-metabolism';
import { adoptedReplicators } from './replicators';
import { emergingCustoms, evolveCulture } from './culture';
import { lifeOf } from './livelihood';
import { recordWorldEvent, type WorldEvent } from './events';
import { pressureOf, outletOf, ACTS_AT, CRITICAL_AT } from './drive-pressure';
import { isReclaimed, reclaimedUse, withEpoch } from './strata';
import { composedTradeCitation } from './composed-trades';
import { stepVitality, lethalForce, CRITICAL_FORCE_HIT, vitalityOf } from './mortality';
import { founderGenome } from './human-genetics';
import { worldSeedOf } from './community-text';

export const EVOLUTION_STEPS = 3;
export const MAX_TECHS = 16;
export const NEGLECT_TICKS = 9;
export type { Technology } from './apparatus-types';

const tradeOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? '';
const cite = (seed: number, note: string): Citation => { const r = readAt(rollDice(rng(seed))); return { text: r.text, cite: r.cite, note }; };

/** Compatibility entry: proposals now follow functional pressure and held cultural parents. */
export const inventFor = proposeApparatus;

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
        const cap = capacitiesOf(mover), moverGenome = mover.genome ?? founderGenome(mover.id, worldSeedOf(input)), ranked = rankNiches(cap, ctx, hash(`${mover.id}:${tick}`), '', moverGenome);
        const current = ranked.find(r => r.niche.trade.toLowerCase() === tradeOf(mover).toLowerCase());
        const next = ranked.find(r => (ctx.counts[r.niche.trade.toLowerCase()] ?? 0) === 0 && r.niche.trade !== tradeOf(mover));
        const citation = mover.entries.find(e => e.field === 'Occupation')?.citation ?? mover.memory?.citation;
        if (next && citation && cap.plasticity >= 0 && (!current || next.score > current.score + 1.5)) {
          const source = ctx.resources?.find(r => r.value === next.niche.resource);
          const why = source ? `${source.name} supplies ${source.value}` : `the community now meets the conditions for ${next.niche.building}`;
          const text = `${characterName(mover, 0)} left ${tradeOf(mover)}'s work for ${next.niche.trade.toLowerCase()}: ${why}`;
          const occCitation = composedTradeCitation(next.niche.trade, text) ?? { ...citation, note: text };
          chars.set(mover.id, { ...mover, entries: [...mover.entries, { section: 'Basics', field: 'Occupation', value: next.niche.trade, points: null, citation: occCitation, chapter: input.chapter }] });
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
    // Invention runs on the slower civilization epoch, after cultural transmission.
    const mine = buildings.filter(b => b.communityId === g.id);
    // Lifecycle: an absent maker's workshop is neglected, then repurposed for a waiting need, or left to ruin and cleared.
    const present = new Set(g.residents);
    const live = (b: SettlementBuilding) => (b.state !== 'ruined' && b.state !== 'salvaged');
    const borrowed = g.residents.flatMap(id => { const c = chars.get(id); return c ? adoptedReplicators(input, c).filter(n => n.domain === 'apparatus').map(n => ({ use: n.payload.building, detail: n.payload.detail, builder: c })) : []; }).filter(w => !mine.some(b => live(b) && b.use === w.use));
    const wanted = [
      ...g.residents.map(id => chars.get(id)).filter((c): c is CharacterCard => !!c).map(c => ({ c, n: nicheOf(tradeOf(c)) })).filter(x => x.n && !mine.some(b => live(b) && b.use === x.n!.building)).map(x => ({ use: x.n!.building, detail: x.n!.detail, builder: x.c })),
      ...borrowed,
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
          return [{ ...rest, use: need.use, formerUse: b.use ?? b.kind, builderId: need.builder!.id, description: text, epochs: withEpoch(b, { use: need.use, name: b.name, builderId: need.builder!.id, year, tick, mode: 'repurposed' }) }];
        }
        return [{ ...b, state: 'ruined' as const, since: tick, description: `${b.description} It has fallen to ruin.` }];
      }
      if (b.state === 'ruined' && tick - (b.since ?? tick) >= NEGLECT_TICKS * 2) {
        // A shell people still gather in gets a second, social life on the same site instead of being quarried.
        if (isReclaimed(b, g.residents.length)) {
          const r = reclaimedUse(b);
          const who = g.residents.map(id => chars.get(id)).find((c): c is CharacterCard => !!c);
          if (who) {
            const text = `Neighbours took over the ruin of ${b.name} as a ${r.use}: ${r.detail}.`;
            events.push({ id: `reclaim-${b.id}-${tick}`, year, tick, kind: 'repurpose', text, motifs: ['memory'], citation: { ...b.citation, note: text }, settlementId: g.id, witnesses: g.residents.slice(0, 3) });
            note(`Reclaimed: ${b.name}`, text, { ...b.citation, note: text });
            const { state: _s, since: _t, ...rest } = b;
            return [{ ...rest, use: r.use, formerUse: b.use ?? b.kind, builderId: who.id, description: `${b.description} ${text}`, epochs: withEpoch(b, { use: r.use, name: b.name, builderId: who.id, year, tick, mode: 'reclaimed' }) }];
          }
        }
        // Matter remains: a ruin is quarried for usable material, never deleted from the world.
        const material = spoliaMaterial(b);
        const text = `The ruin of ${b.name} was quarried for its ${material}.`;
        events.push({ id: `salvage-${b.id}-${tick}`, year, tick, kind: 'salvage', text, motifs: ['memory'], citation: { ...b.citation, note: text }, settlementId: g.id, witnesses: g.residents.slice(0, 2) });
        note(`Salvaged: ${b.name}`, text, { ...b.citation, note: text });
        return [{ ...b, state: 'salvaged' as const, since: tick, description: `${b.description} It was later quarried for its ${material}.` }];
      }
      return [b];
    });
    // New work raises its own building: niches (inns, jails, race tracks, dens) and inventions alike.
    const busy = buildings.some(b => b.communityId === g.id && b.completedTick === undefined);
    const need = wanted[0];
    if (!busy && need && buildings.filter(b => b.state !== 'salvaged').length < capacity && mine.length >= 2) {
      const pos = placeNear(input, g, buildings, `${g.id}:${need.use}`);
      if (pos) {
        const who = characterName(need.builder!, 0);
        const description = `${who} builds ${/^[aeiou]/i.test(need.use) ? 'an' : 'a'} ${need.use}, ${need.detail}.`;
        const citation = cite(hash(`${g.id}#niche-building#${need.use}`), description);
        const donor = spoliaDonor(buildings, g.id, pos);
        const salvagedFrom = donor ? { donorId: donor.id, donorName: donor.name, material: spoliaMaterial(donor) } : undefined;
        const built = salvagedFrom ? `${description} It is built partly from ${salvagedFrom.material} salvaged from ${salvagedFrom.donorName}.` : description;
        buildings.push({ id: uniqueId(buildings.map(b => b.id), `${g.id}-building-${mine.length}-${tick}`), communityId: g.id, builderId: need.builder!.id, name: need.use.replace(/\b\w/g, m => m.toUpperCase()), kind: 'workshop', use: need.use, description: built, citation, ...pos, progress: 0, startedTick: tick, chapter: input.chapter, ...(salvagedFrom ? { salvagedFrom } : {}) });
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
      const jail = buildings.find(b => b.communityId === g.id && b.use === 'jail' && b.completedTick !== undefined && (b.state !== 'ruined' && b.state !== 'salvaged'));
      const caught = constable && jail && constable.id !== r.id && seed % 3 === 0;
      if (caught) { r = { ...r, life: { ...lifeOf(r), morale: Math.max(0, lifeOf(r).morale - 2), coins: Math.max(0, (lifeOf(r).coins ?? 0) - 2) } }; text += `; ${characterName(constable, 0)} the constable caught them and locked them in the jail`; }
      put(log(r, text, m.id)); put(log(m, text, r.id));
      events.push({ id: `crime-${r.id}-${tick}`, year, tick, kind: 'crime', text, motifs: ['power'], citation: cite(seed, text), settlementId: g.id, witnesses: [r.id, m.id, ...(caught ? [constable.id] : [])] });
    }
  }
  // Vitality: every living resident's own hunger, age, chronic drive-pressure and any recent
  // regional hazard (mortality.ts) tell for or against them each active tick; crossing zero is a
  // real, witnessed death (age/hunger/hazard are visible to the whole settlement, unlike the
  // critical-force case below). `diedThisTick` is removed from its community's residents once,
  // after both this pass and the pressure/outlet pass below have had their say.
  const diedThisTick = new Set<string>();
  for (const g of communities) {
    for (const id of g.residents) {
      const c = chars.get(id); if (!c) continue;
      const { card, death } = stepVitality(input, c, tick, g.residents.filter(x => x !== id).slice(0, 3));
      chars.set(id, card);
      if (death) { diedThisTick.add(id); events.push(death); }
    }
  }
  // Motive-driven transgression, expression and compulsion: any resident whose unmet drive has
  // built past ACTS_AT acts on it through whichever outlet their own capacities dispose them to --
  // not just the handful of trade-flagged rogues above, who keep acting as the service economy
  // (gambling dens, moonshine, fencing) they already were. Rate-limited per community (a 1-in-4
  // chance per eligible tick, capped at 3) so this reads as occasional eruption, not constant noise.
  // Critical-tier force can now kill (mortality.ts), but only a victim already run down close to
  // zero vitality -- the violence is the trigger, the accumulated weakness is the cause -- and such
  // a death is witnessed only by the attacker, leaving it a real open question for whoever, if
  // anyone, ever investigates it (mortality.ts's deathDetermination).
  const pressureScene: AmnesiacState = { ...input, characters: [...chars.values()], world: { ...world, buildings } };
  for (const g of communities) {
    const people = g.residents.filter(id => !diedThisTick.has(id)).map(id => chars.get(id)).filter((c): c is CharacterCard => !!c);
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
        const t0 = chars.get(target.id)!;
        if (critical && lethalForce(t0, CRITICAL_FORCE_HIT)) {
          // The violence is only the trigger: t0 was already this weakened by real hunger, age,
          // chronic pressure or a recent hazard (mortality.ts). Witnessed only by the attacker, so
          // the community is left with a real open question (mortality.ts's deathDetermination).
          text = `${pn} set upon ${characterName(t0, 0)} in the dark, and they did not survive it; no one has named the hand that did it`;
          diedThisTick.add(t0.id);
          put({ ...t0, diedAt: tick, deathCause: { kind: 'violence', tick, perpetratorId: p.id }, life: { ...lifeOf(t0), vitality: 0 } });
          p = { ...p, life: pl };
          put(log(p, text));
          // actorId is deliberately omitted: the only public fact is that someone died unwitnessed.
          // Ground truth lives solely in deathCause.perpetratorId on the character, surfaced only
          // through deathDetermination's own gated paths (a solved inquest, never a bare lookup).
          events.push({ id: `death-${t0.id}-${tick}`, year, tick, kind: 'death', text, motifs: ['power'], citation: cite(seed, text), settlementId: g.id, witnesses: [p.id], targetId: t0.id });
          continue;
        }
        let t = t0, tl = lifeOf(t);
        tl = { ...tl, morale: Math.max(0, tl.morale - (critical ? 3 : 1)), vitality: Math.max(0, vitalityOf(t) - (critical ? CRITICAL_FORCE_HIT : 10)) };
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
  const livingCommunities = diedThisTick.size ? communities.map(g => ({ ...g, residents: g.residents.filter(id => !diedThisTick.has(id)) })) : communities;
  let next: AmnesiacState = { ...input, characters: input.characters.map(c => chars.get(c.id) ?? c), world: { ...world, communities: livingCommunities, buildings }, journal: [...input.journal, ...journal] };
  for (const e of events) next = recordWorldEvent(next, e);
  return next;
}

// Spolia: the characteristic reusable material a building leaves behind, derived from its use and kind.
const SPOLIA: [RegExp, string][] = [[/mill|wheel|flume/, 'millstones'], [/chapel|shrine|church|rectory/, 'cut altar stones'], [/forge|smith|kiln|oven/, 'hearth bricks'], [/barn|granary|byre|shed/, 'heavy oak beams'], [/well|cistern/, 'well-kerb stones'], [/jail|hall/, 'dressed lintels'], [/inn|alehouse|tavern/, 'cellar barrel-staves']];
export function spoliaMaterial(b: Pick<SettlementBuilding, 'use' | 'kind' | 'formerUse'>): string {
  const use = `${b.use ?? ''} ${b.formerUse ?? ''} ${b.kind}`.toLowerCase();
  return SPOLIA.find(([re]) => re.test(use))?.[1] ?? 'seasoned timber and foundation stones';
}
// The nearest salvaged ruin in the same community whose material has not already gone into another building.
export function spoliaDonor(buildings: SettlementBuilding[], communityId: string, at: { x: number; y: number }): SettlementBuilding | undefined {
  const used = new Set(buildings.flatMap(b => b.salvagedFrom ? [b.salvagedFrom.donorId] : []));
  let best: SettlementBuilding | undefined, d = Infinity;
  for (const b of buildings) {
    if (b.communityId !== communityId || b.state !== 'salvaged' || used.has(b.id)) continue;
    const e = (b.x - at.x) ** 2 + (b.y - at.y) ** 2;
    if (e < d || (e === d && best && b.id < best.id)) { best = b; d = e; }
  }
  return best;
}
