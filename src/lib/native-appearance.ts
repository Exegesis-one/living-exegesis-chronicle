// How people look, and how that changes. Three layers, none of them assigned:
//  1. Body (heredity). Four loci for the surface of the body (pigment, coat, curl, tone) are inherited like the temperament loci: a founder's start is set by the climate of the ground the lineage
//     lives on (warm ground favours darker pigment and a thinner coat, cold the reverse) plus standing variation that grows with how loosely this world's first cells copied themselves;
//     a child blends its parents and takes a copy error of its own. Derived at read time from the recorded parents, never saved, so old worlds load unchanged.
//  2. Tending (events). Cutting the coat, marking the skin with what the ground offers, and covering the body are ways a person may take up. Nobody is given one: a way begins when someone with the means
//     (an edge to cut with, clay or ash or char to mark with, fibre or bark to bind) and a reason (heat, cold, the company of those who do it) tries it, it is recorded, and others take it up by living near
//     those who have it. A hair cut grows out, so it is done again.
//  3. Dress (culture). What is worn is only what the world's ways have reached: bare where none has, a wrap, a skirt, a woven mantle once the means and the cold are there.
// Bounded engine posits; the person's own grooming is saved on them by when it began, so a time slider can show who wore what when.
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { mapOf, LAYERS } from './native-map';
import { materialsAt } from './native-shelter';
import { hasAccess, hasEffect } from './native-ecology';
import { disposition } from './native-temperament';
import { LEARNING_PERIOD, standingOf } from './native-power';
import { LOCI } from './native-temperament';

export const APPEAR = { on: true, TRY: 0.012, TAKE: 0.35, GROW: 80, RECUT: 0.12, COLD: 0.32 };
export type WayKind = 'cut' | 'paint' | 'wear';
export interface Way { id: string; kind: WayKind; what: string; since: number; by: string; /** person id -> the tick they took it up */ holders: Record<string, number> }
export interface Groom { cut?: number; paint?: { what: string; at: number }; wear?: { what: string; at: number } }
/** Surface loci (pigment, coat, curl, tone) and build loci (stature, girth, reach: how tall, how broad, how long in the limb), all inherited the same way. */
export interface Look { pigment: number; coat: number; curl: number; tone: number; stature: number; girth: number; reach: number }

const u = (seed: number, tag: string, id: string, t: number) => (hash(`${seed}:${tag}:${id}:${t}`) % 100000) / 100000;
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const yieldOf = (w: NativeCivilization, part: string) => w.descent.tools.find(t => t.process.includes(part))?.values['yield'] ?? 0;

/** The copy fidelity of the world's first cell, as in native-temperament.ts: how much a locus wanders in a copy. */
const wander = (w: NativeCivilization) => { const core = w.descent.origin?.ancestor?.core; return clamp((1 - (core?.fidelity ?? 0.9)) * (1 - (core?.redundancy ?? 0)) + 0.01, 0.01, 0.5); };

