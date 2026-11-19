// Words as the surviving end of a descent, not as a draw. A people's earliest signals start
// UNDIFFERENTIATED -- one unit said for everything, the babble of the prelinguistic stage (Oller 1980)
// -- and divide through lineage.ts: each daughter state changes one thing (a unit gained or lost, a
// form lengthened, shortened or respelled, a function moved to another channel) and is kept only if it
// serves the people's communicative needs better in THEIR world and body. What survives is the
// repertoire; every step that made it is in the trace.
//
// Where the pressures come from (all of it already in the engine, none of it a word list):
//  - the BODY (sapient-body.ts, signal-channels.ts) fixes which units can be made at all;
//  - the WORLD (caf/world-reading.ts) fixes which channels carry and whether the medium is dense;
//  - the base NEEDS every people has (call across a distance, warn, be told apart when fed, name kin);
//  - TELOS points (caf/telos.ts) add the needs an end-state rests on (an ordered count asks for
//    forms that stay apart in a series; a sung order asks for a long carrying form). A telos point
//    here is a hypothesis that GUESSES which features the lineage must come to have; if the descent
//    cannot meet it, that is recorded as unmet. It never changes the world or the body.
//
// Working theories (this engine's own posits, labelled as such, never asserted in-world):
//  - adaptive dispersion: forms in a system drift apart in perceptual space to stay distinguishable
//    (Lindblom 1986; Lindblom & Maddieson 1988);
//  - least effort / economy: marked, costly units and a larger inventory are paid for, so a unit
//    survives only by earning its keep (Zipf 1949; Martinet 1955);
//  - the feature values, costs and carry scores below are small approximations of that literature.
// The carry scores for non-vocal channels (sign size, touch) are this engine's own.
//
// Pure, read-time, nothing saved. Deliberately NOT wired into proto-language.ts, lexiconWordFor,
// replicators or first-words.ts: formalised and verified in isolation first.
import { feedingSyllable } from './sapient-body';
import { evolveLineage, type Fitness, type Lineage } from './lineage';
import { telosOf } from './caf/telos';
import { readWorld, type WorldReading } from './caf/world-reading';
import { ARTIC, CHANNELS, channelUnits, viableChannels, type Channel } from './signal-channels';
import type { SapientBody } from './sapient-body';
import { frameSyllables } from './vocal-frame';
import { syllablesOf } from './articulation';

export interface Form { channel: Channel; units: string[] }
export type Want = 'short' | 'long' | 'carry' | 'apart' | `channel:${Channel}`;
export interface Need { id: string; why: string; wants: Want[]; /** Needs sharing a group must stay apart from each other. */ group?: string }
export interface Repertoire { inventory: Record<Channel, string[]>; forms: Record<string, Form> }

