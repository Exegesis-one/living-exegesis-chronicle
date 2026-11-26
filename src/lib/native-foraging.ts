// Getting food is something a person does, to particular things that live where she lives, and she can fail. On her turn she
// goes out to gather (the plant-like kinds that live at her place) or to hunt (the animal-like kinds), picks one by what she
// has found worth the trying (her own tries and catches) with some chance of trying another, and succeeds or fails against
// what that kind is like: a quarry that is quick and large is harder to take and more dangerous to fail on. Every try goes
// in her ledger under the kind, so what she can later say of a word includes how she fared with it. The site's stocks of
// plants and grazers still rise and fall as before (native-ecology.ts); this chooses what she goes after within them.
// The draw that picks the kind comes from its own stream, so nothing else moves.
import { hash, rng } from './library';
import { nativeConcepts, type NativeCivilization, type NativePerson } from './native-civilization';
import { ledgerOf } from './native-ledger';
import { craving } from './native-intoxicant';
import { tasted } from './native-taste';
import { express } from './native-temperament';
import { FISH, aquaticOf } from './native-habitat';

export const FORAGE = { real: false, coef: 0.10 };
/** Per-kind abundance at a site (engine posits). Off: every kind that lives at a site is as common as every other. On: how common a kind is right now follows how well the ground suits its habitat (the site's height, made wetter by the soil's water, so a rain shifts which kinds boom), its body size (small bodies are more numerous), and how crowded its own sort is (kinds alike in body share what they live on). Read at the time, from the site and the lineage; nothing stored. */
export const ABUND = { on: false, SIG: 0.25, CROWD: 0.3, /** how much of the ground's dryness is the soil's present water (the rest is the site's height) */ WET: 0.4 };
const abundCache = new WeakMap<object, Map<string, Map<string, number>>>();
export function relAbundance(w: NativeCivilization, siteId: string, id: string): number {
  if (!ABUND.on) return 1;
  const eco = w.eco, e = eco?.sites[siteId]; if (!eco || !e) return 1;
  const role = roleOf(w, id), set = kindsAt(w, siteId, role === 'plant' ? 'plant' : 'quarry'); if (set.length < 2 || !set.includes(id)) return 1;
  let per = abundCache.get(eco); if (!per) { per = new Map(); abundCache.set(eco, per); }
  const key = `${siteId}|${eco.tick}|${role === 'plant' ? 'p' : 'q'}`; let m = per.get(key);
  if (!m) {
    const d = Math.max(0, Math.min(1, (1 - ABUND.WET) * e.elev + ABUND.WET * (1 - e.soil))), ns = set.map(k => w.descent.radiation.nodes.find(n => n.id === k)!).filter(Boolean);
    const w0 = ns.map(n => { const sig = ABUND.SIG * (0.6 + 0.8 * n.traits.flexibility), hab = n.habitat ?? 0.5; return Math.exp(-((hab - d) ** 2) / (2 * sig * sig)) * (0.3 + n.traits.size) ** -0.75 + 0.02; });
    const T = ['size', 'mobility', 'ingestion', 'harvest'] as const, sim = (a: typeof ns[number], b: typeof ns[number]) => Math.exp(-T.reduce((t, k) => t + (a.traits[k] - b.traits[k]) ** 2, 0) / (2 * 0.3 * 0.3));
    const mu = w0.reduce((a, b) => a + b, 0) / w0.length, a = ns.map((n, i) => w0[i]! / (1 + ABUND.CROWD * ns.reduce((t, o, j) => t + (j === i ? 0 : sim(n, o) * w0[j]! / mu), 0))), am = a.reduce((x, y) => x + y, 0) / a.length;
    m = new Map(ns.map((n, i) => [n.id, a[i]! / am])); per.set(key, m);
  }
  return m.get(id) ?? 1;
}
/** How hard a quarry is to take and how dangerous to fail on, from what it is like (mobility, size), centred so a typical kind leaves the old odds as they were. */
export const catchFactor = (quarryMobility: number, mobility: number) => Math.min(1.3, Math.max(0.6, 1.25 - 0.5 * quarryMobility * (1 - mobility)));
export const riskFactor = (quarrySize: number) => 0.8 + 0.5 * quarrySize;

