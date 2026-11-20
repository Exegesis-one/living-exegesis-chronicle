// Works: what a people make, who comes to make it, and where. Nothing is a recipe. The world's own four base tools (descent.tools: a container, a probe, an edge, an interlacing) set how far each
// quality can go here (hold, reach, edge, bind: a world whose edge is weak never has fine blades); the materials at a place set how much of that is reachable; the pressures of a place (foul water,
// thin plants, game, what hunts, poor shelter) set what is wanted. A maker copies the best-fitting piece she knows of and varies it, so designs ratchet where they pay and drift apart between
// places; pieces wear out and are not kept past their use. What a person does again and again becomes what she is known for (an occupation is the leading share of her recent acts), and the
// return on what she is good at, with a good piece in hand, pulls her further that way. Where several makers keep at one want in one place, a workshop stands; where a following and its records
// gather, a hall. The wants' demand on each quality and the materials' qualities are engine posits (stated), bounded; the rest is read off the world.
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { express, lean, disposition, lineageGenome, LOCI, type Locus } from './native-temperament';
import { mapOf } from './native-map';
import { materialsAt, homeOf, raiseCivic } from './native-shelter';
import { usedAt, qualityOfToken } from './native-uses';

export const WANT = { on: false, DRIFT: 0.004, CONFORM: 0.02, STAY: 0.95, CROWD: 0.6, TIME: 0.92 };
export const WORKS = { on: false, MAKE: 0.05, MUT: 0.14, WEAR: 0.012, DECAY: 0.996, ADULT: 600, WORKSHOP: 6, SPREAD: 0.3 };
export type Trait = 'hold' | 'reach' | 'edge' | 'bind';
export type Need = 'draw' | 'gather' | 'hunt' | 'prepare' | 'mend' | 'ward';
const TRAITS: Trait[] = ['hold', 'reach', 'edge', 'bind'], NEEDS: Need[] = ['draw', 'gather', 'hunt', 'prepare', 'mend', 'ward'];
const PROC: Record<Trait, string> = { hold: 'container', reach: 'probe', edge: 'separating', bind: 'interlaced' };
const PARTS: Record<Trait, string[]> = { hold: ['envelope', 'compartment'], reach: ['axis', 'tether'], edge: ['axis', 'aperture'], bind: ['matrix', 'tether'] };
// What each want asks of a thing (posit).
const DEMAND: Record<Need, Partial<Record<Trait, number>>> = { draw: { hold: 1 }, gather: { reach: 0.5, hold: 0.5 }, hunt: { reach: 0.6, edge: 0.4 }, prepare: { edge: 0.7, hold: 0.3 }, mend: { bind: 0.7, edge: 0.3 }, ward: { reach: 0.5, edge: 0.5 } };
// What each material gives each quality (posit).
const MAT: Record<string, Record<Trait, number>> = { stone: { hold: 0.3, reach: 0.3, edge: 1, bind: 0.1 }, wood: { hold: 0.5, reach: 1, edge: 0.4, bind: 0.4 }, thatch: { hold: 0.6, reach: 0.2, edge: 0.1, bind: 1 }, fibre: { hold: 0.5, reach: 0.3, edge: 0.1, bind: 1 }, clay: { hold: 1, reach: 0.1, edge: 0.2, bind: 0.2 }, brush: { hold: 0.3, reach: 0.6, edge: 0.2, bind: 0.5 } };

export interface Artifact { id: string; siteId: string; maker: string; tick: number; need: Need; material: string; traits: Record<Trait, number>; of?: string; uses: number; worn: number; holder?: string }
export interface Place { id: string; siteId: string; purpose: Need | 'hall'; since: number; by: string[]; homeId?: string }
export interface Works { artifacts: Artifact[]; places: Place[]; seq: number; best: Record<string, number> }
export const cloneWorks = (x: Works | undefined): Works | undefined => x && { seq: x.seq, best: { ...x.best }, artifacts: x.artifacts.map(a => ({ ...a, traits: { ...a.traits } })), places: x.places.map(p => ({ ...p, by: [...p.by] })) };
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x));

/** The world's ceiling on each quality: its own tool of that kind. */
export const capOf = (w: NativeCivilization): Record<Trait, number> => Object.fromEntries(TRAITS.map(t => [t, c01(w.descent.tools.find(x => x.process.includes(PROC[t]))?.values['yield'] ?? 0)])) as Record<Trait, number>;
export const fitOf = (a: { traits: Record<Trait, number> }, need: Need) => { const d = DEMAND[need]; let s = 0, t = 0; for (const k of TRAITS) { const q = d[k] ?? 0; s += q * a.traits[k]; t += q; } return t ? s / t : 0; };