/** Every person's body surface, founders from their ground, the born from their parents. */
/** `at` is the map's climate and sites when the caller already has them (the page holds a snapshot); otherwise the map is made. */
export interface ClimateAt { w: number; temp: ArrayLike<number>; sites: { id: string; tx: number; ty: number }[] }
export function looksOf(w: NativeCivilization, at?: ClimateAt): Map<string, Look> {
  const out = new Map<string, Look>(), m: ClimateAt = at ?? mapOf(w), spread = clamp(0.18 + wander(w) * 1.2, 0.18, 0.6), seed = w.descent.seed, byId = new Map(w.people.map(p => [p.id, p]));
  const founder = (p: NativePerson): Look => {
    const site = m.sites.find(s => s.id === p.siteId), t = site ? m.temp[site.ty * m.w + site.tx] ?? 0.5 : 0.5, v = (tag: string) => (u(seed, `look:${tag}`, p.id, 0) + u(seed, `look:${tag}2`, p.id, 0) - 1) * spread;
    return { pigment: clamp(0.2 + 0.6 * t + v('pig')), coat: clamp(0.15 + 0.7 * (1 - t) + v('coat')), curl: clamp(0.5 + v('curl') * 1.3), tone: clamp(0.5 + v('tone') * 1.3),
      // Build: cold ground favours the broad and short-limbed, warm the long-limbed and lean (Bergmann, Allen); height is left to standing variation.
      stature: clamp(0.5 + v('stat') * 2.4), girth: clamp(0.3 + 0.4 * (1 - t) + v('girth') * 1.6), reach: clamp(0.3 + 0.4 * t + v('reach') * 1.6) };
  };
  const of = (p: NativePerson, depth = 0): Look => {
    const have = out.get(p.id); if (have) return have;
    if (p.genes) {
      // Saved birth loci already contain actual parental recombination and copy
      // error. Read them, never re-roll a cosmetic genome from a name or site.
      // These family-to-surface mappings are graphic expression posits, not
      // independently invented facial alleles. An unmutated clone stays alike.
      const gene = (family: typeof LOCI[number]) => clamp(p.genes?.[LOCI.indexOf(family)] ?? .5);
      const l: Look = { pigment: gene('harvest'), coat: gene('flexibility'), curl: gene('branching'), tone: gene('ingestion'),
        stature: gene('size'), girth: gene('cohesion'), reach: gene('mobility') };
      out.set(p.id, l); return l;
    }
    const ps = (p.parentIds ?? []).map(id => byId.get(id)).filter((x): x is NativePerson => !!x); let l: Look;
    if (!ps.length || depth > 40) l = founder(p);
    else { const first = ps[0]; if (!first) return founder(p); const a = of(first, depth + 1), b = ps[1] ? of(ps[1], depth + 1) : a, err = wander(w), step = (tag: string) => (u(seed, `look:${tag}`, p.id, 1) - 0.5) * 2 * spread * (ps[1] ? 0.5 : 1) * (u(seed, `look:${tag}f`, p.id, 1) < err * 2 ? 1 : 0.25);
      const mixl = (k: keyof Look) => clamp((a[k] + b[k]) / 2 + step(k)); l = { pigment: mixl('pigment'), coat: mixl('coat'), curl: mixl('curl'), tone: mixl('tone'), stature: mixl('stature'), girth: mixl('girth'), reach: mixl('reach') }; }
    out.set(p.id, l); return l;
  };
  for (const p of w.people) of(p);
  return out;
}

/** The same looks with each person's difference from the world's own average widened (gain about 2), so that people who differ by a tenth of the range read as different people on screen; the world's average, and so how worlds differ from one another, is kept. Display only. */
export function contrastLooks(looks: Map<string, Look>, gain = 2.2): Map<string, Look> {
  const vs = [...looks.values()]; if (!vs.length) return looks; const keys = Object.keys(vs[0]!) as (keyof Look)[], mean = Object.fromEntries(keys.map(k => [k, vs.reduce((t, v) => t + v[k], 0) / vs.length])) as Record<keyof Look, number>;
  return new Map([...looks].map(([id, v]) => [id, Object.fromEntries(keys.map(k => [k, clamp(mean[k] + gain * (v[k] - mean[k]))])) as unknown as Look]));
}

/** The skin's colour, from pigment. */
export const skinColour = (pigment: number): [number, number, number] => [236 - 150 * pigment, 196 - 130 * pigment, 160 - 110 * pigment];
/** The coat's colour: tone from pale to dark. */
export const coatColour = (tone: number): [number, number, number] => [210 - 170 * tone, 180 - 150 * tone, 130 - 105 * tone];
export const PAINT: Record<string, [number, number, number]> = { 'red clay': [170, 70, 40], 'white ash': [230, 228, 220], charcoal: [30, 28, 26], 'dark earth': [70, 52, 36], 'pale sand': [214, 196, 150] };