const nodeIdx = new WeakMap<object, Map<string, { traits: Record<string, number>; parts: string[] }>>();
const traitsOf = (w: NativeCivilization, id: string) => { let m = nodeIdx.get(w.descent.radiation.nodes); if (!m) { m = new Map(w.descent.radiation.nodes.map(n => [n.id, { traits: n.traits as unknown as Record<string, number>, parts: n.parts as string[] }])); nodeIdx.set(w.descent.radiation.nodes, m); } return m.get(id); };
/** What a kind is to someone who lives among it, read from its own traits: a maker is gathered; an eater with little mind is game; a slow eater of what has died is grubbed; an eater with a mind like our own, that is not us, is a rival and a danger. */
export type Role = 'plant' | 'game' | 'grub' | 'rival';
/** A rival is an eater of our own close descent that did not become us: its last common ancestor with the people's lineage is recent, measured in how much of the people's own history it shares. */
export const KIN = 0.5;
/** The share of living eaters, nearest the people in descent, that can be rivals (a bounded engine posit). */
const RIVAL_TOP = 0.75;
const roleCache = new WeakMap<object, Map<string, Role>>();
export function roleOf(w: NativeCivilization, id: string): Role | undefined {
  let m = roleCache.get(w.descent.radiation.nodes); if (!m) {
    m = new Map(); const nodes = w.descent.radiation.nodes, by = new Map(nodes.map(n => [n.id, n])), sap = by.get(w.descent.radiation.sapientId ?? '');
    const chain = (n: typeof sap) => { const out: string[] = []; for (let c = n; c; c = by.get(c.parents[0] ?? '')) out.push(c.id); return out; }, mine = sap ? chain(sap) : [], mineSet = new Set(mine);
    const shared = (n: NonNullable<typeof sap>) => { for (const x of chain(n)) if (mineSet.has(x)) return (by.get(x)!.generation + 1) / (sap!.generation + 1); return 0; };
    // Kin is relative: in a deep tree every eater shares much of the people's history, so a fixed share makes them all rivals and leaves nothing to hunt. A rival is one that shares at least KIN and is among the closest quarter of the living eaters.
    const near = sap ? nodes.filter(n => n.niche === 'ingestor' && n.extinctAt === undefined && n.id !== sap.id).map(shared).sort((x, y) => x - y) : [], closest = near.length ? near[Math.floor(RIVAL_TOP * near.length)] ?? 1 : 1;
    for (const n of nodes) { if (n.extinctAt !== undefined || n.id === sap?.id) continue;
      if (n.niche === 'harvester') m.set(n.id, 'plant'); else if (n.niche === 'recycler') m.set(n.id, 'grub'); else if (n.niche === 'ingestor') m.set(n.id, sap && shared(n) >= Math.max(KIN, closest) ? 'rival' : 'game'); }
    roleCache.set(nodes, m);
  }
  return m.get(id);
}
const kindsCache = new WeakMap<object, Map<string, string[]>>();
/** The living kinds at a place that play a role for the people there. */
export function kindsAt(w: NativeCivilization, siteId: string, role: Role | 'quarry' | 'fish' | 'shell' | 'weed'): string[] {
  const cs = nativeConcepts(w); let per = kindsCache.get(cs); if (!per) { per = new Map(); kindsCache.set(cs, per); }
  const key = `${siteId}|${role}`, hit = per.get(key); if (hit) return hit;
  const ids = [...cs.values()].filter(c => c.kind === 'organism' && c.siteIds.includes(siteId)).map(c => c.id).filter(id => { const r = roleOf(w, id); if (role === 'fish' || role === 'shell' || role === 'weed') { if (!FISH.on || !r || !aquaticOf(w, id)) return false; const n = w.descent.radiation.nodes.find(x => x.id === id)?.niche; return role === 'fish' ? n === 'ingestor' : role === 'shell' ? n === 'recycler' : n === 'harvester'; } if (FISH.on && aquaticOf(w, id)) return false; return role === 'quarry' ? r === 'game' || r === 'grub' : r === role; }); per.set(key, ids); return ids;
}
/** Which kind she goes after: what has fared well for her, a taste for what she has not tried. */
export function pickTarget(w: NativeCivilization, p: NativePerson, role: Role | 'quarry' | 'fish' | 'shell' | 'weed'): string | undefined {
  const xs = kindsAt(w, p.siteId, role); if (!xs.length) return;
  const led = p.ledger ?? {}, ws = xs.map(k => { const s = led[k]; return (0.3 + (s && s.work ? 1.5 * (s.ok + 0.5) / (s.work + 1) : 0.7) + craving(p, k)) * (SIGN.on && !PLACES.PLACEONLY && role === 'quarry' && p.skills?.includes('tracking' as never) ? 0.3 + SIGN.WEIGHT * readSign(w, p, k) : 1) * (RIVAL.on && role === 'quarry' && !PLACES.on && p.lastKill === k && p.skills?.includes('returning' as never) ? 1 + RIVAL.W : 1); });
  let x = rng(hash(`${w.descent.seed}:forage:${w.ticks}:${p.id}`))() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < xs.length; i++) { x -= ws[i]!; if (x < 0) return xs[i]; } return xs[xs.length - 1];
}
/** What else lives at her place and can hurt her, read from its size against the people's own and from how it lives: a rival of her own descent, a beast bigger than we are, a swarm of small biters and stingers. A threat is met in proportion to how many such kinds dwell where she is; the harm is large for the big and small for the small. */
export type Threat = 'rival' | 'beast' | 'bug';
const sizeOf = (w: NativeCivilization, id: string) => (w.descent.radiation.nodes.find(n => n.id === id)?.traits.size ?? 0.5);
const threatCache = new WeakMap<object, Map<string, Threat | undefined>>();
export function threatOf(w: NativeCivilization, id: string): Threat | undefined {
  let m = threatCache.get(w.descent.radiation.nodes); if (!m) { m = new Map(); threatCache.set(w.descent.radiation.nodes, m); }
  if (m.has(id)) return m.get(id);
  const n = w.descent.radiation.nodes.find(x => x.id === id), mine = sizeOf(w, w.descent.radiation.sapientId ?? ''), role = roleOf(w, id);
  let t: Threat | undefined;
  if (n && role === 'rival') t = 'rival'; else if (n && n.niche === 'ingestor' && n.traits.size > mine * BEAST) t = 'beast'; else if (n && (n.niche === 'ingestor' || n.niche === 'recycler') && n.traits.mobility > 0.05 && n.traits.size < mine * BUG) t = 'bug';
  m.set(id, t); return t;
}
/** How much bigger than us a beast must be, how much smaller a biter, the chance per trip that each kind at her place meets her, and the harm each does (engine posits). */
export const BEAST = 1.15, BUG = 0.25, MEET: Record<Threat, number> = { rival: 0.004, beast: 0.003, bug: 0.005 }, HARM: Record<Threat, number> = { rival: 0.35, beast: 0.5, bug: 0.08 };
/** Big, quick grazers a herd could be got to carry someone: bigger than a third of our size and fast. */
export function rideableAt(w: NativeCivilization, siteId: string): boolean {
  const mine = sizeOf(w, w.descent.radiation.sapientId ?? '');
  return kindsAt(w, siteId, 'game').some(id => { const q = quarryOf(w, id); return q.size >= mine * 0.8 && q.mobility >= 0.6; });
}
export function threatMet(w: NativeCivilization, p: NativePerson, r: () => number, hunting: boolean, fireKept = false, night = 1): { id: string; kind: Threat } | undefined {
  const cs = nativeConcepts(w); const xs: { id: string; kind: Threat }[] = [];
  for (const c of cs.values()) if (c.kind === 'organism' && c.siteIds.includes(p.siteId) && !(FISH.on && aquaticOf(w, c.id))) { const k = threatOf(w, c.id); if (k) xs.push({ id: c.id, kind: k }); }
  for (const x of xs) if (r() < MEET[x.kind] * (hunting ? 1 : x.kind === 'bug' ? 1 : 0.3) * (fireKept ? 0.5 : 1) * night) return x;
  return undefined;
}
import { meet } from './native-uses';
import { noteFirst } from './native-firsts';
export function tried(w: NativeCivilization, p: NativePerson, kind: string, ok: boolean, fed: boolean) {
  const led = ledgerOf(p), s = (led[kind] ??= { n: 0, t0: w.ticks, t1: w.ticks, at: {}, fed: 0, work: 0, ok: 0 }); s.work++; if (ok) s.ok++; if (fed) { s.fed++; tasted(w, p, kind); } s.t1 = w.ticks; if (ok) p.lastKill = kind;
  if (ok && fed && w.descent.radiation.nodes.find(n => n.id === kind)?.niche === 'ingestor') noteFirst(w, p, 'taken', kind);
  meet(w, p, kind);
}
export const quarryOf = (w: NativeCivilization, id: string) => { const t = traitsOf(w, id)?.traits; return { mobility: t?.['mobility'] ?? 0.5, size: t?.['size'] ?? 0.5 }; };