// A maker's own hand: which quality her pieces lean to follows what she is (posit).
const BIAS: Record<Trait, Locus> = { hold: 'memory', reach: 'mobility', edge: 'manipulation', bind: 'cohesion' };

// ---- wants: what a person is drawn to, from the setting and from what she is ----
/** What the setting presses on the people who grow up in it, each -1..1 (posit): thin plants press harvest and ingestion, game presses mobility, what hunts presses cohesion and sensing, hard times press memory and flexibility, rich materials press manipulation. */
export function settingPull(w: NativeCivilization, siteId: string, nmat: number): Partial<Record<Locus, number>> {
  const e = w.eco?.sites[siteId]; if (!e) return {}; const hard = c01(e.pain / 3), cl = (x: number) => Math.max(-1, Math.min(1, x));
  return { harvest: cl(0.5 - e.plants), ingestion: cl(0.5 * (0.5 - e.plants)), mobility: cl(e.herb - 0.3), cohesion: cl(2 * (e.pred - 0.1)), sensing: cl(2 * (e.pred - 0.1)), memory: cl(hard * 2 - 0.2), flexibility: cl(hard * 2 - 0.4), manipulation: cl((nmat - 3) / 3) };
}
/** What each pursuit draws on in a person (posit). */
const DRIVE: Record<string, [Locus, Locus]> = { gather: ['harvest', 'ingestion'], hunt: ['mobility', 'sensing'], 'make:draw': ['manipulation', 'ingestion'], 'make:gather': ['manipulation', 'harvest'], 'make:hunt': ['manipulation', 'mobility'], 'make:prepare': ['manipulation', 'ingestion'], 'make:mend': ['manipulation', 'cohesion'], 'make:ward': ['manipulation', 'sensing'], keep: ['memory', 'cohesion'], build: ['manipulation', 'cohesion'] };
export const drivesOf = (w: NativeCivilization, p: NativePerson, a: string) => { const d = DRIVE[a]; return d ? (express(w, p, d[0]) + express(w, p, d[1])) / 2 : 0.5; };
function stepWants(w: NativeCivilization, tick: number, bySite: Map<string, NativePerson[]>, m: ReturnType<typeof mapOf>) {
  const seed = w.descent.seed, gen = lineageGenome(w), counts = new Map<string, number>();
  for (const [siteId, here] of bySite) {
    const site = m.sites.find(s => s.id === siteId), mats = site ? materialsAt(m, site.tx, site.ty) : [], pull = settingPull(w, siteId, mats.length), press = pressures(w, siteId, here);
    // The setting leans on how each person is, the young most; and each leans toward those she lives among, so a place comes to have a character and places part from each other.
    const mean: Record<string, number> = {}; for (const l of LOCI) mean[l] = here.reduce((t, p) => t + disposition(p, l), 0) / Math.max(1, here.length);
    for (const p of here) for (const l of LOCI) { const a = (pull[l] ?? 0) * WANT.DRIFT + WANT.CONFORM * ((mean[l] ?? 0) - disposition(p, l)) * 0.2; if (a) lean(w, p, l, a); }
    // What she turns to this season: how much the place wants it, how much she is drawn to it, what she has made of it, less the crowd already at it.
    const keepWant = c01((w.codex ?? []).filter(t => t.siteId === siteId).length / (4 * Math.max(1, here.length))), want: Record<string, number> = { gather: press.gather, hunt: press.hunt, keep: keepWant, build: press.mend };
    for (const n of NEEDS) want[`make:${n}`] = press[n] * 0.8;
    const adults = here.filter(p => tick - (p.bornAt ?? 0) >= WORKS.ADULT).sort((a, b) => (a.id < b.id ? -1 : 1)), at = new Map<string, number>();
    for (const p of adults) {
      if (p.pursuit && u(seed, 'stay', p.id, tick) < WANT.STAY) { at.set(p.pursuit, (at.get(p.pursuit) ?? 0) + 1); continue; }
      const util = Object.keys(want).map(a => ({ a, v: (want[a] ?? 0) * (0.3 + drivesOf(w, p, a)) ** 2 * (1 + 2 * share(p, a)) / (1 + WANT.CROWD * (at.get(a) ?? 0)) }));
      const tot = util.reduce((t, x) => t + x.v, 0); if (tot <= 0) continue; let r = u(seed, 'pur', p.id, tick) * tot, pick = util[0]!.a; for (const x of util) { r -= x.v; if (r <= 0) { pick = x.a; break; } }
      p.pursuit = pick; at.set(pick, (at.get(pick) ?? 0) + 1); noteAct(p, pick, 3);
    }
    for (const [k, v] of at) counts.set(k, (counts.get(k) ?? 0) + v);
  }
  return counts;
}