const LAYER_PAINT: Record<string, string> = { clay: 'red clay', ash: 'white ash', soil: 'dark earth', sand: 'pale sand' };
interface Ground { mats: string[]; temp: number; layer: string }
const garments = (w: NativeCivilization, g: Ground, siteId: string): string[] => {
  const edge = yieldOf(w, 'separating') >= 0.2, bind = yieldOf(w, 'interlaced'), cold = 1 - g.temp, out: string[] = [];
  if (cold >= APPEAR.COLD && edge && hasAccess(w, siteId, 'herding')) out.push('hide wrap');
  if (cold >= APPEAR.COLD && edge && g.mats.includes('wood')) out.push('bark wrap');
  if (bind >= 0.2 && (g.mats.includes('fibre') || g.mats.includes('thatch'))) out.push('fibre skirt');
  if (bind >= 0.45 && cold >= APPEAR.COLD * 0.8 && g.mats.includes('fibre')) out.push('woven mantle');
  return out;
};
const marks = (w: NativeCivilization, g: Ground, siteId: string): string[] => { const out: string[] = []; const m = LAYER_PAINT[g.layer]; if (m) out.push(m); if (hasEffect(w, siteId, 'warmth')) out.push('charcoal'); return out; };

/** One ecology step: people try ways, and take up the ways of those about them. */
export function stepAppearance(w: NativeCivilization, tick: number) {
  if (!APPEAR.on || !w.sites.length) return;
  const m = mapOf(w), seed = w.descent.seed, ways = (w.ways ??= []), alive = w.people.filter(p => p.diedAt === undefined), looks = looksOf(w), edge = yieldOf(w, 'separating') >= 0.2;
  const groundOf = (p: NativePerson): Ground | undefined => { const s = m.sites.find(x => x.id === p.siteId); if (!s) return undefined; const i = s.ty * m.w + s.tx; return { mats: materialsAt(m, s.tx, s.ty), temp: m.temp[i] ?? 0.5, layer: LAYERS[m.strata[i]!] ?? '' }; };
  const siteMates = new Map<string, NativePerson[]>(); for (const p of alive) (siteMates.get(p.siteId) ?? siteMates.set(p.siteId, []).get(p.siteId)!).push(p);
  // Who is copied counts by standing (prestige bias, Henrich and Gil-White): a way held by the one others look up to spreads faster than one held by many nobodies.
  const standCache = new Map<string, number>(), prestige = (q: NativePerson) => { let v = standCache.get(q.id); if (v === undefined) { v = 0.5 + 2 * standingOf(w, q); standCache.set(q.id, v); } return v; };
  const near = (mates: NativePerson[], way: Way) => { let h = 0, t = 0; for (const q of mates) { const wt = prestige(q); t += wt; if (way.holders[q.id] !== undefined) h += wt; } return t > 0 ? Math.min(1, h / t) : 0; };
  const adopt = (p: NativePerson, way: Way) => { way.holders[p.id] = tick; const g = (p.groom ??= {}); if (way.kind === 'cut') g.cut = tick; else if (way.kind === 'paint') g.paint = { what: way.what, at: tick }; else g.wear = { what: way.what, at: tick }; };
  const found = (p: NativePerson, kind: WayKind, what: string, reason: string) => { const way: Way = { id: `way:${kind}:${what}`, kind, what, since: tick, by: p.id, holders: {} }; ways.push(way); adopt(p, way);
    w.records.push({ id: way.id, parents: [p.id], step: tick, domain: 'usage', process: `${what} taken up as a way of ${kind === 'cut' ? 'cutting the coat' : kind === 'paint' ? 'marking the skin' : 'covering the body'}`, parts: ['tether'], values: {}, reason }); };
  for (const p of alive) {
    const g = groundOf(p); if (!g) continue; const mates = siteMates.get(p.siteId) ?? [], coat = looks.get(p.id)?.coat ?? 0.5, sociable = disposition(p, 'cohesion'), hands = disposition(p, 'manipulation');
    // Cut: a coat worth cutting and an edge to cut it with; warmth makes it likelier. Grown out, it is cut again.
    const cutWay = ways.find(x => x.kind === 'cut');
    if (cutWay && cutWay.holders[p.id] !== undefined && tick - (p.groom?.cut ?? 0) > APPEAR.GROW && u(seed, 'recut', p.id, tick) < APPEAR.RECUT) p.groom!.cut = tick;
    else if (edge && coat >= 0.3 && !(cutWay && cutWay.holders[p.id] !== undefined)) {
      const lead = !cutWay ? mates.filter(q => q.id !== p.id && (looks.get(q.id)?.coat ?? 0.5) < 0.2 && standingOf(w, q) > 0.4).sort((a, b) => standingOf(w, b) - standingOf(w, a))[0] : undefined; // one who is looked up to and bare by nature: to be like her is to cut it all
      if (lead && u(seed, 'cutlead', p.id, tick) < APPEAR.TRY * 8 * (0.4 + sociable)) found(p, 'cut', 'cutting', `${lead.name} was looked up to, and bare; to be like ${lead.name} was to cut it all away.`);
      else if (!cutWay && u(seed, 'cut', p.id, tick) < APPEAR.TRY * (0.4 + g.temp) * (0.5 + hands)) found(p, 'cut', 'cutting', `Her coat was long and she had an edge; ${g.temp > 0.5 ? 'the heat made it a burden' : 'it caught on everything'}.`);
      else if (cutWay) { if (u(seed, 'tcut', p.id, tick) < APPEAR.TAKE * near(mates, cutWay)) adopt(p, cutWay); } }
    // Mark: what the ground gives (clay, ash, earth, sand), or char where there is fire.
    if (!p.groom?.paint) { const opts = marks(w, g, p.siteId);
      if (opts.length) { const pick = opts[Math.floor(u(seed, 'pk', p.id, tick) * opts.length)]!, same = ways.find(x => x.kind === 'paint' && x.what === pick);
        if (!same && u(seed, 'paint', p.id, tick) < APPEAR.TRY * (0.3 + sociable)) found(p, 'paint', pick, `It was at hand, and it showed.`);
        else if (same) { const nr = near(mates, same); if (nr > 0 && u(seed, 'tpaint', p.id, tick) < APPEAR.TAKE * nr) adopt(p, same); } } }
    // Cover: only what the means and the cold allow.
    if (!p.groom?.wear) { const opts = garments(w, g, p.siteId);
      if (opts.length) { const pick = opts[opts.length - 1]!, same = ways.find(x => x.kind === 'wear' && x.what === pick);
        if (!same && u(seed, 'wear', p.id, tick) < APPEAR.TRY * (0.5 + (1 - g.temp))) found(p, 'wear', pick, `${1 - g.temp >= APPEAR.COLD ? 'The cold bit' : 'It was easy to make'}, and the means were at hand.`);
        else if (same) { const nr = near(mates, same); if (nr > 0 && u(seed, 'twear', p.id, tick) < APPEAR.TAKE * nr) adopt(p, same); } } }
    // A child is first dressed as those it lives with are: nothing is handed down, but what the household does is what it grows up in.
  }
}