export type Features = Record<string, string>;
// Pure in (body, channel, unit) and asked millions of times by the word descents, so each answer is kept (callers only read it).
const featureMemo = new WeakMap<object, Map<string, Features>>();
const syllableMemo = new WeakMap<object, ReturnType<typeof frameSyllables>>();
const byUnitMemo = new WeakMap<object, Map<string, ReturnType<typeof syllablesOf>[number]>>();
const syllableByUnit = (a: object & Parameters<typeof syllablesOf>[0]) => byUnitMemo.get(a) ?? byUnitMemo.set(a, new Map(syllablesOf(a).map(x => [x.spelled, x] as const))).get(a)!;
export const featuresOf = (body: SapientBody, channel: Channel, unit: string): Features => {
  const m = featureMemo.get(body) ?? featureMemo.set(body, new Map()).get(body)!, key = `${channel}|${unit}`, hit = m.get(key);
  if (hit) return hit; const f = featuresUncached(body, channel, unit); m.set(key, f); return f;
};
const featuresUncached = (body: SapientBody, channel: Channel, unit: string): Features => {
  if (channel === 'voice') {
    if (ARTIC.on) { const a = syllableByUnit(body.apparatus).get(unit); return a ? { place: a.c.place, manner: a.c.manner, voicing: a.c.voicing, height: a.v.height, back: a.v.back } : { unit }; }
    const sy = syllableMemo.get(body.apparatus) ?? syllableMemo.set(body.apparatus, frameSyllables(body.apparatus)).get(body.apparatus)!, s = sy.find(x => x.spelled === unit);
    return s ? { place: s.consonant.place, manner: s.consonant.manner, height: s.vowel.height, back: s.vowel.backness } : { unit };
  }
  if (channel === 'click') return { click: unit };
  const [shape, place] = unit.split('@'); // sign: handshape at a place; touch: contact at a place
  return { shape: shape ?? unit, place: place ?? '' };
};
/** Effort of making a unit: marked values cost more (least effort). Approximate. */
const COST: Record<string, number> = { dorsal: 0.3, nasal: 0.1, close: 0.1, back: 0.1, central: 0.1, trill: 0.25, lateral: 0.15, fricative: 0.1, voiced: 0.04, space: 0.2, head: 0.1, spread: 0.1, point: 0.1, fist: 0.05, click: 0.3 };
export const costOf = (f: Features) => Object.values(f).reduce((n, v) => n + (COST[v] ?? 0), 0) + (f['click'] ? COST['click']! : 0);
/** How well a unit carries to a listener at a distance, 0..1. `dense`: low sounds travel far in a dense medium. */
export function carryOf(channel: Channel, f: Features, dense: boolean): number {
  if (channel === 'voice') return Math.min(1, (f['height'] === 'open' ? 0.5 : f['height'] === 'mid' ? 0.35 : 0.2) + (f['manner'] === 'plosive' ? 0.3 : dense ? 0.4 : 0.1) + (f['back'] === 'back' && dense ? 0.1 : 0));
  if (channel === 'click') return 0.7;
  if (channel === 'sign') return (({ space: 1, head: 0.6, chest: 0.3 } as Record<string, number>)[f['place'] ?? ''] ?? 0.3) * 0.5 + (({ spread: 1, flat: 0.7, point: 0.5, fist: 0.3 } as Record<string, number>)[f['shape'] ?? ''] ?? 0.3) * 0.5;
  return 0; // touch needs contact: it cannot reach across a distance
}
const dist = (a: Features, b: Features) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); let d = 0; for (const x of k) if (a[x] !== b[x]) d++; return d / k.size; };
const unitMemo = new WeakMap<object, Map<string, number>>();
const unitDist = (body: SapientBody, channel: Channel, x: string, y: string) => {
  const m = unitMemo.get(body) ?? unitMemo.set(body, new Map()).get(body)!, key = `${channel}|${x}|${y}`, hit = m.get(key);
  if (hit !== undefined) return hit; const d = dist(featuresOf(body, channel, x), featuresOf(body, channel, y)); m.set(key, d); return d;
};
/** Distance between two forms: unit-by-unit over the longer length; a missing unit counts as fully different. */
export function formDist(body: SapientBody, a: Form, b: Form): number {
  if (a.channel !== b.channel) return 1;
  const n = Math.max(a.units.length, b.units.length); let d = 0;
  for (let i = 0; i < n; i++) d += a.units[i] && b.units[i] ? unitDist(body, a.channel, a.units[i]!, b.units[i]!) : 1;
  return d / n;
}

/** The needs a people has in this world: the base ones, plus whatever the telos point rests on. */
export function needsOf(world: WorldReading, telosId?: string, rearing: SapientBody['rearing'] = 'suckled', names = 0): Need[] {
  const out: Need[] = [
    { id: 'call', why: 'to bring someone across a distance', wants: ['carry', 'short'] },
    { id: 'warn', why: 'to warn at once, over a call', wants: ['carry', 'short', 'apart'], group: 'urgent' },
    rearing === 'self-feeding'
      ? { id: 'follow', why: 'the young call the carer they follow (first-words.ts: imprinting)', wants: ['apart'], group: 'kin' }
      : { id: 'feed', why: 'the young ask to be fed (first-words.ts rearing)', wants: ['apart'], group: 'kin' },
    { id: 'kin', why: 'to tell the one who feeds from the other carer', wants: ['short', 'apart'], group: 'kin' },
  ];
  out.find(n => n.id === 'call')!.wants.push('apart'); out.find(n => n.id === 'call')!.group = 'urgent';
  const t = telosId ? telosOf(telosId) : undefined;
  if (t?.needs.includes('ordinal-count')) for (const i of [1, 2, 3]) out.push({ id: `count-${i}`, why: `${t.id}: the ${i}th in an order must stay apart from the others`, wants: ['short', 'apart'], group: 'count' });
  if (t?.needs.includes('heard-signal')) out.push({ id: 'sung-order', why: `${t.id}: an order that is sung must carry and has length`, wants: ['carry', 'long', 'channel:voice'] });
  if (t?.needs.includes('seen-signal')) out.push({ id: 'seen-sign', why: `${t.id}: a signal that is seen`, wants: ['carry', 'short', 'channel:sign'] });
  // A people names many things, and names that run together are no names: each kind to be told apart from the others is a need in one group, so a larger inventory earns its upkeep as the number of kinds grows (adaptive dispersion).
  for (let i = 0; i < Math.min(24, names); i++) out.push({ id: `name-${i}`, why: 'one of the many kinds of thing to be named and told apart', wants: ['short', 'apart'], group: 'names' });
  void world;
  return out;
}