// ---- acts and occupations ----
export const ACT = { last: '' };
export function noteAct(p: NativePerson, kind: string, n = 1) { (p.work ??= {})[kind] = (p.work[kind] ?? 0) + n; ACT.last = kind; }
const share = (p: NativePerson, k: string) => { const w = p.work; if (!w) return 0; let t = 0; for (const v of Object.values(w)) t += v; return t > 3 ? (w[k] ?? 0) / t : 0; };
/** What she is known for: the leading share of her recent acts, if it leads clearly. */
export function occupationOf(p: NativePerson): string { const w = p.work; if (!w) return 'general'; let t = 0, top = '', tv = 0; for (const [k, v] of Object.entries(w)) { t += v; if (v > tv) { tv = v; top = k; } } return t >= 6 && tv / t >= 0.35 ? top : 'general'; }
/** Which way the work of getting food leans for her (hunting against gathering), from what she has been doing. */
export const leanHunt = (w: NativeCivilization, p: NativePerson) => WORKS.on ? (p.pursuit === 'hunt' ? 0.3 : p.pursuit === 'gather' ? -0.2 : 0) + 0.5 * Math.max(-0.5, Math.min(0.5, share(p, 'hunt') - share(p, 'gather'))) + 0.2 * (bestFor(w, p, 'hunt') - bestFor(w, p, 'gather')) : 0;

// ---- holding and using ----
const mine = (w: NativeCivilization, p: NativePerson, need: Need) => (w.works?.artifacts ?? []).filter(a => a.need === need && a.worn < 1 && (a.holder === p.id || (a.holder && a.siteId === p.siteId && (p.parentIds?.includes(a.holder) || w.people.find(q => q.id === a.holder)?.parentIds?.includes(p.id) || (p.home && w.people.find(q => q.id === a.holder)?.home === p.home)))));
export function bestFor(w: NativeCivilization, p: NativePerson, need: Need): number { let b = 0; for (const a of mine(w, p, need)) b = Math.max(b, fitOf(a, need)); return b; }
/** Using it: the return it gives, and a little wear. */
export function useFor(w: NativeCivilization, p: NativePerson, need: Need): number {
  if (!WORKS.on) return 0; let best: Artifact | undefined, bf = 0; for (const a of mine(w, p, need)) { const f = fitOf(a, need); if (f > bf) { bf = f; best = a; } }
  if (best) { best.uses++; best.worn += WORKS.WEAR / (0.3 + (best.traits.hold + best.traits.bind) / 2); if (best.worn >= 1) delete best.holder; }
  return bf;
}

// ---- the want of a place ----
export function pressures(w: NativeCivilization, siteId: string, here: NativePerson[]): Record<Need, number> {
  const e = w.eco?.sites[siteId]; if (!e) return { draw: 0, gather: 0, hunt: 0, prepare: 0, mend: 0, ward: 0 };
  const poor = here.length ? here.reduce((t, p) => t + (1 - (homeOf(w, p)?.quality ?? 0.2)), 0) / here.length : 0;
  return { draw: c01(Math.max(e.dirt, 0.6 - 2 * e.surface)), gather: c01(here.length / (5 + 20 * e.plants) + 0.2 * (1 - e.plants)), hunt: e.herb > 0.04 ? c01(0.3 + e.herb) : 0, prepare: c01(0.25 + 0.4 * e.plants), mend: c01(poor), ward: c01(2 * e.pred + 0.1) };
}