/** Sign (engine posits): what the kinds of a place leave behind as they move and feed there, which lasts a while and is washed out by rain. A kind leaves more where it is commoner, more where the herd is larger, more the faster it moves and the bigger it is. It is not seen where it stands; a hunter reads it, and reads it as well as she senses. */
/** A rival to tracking (switch off by default): go back to the kind that gave you your last kill. Cheap, needs no reading of the ground; spreads more slowly when LEARN < 1. */
export const RIVAL = { on: false, W: 2, /** learning-rate multiplier for every practice while on, so spread is not instant */ LEARN: 0.2 };
/** Places within a site (switch, default off): the herd is not everywhere at the site but in a few patches whose richness holds for a while and is then redrawn. Where a hunter goes is her own choice (tracking reads fresh sign per patch; returning goes back to the patch of her last kill). */
export const PLACES = { on: false, K: 4, /** chance a patch keeps its richness each ecology step */ RHO: 0.9, /** spread of a redrawn patch (log scale) */ SD: 0.8, /** a kill thins its patch */ THIN: 0.04, /** returners go by where anyone at the site last took game (word passed round), not only their own last kill */ SOCIAL: false, /** tracking steers only which patch, not which kind (isolates place information) */ PLACEONLY: false, /** scales the herd term of visibility so rich patches do not saturate it (1 = as before) */ GAIN: 1 };
/** Parasites in the places (engine posits, default off; needs PLACES): each patch carries a load that builds where game is dense (richer patches hold more of the herd, so they are the riskiest: RATE x richness x herd) and where it is used (each kill adds USE), and clears slowly (KEEP kept each step). A kill in a loaded patch sickens the hunter with chance INF x load, costing HARM of health; one who is sickened forgets that patch as the place to go back to (lose-shift, the other half of the win-stay practice). Nothing here tells anyone to avoid loaded patches. */
export const PARA = { on: false, RATE: 0.25, USE: 0.08, KEEP: 0.9, INF: 0.6, HARM: 0.15, /** infections so far (instrument) */ n: 0, /** kills so far in loaded patches (instrument) */ kills: 0 };
export function stepPlaces(seed: number, tick: number, siteId: string, e: { herb: number; pl?: number[]; ps?: number[]; pk?: number[]; pa?: number[] }) {
  const K = PLACES.K, fresh = !e.pl, pl = (e.pl ??= Array.from({ length: K }, () => 1)), ps = (e.ps ??= Array.from({ length: K }, () => 0));
  for (let i = 0; i < K; i++) {
    const u = (hash(`${seed}:pl:${tick}:${siteId}:${i}`) % 10000) / 10000;
    /* the first draw is from the same spread, so a world with persistent patches does not begin flat */ if (fresh || u > PLACES.RHO) { const v = (hash(`${seed}:plv:${tick}:${siteId}:${i}`) % 10000) / 10000 + (hash(`${seed}:plw:${tick}:${siteId}:${i}`) % 10000) / 10000 + (hash(`${seed}:plx:${tick}:${siteId}:${i}`) % 10000) / 10000 - 1.5; pl[i] = Math.exp(PLACES.SD * v * 2); }
    else if (pl[i]! < 1) pl[i] = pl[i]! + 0.02 * (1 - pl[i]!); // a thinned patch slowly recovers
  }
  const m = pl.reduce((a, b) => a + b, 0) / K; for (let i = 0; i < K; i++) pl[i] = Math.round(pl[i]! / m * 1e4) / 1e4;
  if (e.pk) for (let i = 0; i < K; i++) e.pk[i] = Math.round(e.pk[i]! * 0.8 * 1e4) / 1e4;
  for (let i = 0; i < K; i++) ps[i] = Math.round((ps[i]! * 0.7 + pl[i]! * e.herb) * 1e4) / 1e4;
  if (PARA.on) { const pa = (e.pa ??= Array.from({ length: K }, () => 0)); for (let i = 0; i < K; i++) pa[i] = Math.round(Math.min(1, pa[i]! * PARA.KEEP + PARA.RATE * pl[i]! * e.herb) * 1e4) / 1e4; }
}
/** Which patch she hunts: a tracker goes to where the sign is freshest (read with her senses), a returner to where she last took game, otherwise any. */
export function pickPatch(w: NativeCivilization, p: NativePerson, e: { pl?: number[]; ps?: number[]; pk?: number[] }, siteId: string): number {
  const K = PLACES.K, tr = p.skills?.includes('tracking' as never), rt = p.skills?.includes('returning' as never), top = Math.max(1e-9, ...(e.ps ?? [0]));
  const ws = Array.from({ length: K }, (_, i) => {
    const u = (hash(`${w.descent.seed}:pp:${w.ticks}:${p.id}:${i}`) % 10000) / 10000;
    let x = 1; if (tr && e.ps) x *= 0.3 + SIGN.WEIGHT * lean(w, p, 'tracking') * Math.max(0, (e.ps[i]! / top) + (1 - express(w, p, 'sensing')) * (u * 2 - 1) * SIGN.NOISE * 0.5);
    if (rt && PLACES.SOCIAL && e.pk) x *= 1 + RIVAL.W * lean(w, p, 'returning') * (e.pk[i]! / Math.max(1e-9, ...e.pk));
    else if (rt && p.lastPatch && p.lastPatch.site === siteId && p.lastPatch.i === i) x *= 1 + RIVAL.W * lean(w, p, 'returning'); return x; });
  let x = ((hash(`${w.descent.seed}:pq:${w.ticks}:${p.id}`) % 100000) / 100000) * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < K; i++) { x -= ws[i]!; if (x < 0) return i; } return K - 1;
}
/** Whether a reason she holds changes how hard she leans on her practice (switch, default off; the effect is an engine posit): the reason's frame moves her weight on the practice, up for the frame that fits the practice's own account (tracking: the beast leaves a mark = cause; returning: the place keeps it = place) and down for the other. Whether that helps is left to the ecology. */
export const REASONACT = { on: false, A: 0.5, frameOf: undefined as ((w: NativeCivilization, p: NativePerson, k: string) => string | undefined) | undefined };
const rcache = new WeakMap<object, Map<string, string | undefined>>();
export function lean(w: NativeCivilization, p: NativePerson, k: 'tracking' | 'returning'): number {
  if (!REASONACT.on || !REASONACT.frameOf) return 1;
  let m = rcache.get(w); if (!m) { m = new Map(); rcache.set(w, m); }
  const key = `${p.id}:${k}:${w.ticks >> 9}`; let fr = m.get(key); if (!m.has(key)) { fr = REASONACT.frameOf(w, p, k); m.set(key, fr); }
  const fit = k === 'tracking' ? 'cause' : 'place', other = k === 'tracking' ? 'place' : 'cause';
  return fr === fit ? 1 + REASONACT.A : fr === other ? Math.max(0.05, 1 - REASONACT.A) : 1;
}
export const SIGN = { on: false, DECAY: 0.7, WASH: 0.5, NOISE: 1.0, WEIGHT: 3 };
export function emitSign(w: NativeCivilization, siteId: string, e: { herb: number; sign?: Record<string, number> }, rain: number) {
  const ks = kindsAt(w, siteId, 'quarry'), sg = (e.sign ??= {}), decay = Math.max(0.2, SIGN.DECAY - SIGN.WASH * rain);
  for (const k of ks) { const q = quarryOf(w, k), emit = relAbundance(w, siteId, k) * e.herb * (0.3 + q.mobility) * (0.5 + q.size); sg[k] = Math.round(((sg[k] ?? 0) * decay + emit) * 1e4) / 1e4; }
}
/** How much sign of this kind she reads at her place, 0 to 1 against the strongest there, with a misreading that falls as she senses better. */
export function readSign(w: NativeCivilization, p: NativePerson, k: string): number {
  const sg = w.eco?.sites[p.siteId]?.sign; if (!sg) return 0;
  const top = Math.max(1e-9, ...Object.values(sg)), u = (hash(`${w.descent.seed}:sign:${w.ticks}:${p.id}:${k}`) % 10000) / 10000;
  return Math.max(0, Math.min(1.5, (sg[k] ?? 0) / top + (1 - express(w, p, 'sensing')) * (u * 2 - 1) * SIGN.NOISE * 0.5));
}

/** How well she has done at the hunt over her life, from her own record of the beasts she has gone after (smoothed). */
export function huntRate(p: NativePerson): number {
  let ok = 0, work = 0; for (const [k, s] of Object.entries(p.ledger ?? {})) if (k.startsWith('life:')) { ok += s.ok; work += s.work; } return (ok + 1) / (work + 3);
}