const UNMET_BELOW = 0.5;
/** A carrying unit scoring under this does not reach a listener at all. */
const CARRY_FLOOR = 0.25;
export interface PhonemeLineage {
  needs: Need[];
  lineage: Lineage<Repertoire>;
  best: Repertoire;
  /** Fitness parts of the best node: how well each need was served, plus cost and inventory upkeep. */
  parts: Record<string, number>;
  /** Needs the descent could not serve, each with the reason it came to. */
  unmet: { need: string; score: number; why: string }[];
}

export function phonemeLineage(worldSeed: string | number, body: SapientBody, pav: Parameters<typeof readWorld>[0], channels: Channel[], telosId?: string, generations = 60, names = 0): PhonemeLineage {
  const world = readWorld(pav), dense = pav.fluidDensity !== 'thin-gaseous';
  const needs = needsOf(world, telosId, body.rearing, names);
  const open = channels.filter(c => viableChannels(body, world.carrying).includes(c));
  const pool = (c: Channel) => channelUnits(body, c);
  // The root: the first unit of the first carrying channel said for every need.
  const c0 = open[0];
  const inventory = Object.fromEntries(CHANNELS.map(c => [c, [] as string[]])) as Record<Channel, string[]>;
  const root: Repertoire = { inventory, forms: {} };
  if (c0 && pool(c0).length) { inventory[c0] = [pool(c0)[0]!]; for (const n of needs) root.forms[n.id] = { channel: c0, units: [pool(c0)[0]!] }; }
  // The feeding call does not start undifferentiated: the first prelinguistic rule (first-words.ts,
  // Jakobson 1960; Kilner & Johnstone 1997) already says which sound the young can make while being
  // fed, said twice (Oller 1980). Selection may then keep, shorten or move it.
  const fs = feedingSyllable(body);
  // An infant being fed can only use the sound that is free while it feeds, so the feeding call is
  // bound to the voice for as long as the body has one that carries; selection may reshape it, not move it.
  const feedNeed = needs.find(n => n.id === 'feed');
  if (fs && open.includes('voice') && feedNeed) feedNeed.wants = [...feedNeed.wants, 'channel:voice'];
  if (fs && open.includes('voice') && root.forms['feed']) {
    const fresh = Array.from(new Set([fs.spelled, ...inventory.voice]));
    inventory.voice = fresh; root.forms['feed'] = { channel: 'voice', units: [fs.spelled, fs.spelled] };
  }

  const fitness = (r: Repertoire): Fitness => {
    const parts: Record<string, number> = {};
    for (const n of needs) {
      const f = r.forms[n.id]; if (!f) { parts[n.id] = 0; continue; }
      const feats = f.units.map(u => featuresOf(body, f.channel, u));
      const peers = needs.filter(m => m.id !== n.id && m.group && m.group === n.group && r.forms[m.id]);
      const w = n.wants.map(x => x === 'short' ? 1 / f.units.length : x === 'long' ? Math.min(1, f.units.length / 3) : x === 'carry' ? feats.reduce((a, b) => a + carryOf(f.channel, b, dense), 0) / feats.length
        : x === 'apart' ? (peers.length ? Math.min(...peers.map(m => formDist(body, f, r.forms[m.id]!))) : 1) : (x === `channel:${f.channel}` ? 1 : 0));
      // A call that cannot reach is no call: a 'carry' want below the floor sinks the whole need.
      const carried = n.wants.includes('carry') ? feats.reduce((a, b) => a + carryOf(f.channel, b, dense), 0) / feats.length : 1;
      const wrongChannel = n.wants.some(x => x.startsWith('channel:') && x !== `channel:${f.channel}`);
      parts[n.id] = carried < CARRY_FLOOR || wrongChannel ? 0 : w.reduce((a, b) => a + b, 0) / w.length;
    }
    const used = Object.values(r.forms).flatMap(f => f.units.map(u => featuresOf(body, f.channel, u)));
    parts['cost'] = used.length ? used.reduce((a, b) => a + costOf(b), 0) / used.length : 0;
    parts['inventory'] = CHANNELS.reduce((n, c) => n + r.inventory[c].length, 0);
    const served = needs.reduce((a, n) => a + (parts[n.id] ?? 0), 0) / needs.length;
    // Each channel in use is a whole separate system to keep up (economy, Martinet 1955), so a need
    // moves to a new channel only when that pays for the upkeep -- not as a free way to stay apart.
    parts['channels'] = CHANNELS.filter(c => Object.values(r.forms).some(f => f.channel === c)).length;
    return { score: served - 0.25 * parts['cost']! - (names > 0 ? 0.004 : 0.02) * parts['inventory']! - 0.06 * parts['channels'], parts };
  };

  const vary = (r: Repertoire, rnd: () => number): { traits: Repertoire; change: string } | undefined => {
    if (!c0) return undefined;
    const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)]!;
    const copy: Repertoire = { inventory: Object.fromEntries(CHANNELS.map(c => [c, [...r.inventory[c]]])) as Record<Channel, string[]>, forms: Object.fromEntries(Object.entries(r.forms).map(([k, v]) => [k, { channel: v.channel, units: [...v.units] }])) };
    const need = pick(needs), f = copy.forms[need.id]!;
    const op = pick(['gain', 'respell', 'lengthen', 'shorten', 'move', 'drop'] as const);
    if (op === 'gain') {
      const c = pick(open), fresh = pool(c).filter(u => !copy.inventory[c].includes(u)); if (!fresh.length) return undefined;
      const u = pick(fresh); copy.inventory[c].push(u);
      // With many names to keep apart a unit nobody says only costs upkeep, so it is first said in one form (a new sound is coined for something).
      if (names > 0 && f.channel === c) { f.units[Math.floor(rnd() * f.units.length)] = u; return { traits: copy, change: `gained a ${c} unit ${u}, first said for ${need.id}` }; }
      return { traits: copy, change: `gained a ${c} unit ${u}` };
    }
    if (op === 'drop') {
      const used = new Set(Object.values(copy.forms).flatMap(x => x.units.map(u => `${x.channel}:${u}`)));
      const gone = CHANNELS.flatMap(c => copy.inventory[c].filter(u => !used.has(`${c}:${u}`)).map(u => [c, u] as const)); if (!gone.length) return undefined;
      const [c, u] = pick(gone); copy.inventory[c] = copy.inventory[c].filter(x => x !== u); return { traits: copy, change: `lost the unused ${c} unit ${u}` };
    }
    const here = copy.inventory[f.channel]; if (!here.length) return undefined;
    if (op === 'respell') { const i = Math.floor(rnd() * f.units.length), u = pick(here); if (u === f.units[i]) return undefined; const was = f.units[i]; f.units[i] = u; return { traits: copy, change: `${need.id}: ${was} became ${u}` }; }
    if (op === 'lengthen') { if (f.units.length >= 3) return undefined; f.units.push(pick(here)); return { traits: copy, change: `${need.id}: lengthened to ${f.units.join('')}` }; }
    if (op === 'shorten') { if (f.units.length <= 1) return undefined; f.units.pop(); return { traits: copy, change: `${need.id}: shortened to ${f.units.join('')}` }; }
    // move: the function passes to another carrying channel, starting from that channel's first unit held
    const to = pick(open.filter(c => c !== f.channel)); if (!to) return undefined;
    if (!copy.inventory[to].length) copy.inventory[to].push(pool(to)[0]!);
    copy.forms[need.id] = { channel: to, units: [copy.inventory[to][0]!] }; return { traits: copy, change: `${need.id}: moved from ${f.channel} to ${to}` };
  };

  const lineage = evolveLineage<Repertoire>({ seed: `${worldSeed}:phoneme:${telosId ?? ''}`, root, vary, fitness, generations, width: 4, daughters: 3 });
  const bestNode = lineage.survivors[0]!;
  const unmet = needs.filter(n => (bestNode.fitness.parts[n.id] ?? 0) < UNMET_BELOW).map(n => {
    const lacks = n.wants.map(w => w.startsWith('channel:') ? w.slice(8) as Channel : undefined).find(c => c && !open.includes(c));
    return { need: n.id, score: bestNode.fitness.parts[n.id] ?? 0, why: lacks ? `${n.why}: this body has no ${lacks} channel that carries in this world` : `${n.why}: the descent reached only ${(bestNode.fitness.parts[n.id] ?? 0).toFixed(2)}` };
  });
  return { needs, lineage, best: bestNode.traits, parts: bestNode.fitness.parts, unmet };
}