export function stepWorks(w: NativeCivilization, tick: number) {
  if (!WORKS.on || !w.eco) return;
  const seed = w.descent.seed, ws = (w.works ??= { artifacts: [], places: [], seq: 0, best: {} }), cap = capOf(w), m = mapOf(w);
  const alive = w.people.filter(p => p.diedAt === undefined), live = new Set(alive.map(p => p.id));
  for (const p of alive) if (p.work) for (const k of Object.keys(p.work)) { p.work[k] = p.work[k]! * WORKS.DECAY; if (p.work[k]! < 0.05) delete p.work[k]; }
  // Pieces pass to kin when their holder dies, or lie with the place; the worn-out are dropped.
  for (const a of ws.artifacts) if (a.holder && !live.has(a.holder)) { const heir = alive.find(p => p.siteId === a.siteId && (p.parentIds?.includes(a.holder!) )); if (heir) a.holder = heir.id; else delete a.holder; }
  ws.artifacts = ws.artifacts.filter(a => a.worn < 1 || a.tick > tick - 400);
  const bySite = new Map<string, NativePerson[]>(); for (const p of alive) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  if (WANT.on) stepWants(w, tick, bySite, m);
  for (const [siteId, here] of bySite) {
    const site = m.sites.find(s => s.id === siteId), adults = here.filter(p => tick - (p.bornAt ?? 0) >= WORKS.ADULT); if (!site || !adults.length) continue;
    const press = pressures(w, siteId, here), mats = [...materialsAt(m, site.tx, site.ty), ...usedAt(w, siteId).map(x => x.token)]; if (!mats.length) continue;
    const qOf = (x: string) => MAT[x] ?? qualityOfToken(x, w, siteId) ?? MAT['brush']!;
    for (const need of NEEDS) {
      const pr = press[need]; if (pr < 0.15) continue;
      const held = ws.artifacts.filter(a => a.need === need && a.siteId === siteId && a.worn < 1 && a.holder).length;
      if (u(seed, 'mk', `${siteId}:${need}`, tick) >= WORKS.MAKE * pr * Math.min(3, adults.length) / (1 + held / Math.max(2, here.length))) continue;
      const maker = adults.map(p => ({ p, v: 0.15 + express(w, p, 'manipulation') + 2 * share(p, `make:${need}`) + 0.5 * share(p, need) + (p.pursuit === `make:${need}` ? 3 : 0) })).sort((a, b) => b.v - a.v || (a.p.id < b.p.id ? -1 : 1))[Math.floor(u(seed, 'who', `${siteId}:${need}`, tick) * 2)] ?? undefined; if (!maker) continue;
      const mat = mats.map(x => ({ x, f: TRAITS.reduce((t, k) => t + (DEMAND[need][k] ?? 0) * (qOf(x)[k] ?? 0), 0) })).sort((a, b) => b.f - a.f)[0]!.x, mq = qOf(mat), skill = express(w, maker.p, 'manipulation');
      // The model: the best-fitting piece of this want she knows of (here, or sometimes from elsewhere), weighted by how much it has been used.
      const pool = ws.artifacts.filter(a => a.need === need && a.worn < 1 && (a.siteId === siteId || u(seed, 'far', a.id, tick) < WORKS.SPREAD));
      const model = pool.map(a => ({ a, v: fitOf(a, need) ** 2 * (1 + Math.log1p(a.uses)) })).sort((x, y) => y.v - x.v)[0]?.a;
      const traits = {} as Record<Trait, number>, budget = 1.1 + 1.2 * skill;
      for (const k of TRAITS) { const ceil = cap[k] * (0.5 + 0.5 * mq[k]), base = ceil * (0.35 + 0.4 * skill), prev = model ? model.traits[k] : base;
        traits[k] = Math.max(0, Math.min(ceil, prev + WORKS.MUT * (u(seed, 'mut', `${siteId}:${need}:${k}`, tick) - 0.5) * 2 * (0.5 + skill) + 0.1 * (base - prev) + (WANT.on ? 0.08 * (express(w, maker.p, BIAS[k]) - 0.5) : 0))); }
      const sum = TRAITS.reduce((t, k) => t + traits[k], 0); if (sum > budget) for (const k of TRAITS) traits[k] *= budget / sum;
      const art: Artifact = { id: `artifact:${++ws.seq}`, siteId, maker: maker.p.id, tick, need, material: mat, traits, ...(model ? { of: model.id } : {}), uses: 0, worn: 0, holder: maker.p.id };
      ws.artifacts.push(art); noteAct(maker.p, `make:${need}`, 4);
      const f = fitOf(art, need), key = `${siteId}:${need}`, prev = ws.best[key] ?? -1;
      if (f > prev + 0.08) { ws.best[key] = f; w.records.push({ id: `${art.id}`, parents: [maker.p.id, ...(model ? [model.id] : [])], step: tick, domain: 'usage', process: model ? `a ${need} piece bettered` : `a ${need} piece first made`, parts: [...new Set(TRAITS.filter(k => (DEMAND[need][k] ?? 0) > 0.3).flatMap(k => PARTS[k]))] as never[],
        values: { fit: +f.toFixed(3), ...Object.fromEntries(TRAITS.map(k => [k, +traits[k].toFixed(2)])) }, reason: `${maker.p.name} made it of ${/^[a-z]+:/.test(mat) ? `${mat.split(':')[0]} from ${mat.split(':').slice(1).join(':')}` : mat} for ${need === 'draw' ? 'the water' : need === 'gather' ? 'gathering' : need === 'hunt' ? 'the hunt' : need === 'prepare' ? 'the food' : need === 'mend' ? 'the shelter' : 'what hunts'}${model ? ' from the best she had seen, and it served better' : ''}.` }); }
      // Where several keep at one want, a place for it.
      const made = ws.artifacts.filter(a => a.need === need && a.siteId === siteId), makers = [...new Set(made.map(a => a.maker))].filter(id => live.has(id));
      if (made.length >= WORKS.WORKSHOP && makers.length >= 2 && !ws.places.some(q => q.siteId === siteId && q.purpose === need)) {
        const home = homeOf(w, maker.p), pl: Place = { id: `place:${siteId}:${need}`, siteId, purpose: need, since: tick, by: makers, ...(home ? { homeId: home.id } : {}) }; ws.places.push(pl);
        if (!raiseCivic(w, 'workshop', siteId, need, makers, tick) && home) home.features.push(`work:${need}`);
        w.records.push({ id: pl.id, parents: makers, step: tick, domain: 'usage', process: `a place for ${need} work`, parts: ['compartment', 'tether'], values: { makers: makers.length, made: made.length }, reason: `${makers.length} of them kept at the same work, and it came to have a place.` }); }
    }
    // A hall: where a following and the records of its tales are kept.
    const fo = (w.followings ?? []).find(f => f.siteId === siteId && f.until === undefined && Object.keys(f.followers).length >= 4);
    if (fo && (w.keeps ?? []).some(k => k.siteId === siteId) && !ws.places.some(q => q.siteId === siteId && q.purpose === 'hall')) {
      const lead = alive.find(p => p.id === fo.leader), home = lead ? homeOf(w, lead) : undefined, pl: Place = { id: `place:${siteId}:hall`, siteId, purpose: 'hall', since: tick, by: Object.keys(fo.followers), ...(home ? { homeId: home.id } : {}) }; ws.places.push(pl);
      if (!raiseCivic(w, 'hall', siteId, 'hall', Object.keys(fo.followers), tick) && home) home.features.push('work:hall');
      w.records.push({ id: pl.id, parents: [fo.leader], step: tick, domain: 'usage', process: 'a place to gather under one who is followed', parts: ['compartment', 'tether'], values: { followers: Object.keys(fo.followers).length }, reason: `those who stood behind ${lead?.name ?? 'her'} met where the records were kept, and the place came to be known for it.` }); }
    if (fo) { const lead = alive.find(p => p.id === fo.leader); if (lead) noteAct(lead, 'lead', 0.5); }
  }
}
export function worksReport(w: NativeCivilization) {
  const alive = w.people.filter(p => p.diedAt === undefined), occ: Record<string, number> = {}; for (const p of alive) { const o = occupationOf(p); occ[o] = (occ[o] ?? 0) + 1; }
  const ws = w.works, by: Record<string, number> = {}; for (const a of ws?.artifacts ?? []) if (a.worn < 1) by[a.need] = (by[a.need] ?? 0) + 1;
  const fits: Record<string, number> = {}; for (const n of NEEDS) { const xs = (ws?.artifacts ?? []).filter(a => a.need === n && a.worn < 1).map(a => fitOf(a, n)); if (xs.length) fits[n] = +Math.max(...xs).toFixed(2); }
  return { occupations: occ, specialists: alive.filter(p => occupationOf(p) !== 'general').length, people: alive.length, pieces: by, bestFit: fits, made: ws?.seq ?? 0, places: (ws?.places ?? []).map(p => `${p.siteId}:${p.purpose}`), lineageDepth: Math.max(0, ...(ws?.artifacts ?? []).map(a => { let d = 0, x: Artifact | undefined = a; const m = new Map((ws?.artifacts ?? []).map(y => [y.id, y])); while (x?.of && d < 200) { x = m.get(x.of); d++; } return d; })) };
}