/** What a person wears, shows and how long the coat is at tick T. Hair length: how long since it was cut (or full, if never). */
export function lookAt(p: NativePerson, look: Look | undefined, T: number) {
  const g = p.groom ?? {}, base = look ?? { pigment: 0.5, coat: 0.5, curl: 0.5, tone: 0.5, stature: 0.5, girth: 0.5, reach: 0.5 }, cutAt = g.cut !== undefined && g.cut <= T ? g.cut : undefined;
  // Expression of the build: the young are not yet grown, and the unwell fall short of what their loci allow.
  const grown = p.bornAt === undefined ? 1 : clamp(0.55 + 0.45 * (T - p.bornAt) / LEARNING_PERIOD, 0.55, 1), hale = clamp(p.health ?? 1, 0.2, 1);
  return { ...base, grown, hale, length: cutAt === undefined ? 1 : clamp(0.12 + (T - cutAt) / APPEAR.GROW * 0.88, 0.12, 1), paint: g.paint && g.paint.at <= T ? g.paint.what : undefined, wear: g.wear && g.wear.at <= T ? g.wear.what : undefined };
}
export type Appearance = ReturnType<typeof lookAt>;

/** The oldest person living at the time asked (the world's own end when none is given): the one born earliest, a founder (no recorded birth) before anyone born. Ties go to the first in the world's order. */
export function eldestOf(w: NativeCivilization, at = w.ticks): NativePerson | undefined {
  let best: NativePerson | undefined, b = Infinity;
  for (const p of w.people) { if ((p.bornAt ?? -1) > at || (p.diedAt !== undefined && p.diedAt <= at)) continue; const born = p.bornAt ?? -1; if (born < b) { b = born; best = p; } }
  return best;
}
