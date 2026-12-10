// Water, plants, animals and how the people get their living from them. Nothing here is a recipe: each site
// carries a water balance (rain by season from hydrology.ts, soil, standing water, runoff to the next site down,
// contamination carried downstream), and a food web whose room for plants, grazers and hunters comes from the
// lineages near the site's own ecology in the descent tree. People gather, hunt, drink, fall ill and go thirsty
// against that state, and what they do about it is devised from recorded pain and the tools they already have,
// then spreads by working alongside someone who knows it, by visiting, and by being told (native-codex.ts lore). A
// practice is know-how held by people (`skills`): where nobody living at a site still knows it, it lies idle. Rates are bounded engine hypotheses, not calibrated ecology.
// Draws come from their own hash stream, so the contact history this listens to keeps its order.
import { earthActive, earthUnit } from './native-earth';
import { hash } from './library';
import { weatherAt } from './hydrology';
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { express } from './native-temperament';
import { noteLife } from './native-power';
import { deed } from './native-grievance';
import { touch, SAL_FIRST } from './native-memory';
import { guardOf } from './native-expect';
import { stepShelter, nightLeft } from './native-shelter';
import { stepAppearance } from './native-appearance';
import { stepBrevity } from './native-brevity';
import { stepCounting } from './native-counting';
import { stepSplits } from './native-naming';
import { stepKeeps } from './native-keeps';
import { stepPolity } from './native-polity';
import { stepDeeds } from './native-deeds';
import { stepNorms } from './native-norms';
import { stepTribute } from './native-acclaim';
import { stepRaid } from './native-raid';
import { stepArbiter } from './native-arbiter';
import { stepSlots } from './native-slots';
import { stepTalk } from './native-talk';
import { stepShowing, noteSighting } from './native-showing';
import { stepMortality } from './native-mortality';
import { STALK, stalkGuard, stalkResult } from './native-stalking';
import { stepJoy, JOY, joyDone } from './native-joy';
import { ARMS, wardOf, stepArms } from './native-arms';
import { stepEdges } from './native-edges';
import { WATCH, watchGuard, watchResult, stepWatch, vigOf } from './native-vigilance';
import { stepDays } from './native-days';
import { stepGreed } from './native-greed';
import { stepFeast } from './native-feast';
import { stepLore } from './native-lore';
import { stepCalling } from './native-calling';
import { stepDevelop } from './native-develop';
import { stepTemper } from './native-temper';
import { stepPersona } from './native-persona';
import { stepSwitch } from './native-switch';
import { stepAttune } from './native-attune';
import { stepTraits } from './native-traits';
import { stepTechnique } from './native-technique';
import { stepScheming } from './native-scheme';
import { stepFilm } from './native-film';
import { stepNurture } from './native-nurture';
import { stepSituations } from './native-situations';
import { stepTales } from './native-tales';
import { stepRatchet } from './native-ratchet';
import { stepStudy } from './native-study';
import { stepRegard } from './native-regard';
import { stepFish, fishTry, noteReturn } from './native-fishing';
import { stepDread } from './native-dread';
import { stepFixations } from './native-fixation';
import { stepImprints } from './native-concepts';
import { stepNativeReasons } from './native-reasons';
import { stepUses } from './native-uses';
import { stepWorks, noteAct, leanHunt, useFor, WORKS, WANT, ACT } from './native-works';
import { nativePhilosophy } from './native-philosophy';
import { FLORA, HERB, FEED, stepFlora, siteSupply } from './native-flora';
import { rideableAt } from './native-foraging';
import { prepare, PREP, qualityOf } from './native-preparation';
HERB.quality = (w, id) => qualityOf(w, id);
import { regimeMul, stepRegime } from './native-regime';
import { stepStock } from './native-stock';
import { feel, findPull, chooseKind, relieve, stepFelt } from './native-felt';
import { stepIntent } from './native-intent';
import { TECH, PAYOFF, kitOf, kitAgainst, noteHunt, noteGather } from './native-technique';
import { KINDS, plantClass, gameClass } from './native-kinds';
import { FORAGE, huntRate, kindsAt, SIGN, RIVAL, PLACES, PARA, stepPlaces, pickPatch, lean, emitSign, relAbundance, pickTarget, tried, quarryOf, catchFactor, riskFactor, threatMet, HARM } from './native-foraging';
import { harmed } from './native-attribution';
import { demandPull } from './native-taste';
import { noteThing } from './native-things';
import { noteLearnt, passOn, type LearntHow } from './native-craft';
import { noteFirst } from './native-firsts';
import { noteEncounter, gatherWhy } from './native-encounters';

export type AccessKind = 'fetch upstream' | 'seep' | 'vessel' | 'filter' | 'well' | 'channel' | 'tending' | 'herding' | 'fire' | 'carry' | 'float' | 'ride' | 'tracking' | 'returning' | 'trapping' | 'driving';
export interface Access { kind: AccessKind; tick: number; by: string; parents: string[]; /** Gain measured when the practice was tried (PRACTICE.found only). */ mag?: number }
export interface SiteEco {
  elev: number; soil: number; surface: number; dirt: number; plants: number; herb: number; pred: number;
  kp: number; kh: number; kq: number; /** Fish in the water here, as a share of what it could carry (native-fishing.ts). */ fishk?: Record<string, number>; seeds: number; pain: number; gathered: number; hunted: number; access: Access[];
  /** Food set down at this place (native-stock.ts). */
  pile?: number;
  /** How far each kind here has been taken down by recent gathering or hunting (0 untouched); it recovers between ecology steps. */
  depl?: Record<string, number>;
  /** What the kinds here have left of their passing (native-foraging.ts), per kind. */
  sign?: Record<string, number>;
  /** Richness of each patch of the site (mean 1) and the sign each has left (native-foraging.ts, PLACES). */
  pl?: number[]; ps?: number[]; pk?: number[]; /** parasite load of each patch (native-foraging.ts, PARA) */ pa?: number[];
  /** Wildfires seen here (set by dry, hot, fuel-rich weather) and when the last one was. */
  fires?: number; lastFire?: number;
  /** What has been tended here, per kind: meals taken (effort) and meals that sickened (harm). What people go on gathering and what hurts them select the local variety (organism-population.ts). */
  tend?: Record<string, { e: number; h: number }>;
}
export function tendNote(e: SiteEco, kind: string, sick: boolean) { const t = ((e.tend ??= {})[kind] ??= { e: 0, h: 0 }); t.e++; if (sick) t.h++; }
export interface Ecology { skilled?: true; tick: number; sites: Record<string, SiteEco>; stats: { thirst: number; ill: number; gathers: number; hunts: number; hurts: number; hungry: number } }

/** Steps between ecology updates (one spell of weather). */
export const ECO_STEP = 40;
const RAIN: Record<string, number> = { fair: 0, mist: 0.05, drizzle: 0.15, rain: 0.4, gale: 0.1, frost: 0, snow: 0.2 };
const WET: Record<string, number> = { 'aqueous-rapid': 0.7, ammoniacal: 0.5, 'viscous-hydrocarbon': 0.35, 'vapor-sparse': 0.2 };
/** Illness per drink at a given quality, thirst when no water is to be had, hurt on a failed hunt (engine posits). */
/** Development-time: when set, every hunt logs what bore on its odds. */
export const TRACE: { rows?: Record<string, number | string | boolean>[] } = {};
export const ILL_RATE = 0.03, THIRST_HURT = 0.04, HUNT_HURT = 0.18;
const unit = (seed: number, tag: string) => (hash(`${seed}:${tag}`) % 10000) / 10000;
const c01 = (x: number, hi = 1) => Math.max(0, Math.min(hi, x));
const r4 = (x: number) => Math.round(x * 1e4) / 1e4;

const TREE = new WeakMap<object, { byId: Map<string, any>; kids: Map<string, string[]> }>();
function tree(w: NativeCivilization) {
  const key = w.descent.radiation; let t = TREE.get(key);
  if (!t) { const byId = new Map<string, any>(), kids = new Map<string, string[]>(); for (const n of key.nodes) { byId.set(n.id, n); for (const pa of n.parents ?? []) { const a = kids.get(pa) ?? []; a.push(n.id); kids.set(pa, a); } } t = { byId, kids }; TREE.set(key, t); }
  return t;
}
/** What lives near a site's lineage: producers, grazers and hunters, weighted by population, and how many producers make seed or store. */
export function biotaOf(w: NativeCivilization, ecologyId: string) {
  const { byId, kids } = tree(w), seen = new Set<string>([ecologyId]);
  let layer = [ecologyId];
  for (let d = 0; d < 5; d++) { const next: string[] = []; for (const id of layer) { for (const pa of byId.get(id)?.parents ?? []) if (!seen.has(pa)) { seen.add(pa); next.push(pa); } for (const k of kids.get(id) ?? []) if (!seen.has(k)) { seen.add(k); next.push(k); } } layer = next; }
  let prod = 0, graze = 0, hunt = 0, seed = 0, tot = 0;
  for (const id of seen) {
    const n = byId.get(id); if (!n || !(n.population > 0)) continue;
    const t = n.traits ?? {}, wgt = Math.log1p(n.population); tot += wgt;
    const mob = t.mobility ?? 0, ing = t.ingestion ?? 0, har = t.harvest ?? 0, size = t.size ?? 0, man = t.manipulation ?? 0;
    if (har >= ing * 1.2 && mob < 0.3) { prod += wgt; if ((n.parts ?? []).some((p: string) => p === 'store' || p === 'bud')) seed += wgt; }
    else if (ing > har && size >= 0.5 && (mob >= 0.5 || man >= 0.3)) hunt += wgt;
    else if (ing > 0.1) graze += wgt;
  }
  if (tot <= 0) return { prod: 1 / 3, graze: 1 / 3, hunt: 1 / 3, seed: 0 };
  return { prod: prod / tot, graze: graze / tot, hunt: hunt / tot, seed: prod > 0 ? seed / prod : 0 };
}

function elevOf(w: NativeCivilization, s: { x: number; y: number; id: string }) {
  if (earthActive()) return c01(earthUnit((s.x - 60) / 880, (s.y - 60) / 580)); // real ground, when a section of the Earth is loaded (native-earth.ts)
  const sd = w.descent.seed, a = unit(sd, 'elev:a') * 6.28, b = unit(sd, 'elev:b') * 6.28;
  return c01(0.5 + 0.3 * Math.sin(s.x * 0.021 + a) + 0.2 * Math.sin(s.y * 0.027 + b) + (unit(sd, `elev:${s.id}`) - 0.5) * 0.12);
}
const wetnessOf = (w: NativeCivilization) => (WET[w.descent.pav.fluidMedium] ?? 0.4) + 0.15 * (unit(w.descent.seed, 'wet') - 0.5);
/** The site that this one drains into: the nearest lower site. */
export function downSite(w: NativeCivilization, id: string): string | undefined {
  const e = w.eco?.sites; const me = w.sites.find(s => s.id === id); if (!e || !me || !e[id]) return undefined;
  return w.sites.filter(s => s.id !== id && e[s.id] && e[s.id]!.elev < e[id]!.elev - 0.03).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]?.id;
}
const upSites = (w: NativeCivilization, id: string) => w.sites.filter(s => s.id !== id && downSite(w, s.id) === id).map(s => s.id);
/** Switch for experiments: with `skills` off a practice belongs to its site and works whether or not anyone knows it. */
export const flags = { skills: true };
export const skillRef = (k: AccessKind) => `skill:${k}`;
export const travelFactor = (w: NativeCivilization, p: NativePerson) => 1 + effectSum(w, p.siteId, 'travel', p);
export const holds = (p: NativePerson, k: AccessKind) => !!p.skills?.includes(k);
export function learnSkill(w: NativeCivilization, p: NativePerson, k: AccessKind, how?: LearntHow, from?: string): boolean {
  if (holds(p, k)) return false; p.skills = [...(p.skills ?? []), k]; touch(w, p, skillRef(k), SAL_FIRST); if (how) noteLearnt(p, k, w.ticks, how, from); return true;
}
export const knowers = (w: NativeCivilization, siteId: string, k: AccessKind) => w.people.filter(p => p.diedAt === undefined && p.siteId === siteId && holds(p, k));
/** The practice has been devised at this site and someone living there still knows how. */
export const hasAccess = (w: NativeCivilization, siteId: string, k: AccessKind) => !!w.eco?.sites[siteId]?.access.some(a => a.kind === k) && (!flags.skills || knowers(w, siteId, k).length > 0);
/** Devised but nobody living at the site knows how: it lies idle until someone is shown it again. */
export const idle = (w: NativeCivilization, siteId: string) => (w.eco?.sites[siteId]?.access ?? []).filter(a => !hasAccess(w, siteId, a.kind)).map(a => a.kind);

/** The water, plants and animals a settlement starts with, from the lineages near its own ecology. */
function siteEco(w: NativeCivilization, s: NativeCivilization['sites'][number]): SiteEco {
  const b = biotaOf(w, s.ecologyId), elev = elevOf(w, s);
  const kp = c01(0.25 + 1.2 * b.prod, 1), kh = c01(0.15 + 1.4 * b.graze, 1), kq = c01(0.1 + 1.2 * b.hunt, 0.8);
  return { elev: r4(elev), soil: 0.4, surface: 0.3, dirt: 0.1, plants: r4(0.5 * kp), herb: r4(0.3 * kh), pred: r4(0.15 * kq), kp: r4(kp), kh: r4(kh), kq: r4(kq), seeds: r4(b.seed), pain: 0, gathered: 0, hunted: 0, access: [] };
}
function begin(w: NativeCivilization): Ecology {
  const sites: Record<string, SiteEco> = {};
  for (const s of w.sites) sites[s.id] = siteEco(w, s);
  return { tick: 0, sites, stats: { thirst: 0, ill: 0, gathers: 0, hunts: 0, hurts: 0, hungry: 0 } };
}
export function cloneEco(e: Ecology | undefined): Ecology | undefined {
  if (!e) return undefined;
  return { ...(e.skilled ? { skilled: true as const } : {}), tick: e.tick, stats: { ...e.stats }, sites: Object.fromEntries(Object.entries(e.sites).map(([k, v]) => [k, { ...v, ...(v.sign ? { sign: { ...v.sign } } : {}), ...(v.pl ? { pl: [...v.pl] } : {}), ...(v.pa ? { pa: [...v.pa] } : {}), ...(v.ps ? { ps: [...v.ps] } : {}), ...(v.pk ? { pk: [...v.pk] } : {}), ...(v.tend ? { tend: Object.fromEntries(Object.entries(v.tend).map(([a, b]) => [a, { ...b }])) } : {}), access: v.access.map(a => ({ ...a, parents: [...a.parents] })) }])) };
}

/** Advance rain, soil, runoff, contamination and the food web to the present tick, one spell at a time. */
export function stepEcology(w: NativeCivilization) {
  w.eco ??= begin(w);
  if (!w.eco.skilled) { // a world grown before know-how was held by people: whoever devised a practice (or, failing that, those who live there) knows it
    w.eco.skilled = true;
    for (const [id, e] of Object.entries(w.eco.sites)) for (const a of e.access) { const by = w.people.find(p => p.id === a.by && p.diedAt === undefined && p.siteId === id); for (const q of by ? [by] : w.people.filter(p => p.diedAt === undefined && p.siteId === id)) learnSkill(w, q, a.kind); }
  }
  const eco = w.eco, seed = w.descent.seed, wet = wetnessOf(w);
  while (w.ticks - eco.tick >= ECO_STEP) {
    eco.tick += ECO_STEP;
    for (const s of w.sites) if (!eco.sites[s.id]) eco.sites[s.id] = siteEco(w, s); // a settlement that budded off later has its own water, plants and animals too
    if (FLORA.on) stepFlora(w, eco.tick);
    stepShelter(w, eco.tick); stepTechnique(w, eco.tick); stepScheming(w, eco.tick); stepArms(w, eco.tick); stepEdges(w, eco.tick); stepFilm(w, eco.tick); stepJoy(w, eco.tick); stepRegard(w, eco.tick); stepFish(w, eco.tick); stepAppearance(w, eco.tick); stepCounting(w, eco.tick); stepSplits(w, eco.tick); stepNurture(w, eco.tick); stepSituations(w, eco.tick); stepTales(w, eco.tick); stepStudy(w, eco.tick); stepFelt(w, eco.tick); stepIntent(w, eco.tick); stepRegime(w, eco.tick); stepRatchet(w, eco.tick); stepKeeps(w, eco.tick); stepPolity(w, eco.tick); stepUses(w, eco.tick); stepWorks(w, eco.tick); stepDread(w, eco.tick); stepDeeds(w, eco.tick); stepNorms(w, eco.tick); stepTribute(w, eco.tick); stepRaid(w, eco.tick); stepArbiter(w, eco.tick); stepGreed(w, eco.tick); stepFeast(w, eco.tick); stepLore(w, eco.tick); stepCalling(w, eco.tick); stepDevelop(w, eco.tick); stepTemper(w, eco.tick); stepPersona(w, eco.tick); stepSwitch(w, eco.tick); stepAttune(w, eco.tick); stepTraits(w, eco.tick); stepSlots(w, eco.tick); stepDays(w, eco.tick); stepTalk(w, eco.tick); stepFixations(w, eco.tick); stepImprints(w, eco.tick); if (w.philosophyAt === undefined && eco.tick % (ECO_STEP * 4) === 0 && nativePhilosophy(w).begun) w.philosophyAt = eco.tick; stepBrevity(w, eco.tick);
    stepNativeReasons(w, eco.tick); stepStock(w, eco.tick); stepShowing(w, eco.tick); stepWatch(w, eco.tick); stepMortality(w, eco.tick);
    const wx = weatherAt(eco.tick, seed, c01(wet));
    const order = [...w.sites].sort((a, b) => (eco.sites[b.id]?.elev ?? 0) - (eco.sites[a.id]?.elev ?? 0));
    const inflow = new Map<string, number>(), dirtIn = new Map<string, number>();
    for (const s of order) {
      const e = eco.sites[s.id]; if (!e) continue;
      const rain = (RAIN[wx.sky] ?? 0) * (1 + 0.6 * e.elev) * (0.6 + wet), heat = wx.temperature;
      const here = w.people.filter(p => p.diedAt === undefined && p.siteId === s.id).length;
      const irrigated = effectSum(w, s.id, 'irrigation');
      e.soil = c01(e.soil + rain * 0.7 * (1 - e.soil) - 0.05 * heat * e.soil + irrigated * e.surface, 1);
      e.surface = c01(e.surface * 0.85 + rain * 0.5 + (inflow.get(s.id) ?? 0) - 0.12 * heat * e.surface - irrigated * e.surface * 0.3, 1.5);
      // Waste from those who live here, from the water that comes down, and from water that stands still.
      e.dirt = c01(e.dirt * 0.8 + 0.05 * here / Math.max(1, 6) + (dirtIn.get(s.id) ?? 0) + (e.surface < 0.1 ? 0.02 : 0), 1);
      const down = downSite(w, s.id);
      if (down) { const run = e.surface * 0.3; e.surface -= run; inflow.set(down, (inflow.get(down) ?? 0) + run); dirtIn.set(down, (dirtIn.get(down) ?? 0) + 0.5 * e.dirt * Math.min(1, run)); }
      const tend = hasAccess(w, s.id, 'tending'), herd = hasAccess(w, s.id, 'herding');
      const kp = c01(e.kp * (tend ? 1.25 : 1), 1), gp = 0.3 * e.soil * (0.4 + heat) * (tend ? 1.7 : 1), seedIn = 0.008 * e.soil; // seed and stock arrive from beyond the site
      e.plants = c01(e.plants + seedIn + gp * (e.plants + 0.02) * (1 - e.plants / Math.max(0.05, kp)) - 0.1 * e.herb * e.plants, 1);
      if (FLORA.on && FEED.on) { const sp = siteSupply(w, s.id); if (sp) e.plants = c01(e.plants + FEED.PULL * (c01(FEED.COVER * sp.cover + FEED.FRUIT * sp.fruit) - e.plants), 1); }
      e.herb = c01(e.herb + 0.012 * e.plants + (0.2 * (herd ? 1.6 : 1)) * (e.herb + 0.01) * (e.plants - 0.1) * (1 - e.herb / Math.max(0.05, e.kh)) - 0.08 * (herd ? 0.6 : 1) * e.pred * e.herb, 1);
      e.pred = c01(e.pred + 0.004 * e.herb + 0.1 * (e.pred + 0.005) * (e.herb - 0.12) * (1 - e.pred / Math.max(0.05, e.kq)) - 0.03 * e.pred, 0.8);
      e.pain *= 0.9;
      if (SIGN.on) emitSign(w, s.id, e, RAIN[wx.sky] ?? 0);
      if (PLACES.on) stepPlaces(seed, eco.tick, s.id, e);
      // A wildfire: where it is hot and dry and there is plenty to burn, the weather sets the growth alight now and then. It burns back the plants, kills some of the grazers and leaves meat and roots cooked; nobody has made it.
      if (FIRE.on && (hash(`${seed}:fire:${eco.tick}:${s.id}`) % 100000) / 100000 < FIRE.p * heat * (1 - e.surface) * e.plants * (1 + (RAIN[wx.sky] === 0 ? 0.5 : 0))) { e.fires = (e.fires ?? 0) + 1; e.lastFire = eco.tick; e.plants = c01(e.plants * 0.6); e.herb = c01(e.herb * 0.9); }
      // Lightning: in a gale the sky itself sets standing growth alight, wet ground or not (a place too cool and damp for wildfire still burns now and then).
      if (FIRE.on && FIRE.strike && wx.sky === 'gale' && (hash(`${seed}:strike:${eco.tick}:${s.id}`) % 100000) / 100000 < FIRE.S * e.plants) { e.fires = (e.fires ?? 0) + 1; e.lastFire = eco.tick; e.plants = c01(e.plants * 0.96); }
      if (e.depl) for (const k of Object.keys(e.depl)) { e.depl[k] = e.depl[k]! * 0.8; if (e.depl[k]! < 0.01) delete e.depl[k]; }
      for (const k of ['soil', 'surface', 'dirt', 'plants', 'herb', 'pred', 'pain'] as const) e[k] = r4(e[k]);
    }
  }
}

/** The cleanest water this person can get at a site, and whether any is to be had. */
function source(w: NativeCivilization, siteId: string): { q: number } | undefined {
  const e = w.eco!.sites[siteId]!; const has = (k: AccessKind) => hasAccess(w, siteId, k);
  const opts: number[] = [];
  const filter = has('filter') ? 0.4 : 1;
  if (e.surface > 0.08) opts.push(1 - e.dirt * filter);
  if (has('vessel')) opts.push(1 - e.dirt * filter - 0.08);
  if (has('seep') && e.soil > 0.2) opts.push(1 - 0.3 * e.dirt);
  if (has('well')) opts.push(1 - 0.3 * e.dirt);
  if (has('fetch upstream')) { const up = upSites(w, siteId).map(u => w.eco!.sites[u]).filter(x => x && x.surface > 0.08); if (up.length) opts.push(Math.max(...up.map(u => 1 - u!.dirt * filter))); }
  return opts.length ? { q: Math.max(...opts) } : undefined;
}

/** One drink: illness from foul water, thirst when there is none. */
export function drink(w: NativeCivilization, p: NativePerson, r: () => number) {
  const eco = w.eco; const e = eco?.sites[p.siteId]; if (!eco || !e) return;
  const src = source(w, p.siteId);
  if (!src) { feel(p, 'thirst', 0.4); eco.stats.thirst++; e.pain += 1; p.health = c01((p.health ?? 1) - THIRST_HURT); if (r() < 0.2) harmed(w, p, 0.2, 'thirst');
    return; }
  const q = c01(src.q);
  if (r() < ILL_RATE * (1 - q) ** 1.5 * 10 * (1 - guardOf(p, 'foul water')) * (1 - (WORKS.on ? 0.4 * useFor(w, p, 'draw') : 0))) { feel(p, 'ill', 0.4); eco.stats.ill++; e.pain += 1; p.health = c01((p.health ?? 1) - 0.15 * (1 - q)); harmed(w, p, 0.2, 'foul water'); }
}

/** What a contact's work brings in: the person gathers or hunts against what the site now holds. Returns a food multiplier. */
function poisoned(w: NativeCivilization, p: NativePerson, kind: string, dose: number, eco: Ecology) { feel(p, 'ill', 0.3); eco.stats.hurts++; p.health = c01((p.health ?? 1) - 0.05 - 0.15 * dose); harmed(w, p, 0.25 + 0.5 * dose, `food:${kind}`); noteFirst(w, p, 'ill', kind); }
/** What the work brings in, with the best piece she holds for it (native-works.ts). */
export function forage(w: NativeCivilization, p: NativePerson, r: () => number): number {
  const v0 = forage0(w, p, r); noteReturn(p, v0); const v1 = PAYOFF.on && v0 > 0.05 ? v0 * (1 + PAYOFF.YIELD * kitOf(w, p, ACT.last === 'hunt' ? 'hunt' : 'gather')) : v0, v = v1 * regimeMul(w, p); if (!WORKS.on || v <= 0.05) return v;
  return v * (1 + 0.5 * useFor(w, p, ACT.last === 'hunt' ? 'hunt' : 'gather')) * (p.pursuit && p.pursuit !== 'gather' && p.pursuit !== 'hunt' ? WANT.TIME : 1); // her time goes elsewhere
}
/** Time spent watching is time not spent gathering: her yield falls with how on guard she is (native-vigilance.ts). */
function forage0(w: NativeCivilization, p: NativePerson, r: () => number): number { const g = forage00(w, p, r); if (JOY.on && ACT.last === 'gather') joyDone(w, p, 'gather', g > 0.1); return (WATCH.on ? g * (1 - WATCH.COST * vigOf(p)) : g) * (ARMS.on ? 1 - ARMS.COST * wardOf(p) : 1); }
function forage00(w: NativeCivilization, p: NativePerson, r: () => number): number {
  const eco = w.eco; const e = eco?.sites[p.siteId]; if (!eco || !e) return 0.6;
  { const fv = fishTry(w, p, r); if (fv !== undefined) return fv; }
  const mob = express(w, p, 'mobility'), man = express(w, p, 'manipulation'), res = express(w, p, 'flexibility');
  const hunter = r() < c01(0.12 + 0.35 * mob + 0.25 * man + leanHunt(w, p), 0.7) && e.herb > (FORAGE.real ? 0.01 : 0.05);
  if (WORKS.on && (!p.pursuit || p.pursuit === 'gather' || p.pursuit === 'hunt')) noteAct(p, hunter ? 'hunt' : 'gather');
  const th = FORAGE.real ? threatMet(w, p, r, hunter, hasEffect(w, p.siteId, 'warmth'), nightLeft(w, p)) : undefined;
  const wg = WATCH.on && th ? watchGuard(w, p, th.kind, r) : undefined, guarded = th ? r() < Math.max(guardOf(p, th.id), wg?.g ?? 0) : true;
  if (wg) watchResult(w, p, wg.h, !guarded, r);
  if (th && !guarded) { feel(p, 'wound', 0.3); eco.stats.hurts++; p.health = c01((p.health ?? 1) - HUNT_HURT * HARM[th.kind] / 0.35); harmed(w, p, HARM[th.kind], th.id); return 0.1; }
  const tgt = FORAGE.real ? pickTarget(w, p, hunter ? 'quarry' : 'plant') : undefined, qr = tgt && hunter ? quarryOf(w, tgt) : undefined;
  const kh = hunter ? kitOf(w, p, 'hunt') : 0, kg = hunter ? 0 : kitOf(w, p, 'gather');
  if (!hunter) {
    e.gathered++; eco.stats.gathers++; noteSighting(w, 'gather', p, tgt);
    if (FORAGE.real && tgt) {
      // Some of what grows is not found, is out of reach, or has been picked over; she may come home with nothing.
      const pc = KINDS.on ? plantClass(w, tgt) : undefined, kgH = pc?.tall ? kitAgainst(w, p, 'gather', ['tall']) : 0, kgB = pc?.stored ? kitAgainst(w, p, 'gather', ['buried']) : 0, kgT = pc?.woody ? kitAgainst(w, p, 'gather', ['tough']) : 0;
      const dep = (e.depl ??= {}), found = c01(0.25 + 1.1 * e.plants * relAbundance(w, p.siteId, tgt)) * (1 - (dep[tgt] ?? 0)) * (0.7 + 0.5 * man) * (1 + TECH.GGAIN * kg) * (pc?.tall ? 0.3 + 0.7 * kgH : 1) * (pc?.stored ? 0.4 + 0.6 * kgB : 1);
      if (r() >= found) { noteGather(w, p.siteId, { miss: true, sick: false, tall: !!pc?.tall, stored: !!pc?.stored, woody: !!pc?.woody }); { const y = gatherWhy(p, tgt, false, false); if (y) noteEncounter(w, 'gather', p, 0, tgt, [], y); } tried(w, p, tgt, false, false); return 0.05; }
      dep[tgt] = Math.min(0.9, (dep[tgt] ?? 0) + 0.03); e.plants = r4(c01(e.plants - 0.004));
      const meal = PREP.on ? prepare(w, p, tgt, r) : undefined; if (meal) tendNote(e, tgt, meal.sick); const sick = !!meal?.sick && !(kg > 0 && r() < TECH.GSAFE * kg); noteGather(w, p.siteId, { miss: false, sick, tall: !!pc?.tall, stored: !!pc?.stored, woody: !!pc?.woody }); if (sick) { poisoned(w, p, tgt, meal!.dose, eco); noteEncounter(w, 'gather', p, -1, tgt, [], 'sick'); tried(w, p, tgt, false, false); return 0.05; }
      { const y = gatherWhy(p, tgt, true, false); if (y) noteEncounter(w, 'gather', p, 1, tgt, [], y); }
      tried(w, p, tgt, true, true); return (0.25 + 1.0 * e.plants) * (meal?.mult ?? 1) * effectProd(w, p.siteId, 'gather-gain') * (pc?.stored ? 1.6 : 1) * (pc?.woody ? 0.5 + 0.5 * kgT : 1);
    }
    e.plants = r4(c01(e.plants - 0.004)); if (tgt) tried(w, p, tgt, true, e.plants > 0.1); return 0.25 + 1.0 * e.plants;
  }
  e.hunted++; eco.stats.hunts++;
  const dep = (e.depl ??= {}), rel = FORAGE.real && tgt ? relAbundance(w, p.siteId, tgt) : 1, patch = PLACES.on && e.pl ? pickPatch(w, p, e, p.siteId) : -1, seen = FORAGE.real && tgt ? c01(0.15 + 6 * PLACES.GAIN * e.herb * rel * (patch >= 0 ? e.pl![patch]! : 1)) * (1 - (dep[tgt] ?? 0)) : 1;
  const trp = HUNTTECH.on && holds(p, 'trapping'), drv = HUNTTECH.on && holds(p, 'driving'), grp = drv ? w.people.filter(q => q.siteId === p.siteId && q.diedAt === undefined && holds(q, 'driving')).length : 0;
  let trapGain = 0; if (trp && qr) for (let n = 0; n < HUNTTECH.N; n++) if (r() < HUNTTECH.TRAP * seen) { trapGain += HUNTTECH.SHARE * (0.2 + 0.9 * qr.size); e.herb = r4(c01(e.herb - 0.004)); }
  const gc = KINDS.on && tgt ? gameClass(w, tgt) : undefined, kw = gc?.wary ? kitAgainst(w, p, 'hunt', ['wary']) : 0, gcMul = gc ? (gc.runner ? 1 - 0.3 * (1 - kh) : 1) * (gc.wary ? 1 - 0.55 * c01((dep[tgt!] ?? 0) * 5 + 0.15) * (1 - kw) : 1) * (gc.sessile ? 1.25 : 1) : 1;
  const stk = STALK.on && FORAGE.real && hunter && tgt ? stalkGuard(w, p, !!gc?.wary, r) : undefined;
  const pHit = c01((stk?.m ?? 1) * gcMul * (0.3 + 0.4 * man) * (qr ? catchFactor(qr.mobility, mob) : 1) * seen * (1 + TECH.HGAIN * kh) * (trp ? HUNTTECH.TIME : 1) * (drv && grp >= 2 ? 1 + HUNTTECH.DRIVE * Math.min(1, (grp - 1) / (HUNTTECH.GROUP - 1)) * (0.5 + (qr?.mobility ?? 0.5)) : 1)), u0 = r();
  if (TRACE.rows) TRACE.rows.push({ t: w.ticks, p: p.id, k: tgt ?? '', site: p.siteId, man, sens: express(w, p, 'sensing'), trk: holds(p, 'tracking'), ret: holds(p, 'returning'), patch, pl: patch >= 0 ? (e.pl?.[patch] ?? 1) : 1, trp, drv, grp, atlast: patch >= 0 && !!p.lastPatch && p.lastPatch.site === p.siteId && p.lastPatch.i === patch, lt: lean(w, p, 'tracking'), lr: lean(w, p, 'returning'), psr: patch >= 0 && e.ps ? e.ps[patch]! / Math.max(1e-9, ...e.ps) : 1, catch: qr ? catchFactor(qr.mobility, mob) : 1, herb: e.herb, rel, pAvg: (() => { const ks = FORAGE.real ? kindsAt(w, p.siteId, 'quarry') : []; return ks.length ? ks.reduce((a, k) => { const q = quarryOf(w, k); return a + (0.3 + 0.4 * man) * catchFactor(q.mobility, mob) * c01(0.15 + 6 * e.herb * relAbundance(w, p.siteId, k)) * (1 - (dep[k] ?? 0)); }, 0) / ks.length : pHit; })(), sg: tgt && e.sign ? (e.sign[tgt] ?? 0) / Math.max(1e-9, ...Object.values(e.sign)) : 0, depl: tgt ? (dep[tgt] ?? 0) : 0, seen, pHit, ok: u0 < pHit });
  if (stk) stalkResult(w, p, stk.way, u0 < pHit, r);
  const mobQ = qr?.mobility ?? 0.5, sizeQ = qr?.size ?? 0.5;
  const mates = drv && grp >= 2 ? w.people.filter(q => q.id !== p.id && q.siteId === p.siteId && q.diedAt === undefined && holds(q, 'driving')).map(q => q.id) : [];
  if (u0 < pHit) { noteEncounter(w, 'hunt', p, 1, tgt, mates); noteHunt(w, p.siteId, { escaped: false, hurt: false, mob: mobQ, size: sizeQ, seen, wary: !!gc?.wary }); e.herb = r4(c01(e.herb - 0.012 - (drv && grp >= 2 ? HUNTTECH.SCARE : 0))); if (patch >= 0) { p.lastPatch = { site: p.siteId, i: patch }; if (PLACES.SOCIAL) { const pk = (e.pk ??= Array.from({ length: PLACES.K }, () => 0)); pk[patch] = pk[patch]! + 1; } e.pl![patch] = Math.max(0.05, e.pl![patch]! * (1 - PLACES.THIN)); if (PARA.on && e.pa) { const ld = e.pa[patch]!; PARA.kills++; e.pa[patch] = Math.min(1, ld + PARA.USE); if (r() < PARA.INF * ld) { p.health = c01((p.health ?? 1) - PARA.HARM * ld); delete p.lastPatch; PARA.n++; } } } if (tgt) { tried(w, p, tgt, true, true); dep[tgt] = Math.min(0.9, (dep[tgt] ?? 0) + 0.08); } if (r() < 0.25) deed(w, p, 0.01); if (FORAGE.real && qr) { const meal = PREP.on && tgt ? prepare(w, p, tgt, r) : undefined; if (meal && tgt) tendNote(e, tgt, meal.sick); if (meal?.sick) { poisoned(w, p, tgt!, meal.dose, eco); return 0.05; } return trapGain + (0.2 + 0.9 * qr.size + 0.5 * e.herb) * (meal?.mult ?? 1) * effectProd(w, p.siteId, 'gather-gain'); } return trapGain + 0.1 + 1.8 * e.herb; }
  if (tgt) tried(w, p, tgt, false, false);
  // A failed hunt: the quarry, or what hunts it, turns on the hunter.
  const turned = r() < 0.25 * (1 + e.pred) * (1.2 - res) * (1 - guardOf(p, 'the hunt')) * (qr ? riskFactor(qr.size) : 1) * (1 - TECH.HSAFE * kh); noteEncounter(w, 'hunt', p, turned ? -1 : 0, tgt, mates); noteHunt(w, p.siteId, { escaped: true, hurt: turned, mob: mobQ, size: sizeQ, seen, wary: !!gc?.wary });
  if (turned) { feel(p, 'wound', 0.3); eco.stats.hurts++; p.health = c01((p.health ?? 1) - HUNT_HURT); harmed(w, p, 0.3, 'the hunt'); if (tgt) { const l = (p.ledger ??= {})[tgt]; if (l) l.turned = (l.turned ?? 0) + 1; noteFirst(w, p, 'turned', tgt); } }
  return trapGain + 0.1;
}

const NEEDS: Record<AccessKind, (w: NativeCivilization, s: SiteEco, id: string) => boolean> = {
  'fetch upstream': (w, s, id) => upSites(w, id).some(u => w.eco!.sites[u]!.dirt < s.dirt),
  seep: (_w, s) => s.soil > 0.25 && s.elev < 0.85,
  vessel: w => toolYield(w, 'container') >= 0.2,
  filter: w => toolYield(w, 'interlaced') >= 0.2,
  well: (w, s) => toolYield(w, 'separating') >= 0.2 && s.soil > 0.2,
  channel: (w, s, id) => toolYield(w, 'separating') >= 0.2 && (hasAccess(w, id, 'vessel') || hasAccess(w, id, 'well')),
  tending: (_w, s) => s.seeds > 0.05 && s.gathered >= 120 && s.plants < 0.45 * s.kp,
  herding: (w, s, id) => s.hunted >= 60 && s.herb >= 0.02 && s.herb < 0.35 * s.kh && hasAccess(w, id, 'vessel'),
  // Fire is kept once it has been seen burn more than once at a place and there is a way to carry a coal.
  fire: (w, s) => (s.fires ?? 0) >= 2 && (toolYield(w, 'container') >= 0.2 || toolYield(w, 'interlaced') >= 0.1),
  // Poles cut with an edge and bound with interlaced material drag or bear more than a pair of arms.
  carry: w => toolYield(w, 'separating') >= 0.2 && toolYield(w, 'interlaced') >= 0.2,
  // A vessel or bound floating thing on water that runs lets someone go along it and back across.
  float: (w, s) => (toolYield(w, 'container') >= 0.2 || toolYield(w, 'interlaced') >= 0.2) && s.surface >= 0.3,
  // A large grazer that has been herded, and is quick enough to carry someone, can be ridden.
  ride: (w, s, id) => hasAccess(w, id, 'herding') && s.hunted >= 100 && rideableAt(w, id),
  // Tracking is found where hunters have long worked ground that holds the passing of its beasts: they begin to read what is left, not wait to see the beast.
  tracking: (_w, s) => SIGN.on && s.hunted >= SIGN_HUNTS && Object.keys(s.sign ?? {}).length > 0,
  // Those who hunted the same ground long enough find that the kind that gave them game once will give it again: they go back to it.
  returning: (_w, s) => RIVAL.on && s.hunted >= SIGN_HUNTS,
  trapping: (w, s) => HUNTTECH.on && s.hunted >= 30 && s.herb < 0.6 * s.kh && (toolYield(w, 'interlaced') >= 0.2 || toolYield(w, 'tether') >= 0.2),
  driving: (w, s, id) => HUNTTECH.on && s.hunted >= 40 && w.people.filter(q => q.siteId === id && q.diedAt === undefined).length >= HUNTTECH.GROUP,
};
const toolOf = (w: NativeCivilization, part: string) => w.descent.tools.find(t => t.process.includes(part));
const toolYield = (w: NativeCivilization, part: string) => toolOf(w, part)?.values['yield'] ?? 0;
export const FIRE = { on: false, p: 0.012, strike: false, S: 0.1 };
/** Hunting techniques that need more than a skilled hunter (engine posits, default off; need FORAGE.real). TRAPPING is found where hunting has begun to cost (the herd is below 60% of what the ground carries) and a cord-like tool exists; a trapper sets N traps, each takes game with chance TRAP x what is there to be seen and brings in a share (SHARE) of a kill, and the tending costs TIME of her own hunt. DRIVING is found where GROUP or more people live and have hunted; each holder at the place raises every holder's chance of a kill (DRIVE x (g-1)/(GROUP-1), most against quarry that runs, where a line of people closes the way) but each kill from a drive thins the herd by SCARE more. Nothing says which pays; both spread by the same showing and copying as the other practices. */
export const HUNTTECH = { on: false, N: 3, TRAP: 0.12, SHARE: 0.45, TIME: 0.75, GROUP: 4, DRIVE: 0.9, SCARE: 0.008 };
export const ORDER: AccessKind[] = ['seep', 'fetch upstream', 'vessel', 'filter', 'well', 'channel', 'tending', 'herding', 'fire', 'carry', 'float', 'ride', 'tracking', 'returning', 'trapping', 'driving'];
/** The physical operator each hand-listed practice stands for (docs/access-kinds-audit.md). Data only: nothing reads it yet, so behaviour is unchanged. It is the interface a trial-found practice would be written against. */
export type Operator = 'clean-water' | 'store' | 'raise-stock' | 'change-use' | 'reach-load' | 'catch-per-effort';
export const OPERATOR: Record<AccessKind, Operator[]> = {
  'fetch upstream': ['clean-water'], seep: ['clean-water'], filter: ['clean-water'], well: ['clean-water', 'store'], vessel: ['store'],
  channel: ['raise-stock'], tending: ['raise-stock'], herding: ['raise-stock'], fire: ['change-use'],
  carry: ['reach-load'], float: ['reach-load'], ride: ['reach-load'], tracking: ['catch-per-effort'], returning: ['catch-per-effort'], trapping: ['catch-per-effort'], driving: ['catch-per-effort'],
};
/** What a practice does, as quantities the rest of the world reads, not as a kind name. A row says which operator it acts through, which quantity it changes, by how much, and whether the person must hold it (travel and hunting) or only the place must have it. Order within a quantity is the order the terms were summed in before, so results are bit-identical. Kinds whose effect is a mechanism of their own (water options, hunting techniques, preparation) still read their own code; this table holds only the effects that are one number. */
export type Quantity = 'travel' | 'gather-gain' | 'irrigation' | 'cold-risk' | 'warmth';
interface EffectRow { kind: AccessKind; op: Operator; q: Quantity; mag: number; held?: boolean }
export const EFFECTS: EffectRow[] = [
  { kind: 'float', op: 'reach-load', q: 'travel', mag: 0.5, held: true }, { kind: 'ride', op: 'reach-load', q: 'travel', mag: 1.0, held: true }, { kind: 'carry', op: 'reach-load', q: 'travel', mag: 0.2, held: true },
  { kind: 'carry', op: 'reach-load', q: 'gather-gain', mag: 1.15 },
  { kind: 'channel', op: 'raise-stock', q: 'irrigation', mag: 0.15 },
  { kind: 'fire', op: 'change-use', q: 'cold-risk', mag: 0.6 }, { kind: 'fire', op: 'change-use', q: 'warmth', mag: 1 },
];
const magOf = (w: NativeCivilization, siteId: string, r: EffectRow) => PRACTICE.found && r.q === 'travel' ? (w.eco?.sites[siteId]?.access.find(a => a.kind === r.kind)?.mag ?? r.mag) : r.mag;
/** Sum of a quantity's magnitudes over the practices the place has (and, for held rows, the person holds). */
export const effectSum = (w: NativeCivilization, siteId: string, q: Quantity, p?: NativePerson) => { let x = 0; for (const r of EFFECTS) if (r.q === q && (!r.held || (p && holds(p, r.kind))) && hasAccess(w, siteId, r.kind)) x += magOf(w, siteId, r); return x; };
/** Product of a quantity's magnitudes (1 when none apply). */
export const effectProd = (w: NativeCivilization, siteId: string, q: Quantity, p?: NativePerson) => { let x = 1; for (const r of EFFECTS) if (r.q === q && (!r.held || (p && holds(p, r.kind))) && hasAccess(w, siteId, r.kind)) x *= magOf(w, siteId, r); return x; };
export const hasEffect = (w: NativeCivilization, siteId: string, q: Quantity) => EFFECTS.some(r => r.q === q && hasAccess(w, siteId, r.kind));
/** Practices found by trial instead of by listed condition (default off; changes results). With it on, the three reach-and-load practices (carry, float, ride) are not gated by a hand-written condition: a person tries the operation with the tools the people already have on the medium the place offers, the world's own physics gives the gain (drag of a bound pole load, buoyancy of a hollow or woven thing on standing water, a grazer's weight against its herd), and a practice is taken up only if the measured gain reaches MIN. The gain is then the practice's strength at that place (Access.mag), not a constant, and a host who is shown it measures it again at their own place. Riding still needs herding first (something must already be kept to be ridden). The formulas are this engine's physical posits. */
export const PRACTICE = { found: false, MIN: 0.1, DRAG: 1, BUOY: 2.5, WEIGHT: 2 };
const REACH: AccessKind[] = ['carry', 'float', 'ride'];
export function reachGain(w: NativeCivilization, s: SiteEco, id: string, k: AccessKind): number {
  if (k === 'carry') return PRACTICE.DRAG * Math.min(toolYield(w, 'separating'), toolYield(w, 'interlaced'), 0.6);
  if (k === 'float') return Math.min(1.2, PRACTICE.BUOY * Math.max(toolYield(w, 'container'), toolYield(w, 'interlaced')) * s.surface);
  if (k === 'ride') return hasAccess(w, id, 'herding') && rideableAt(w, id) ? Math.min(1, PRACTICE.WEIGHT * Math.min(0.5, s.herb / Math.max(0.01, s.kh))) : 0;
  return 0;
}
const canDo = (k: AccessKind, w: NativeCivilization, s: SiteEco, id: string) => PRACTICE.found && REACH.includes(k) ? reachGain(w, s, id, k) >= PRACTICE.MIN : NEEDS[k](w, s, id);
const TOOL_FOR: Partial<Record<AccessKind, string>> = { vessel: 'container', filter: 'interlaced', well: 'separating', channel: 'separating' };
const WHY: Record<AccessKind, string> = {
  'fetch upstream': 'Water taken from above the settlement is cleaner than what stands or comes down past it, and those made ill by the lower water learned to walk up for it.',
  seep: 'Where the ground stays wet, digging a hand\'s depth at low ground gave water that had passed through soil.',
  vessel: 'A retaining container keeps water from one day to the next, so a dry spell is carried through.',
  filter: 'Water passed through woven, interlaced material loses what clouds it, and fewer who drank it fell ill.',
  well: 'A cutting edge made it possible to dig to where the soil holds water, which stays clean through the dry months.',
  channel: 'A cut from a well or a stored supply carries water to ground that was dry, and plants there grow beyond their usual limit.',
  tending: 'Those who gathered the same plant again and again at a place it was running short learned to leave seed and clear around it, and it came back thicker.',
  fire: 'Fire that came with dry weather and burned the growth back left meat and roots that were softer and safer to eat; those who saw it more than once learned to carry a coal in a vessel or woven wrap and keep it.',
  carry: 'Poles cut with an edge and bound with woven material let a load be dragged or borne that arms alone could not take.',
  float: 'Something that holds air or water out, set on running water, took a person along it and across, to places not reached on foot.',
  ride: 'A grazer long herded and big enough to bear weight was got to carry a person, and a place a day away became an hour.',
  herding: 'Those who hunted the same grazers until they ran short kept the young and drove off what hunts them, and the herd grew.',
  returning: 'Those who had taken a beast at some ground went back to that ground and that kind, and not to the one they had not tried.',
  trapping: 'Where the hunting had grown poorer and cord could be made, snares and fall-traps were set along the paths and left to take beasts while the hunter was elsewhere.',
  driving: 'Where enough people lived together, they spread out and closed the way, and the beasts that ran were turned onto those who waited.',
  tracking: 'Those who hunted the same ground again and again learned to read what the beasts left of their passing, and went to where it was fresh.',
};

/** From recorded pain and the tools already known, someone at a site devises one more way to get a living or clean water. */
export function devise(w: NativeCivilization, p: NativePerson, r: () => number, e0: NativeReceipt) {
  const eco = w.eco; const e = eco?.sites[p.siteId]; if (!eco || !e) return;
  if (r() >= 0.03 * (0.5 + express(w, p, 'manipulation')) * demandPull(w, p.siteId) * findPull(w, p)) return;
  const waterKind = (k: AccessKind) => ['fetch upstream', 'seep', 'vessel', 'filter', 'well', 'channel'].includes(k);
  const open = ORDER.filter(k => !hasAccess(w, p.siteId, k) && (!waterKind(k) || e.pain >= 3) && canDo(k, w, e, p.siteId));
  if (!open.length) return;
  const kind = chooseKind(w, p, open, r), tool = TOOL_FOR[kind] ? toolOf(w, TOOL_FOR[kind]!) : undefined;
  e.access = e.access.filter(a => a.kind !== kind); // a practice that had gone idle is found again
  e.access.push({ kind, tick: w.ticks, by: p.id, parents: [p.siteId, e0.id, ...(tool ? [tool.id] : [])], ...(PRACTICE.found && REACH.includes(kind) ? { mag: reachGain(w, e, p.siteId, kind) } : {}) }); learnSkill(w, p, kind, 'devised');
  noteThing(w, `thing:${kind}:${p.siteId}`, tool?.id ?? `practice:${kind}`, kind, { kind: 'shaped', by: p.id, site: p.siteId });
  relieve(w, p, kind); e.pain = 0; deed(w, p, 0.05, `water:${kind}:${p.siteId}`);
  w.records.push({ id: `water:${kind}:${p.siteId}`, parents: [p.siteId, e0.id, ...(tool ? [tool.id] : [])], step: w.ticks, domain: 'usage', process: `devised: ${kind}`,
    parts: ['tether', 'compartment'], values: { soil: e.soil, dirt: e.dirt, plants: e.plants, herd: e.herb }, reason: WHY[kind] });
}

/** A visitor shows the host what they do at home, when the host could do it too. */
export function teachAccess(w: NativeCivilization, visitor: NativePerson, host: NativePerson, r: () => number) {
  const eco = w.eco; if (!eco || visitor.siteId === host.siteId) return;
  const from = eco.sites[visitor.siteId], to = eco.sites[host.siteId]; if (!from || !to) return;
  for (const a of from.access) if (holds(visitor, a.kind) && !hasAccess(w, host.siteId, a.kind) && canDo(a.kind, w, to, host.siteId) && r() < 0.15) {
    if (!to.access.some(x => x.kind === a.kind)) to.access.push({ kind: a.kind, tick: w.ticks, by: host.id, parents: [...a.parents], ...(PRACTICE.found && REACH.includes(a.kind) ? { mag: reachGain(w, to, host.siteId, a.kind) } : {}) });
    learnSkill(w, host, a.kind, 'shown', visitor.id);
    noteThing(w, `thing:${a.kind}:${visitor.siteId}`, `practice:${a.kind}`, a.kind, { kind: 'taught', by: visitor.id, site: host.siteId, to: host.id }); noteThing(w, `thing:${a.kind}:${host.siteId}`, `practice:${a.kind}`, a.kind, { kind: 'shaped', by: host.id, site: host.siteId });
    w.records.push({ id: `water:${a.kind}:${host.siteId}`, parents: [host.siteId, visitor.siteId], step: w.ticks, domain: 'usage', process: `adopted: ${a.kind}`, parts: ['tether'], values: {}, reason: 'A visitor from another settlement showed how it is done, and the host found it could do the same.' });
  }
}

/** Working alongside someone who knows a practice that works here, a person picks it up (the more open, the sooner). */
export const DO_LEARN = 0.05;
/** A practice spreads faster from someone who is doing better at what it is for than the learner is (engine posit): the bias is the extra chance per unit of difference in their hunting records. */
export const COPY = { on: false, BIAS: 4 };
const SIGN_HUNTS = 40;
export function shareSkill(w: NativeCivilization, a: NativePerson, b: NativePerson, r: () => number) {
  if (a.siteId !== b.siteId || !flags.skills) return;
  for (const [t, l] of [[a, b], [b, a]] as const) for (const k of t.skills ?? []) {
    if (holds(l, k) || !hasAccess(w, l.siteId, k)) continue;
    const po = passOn(w, t, l), bias = COPY.on && (k === 'tracking' || k === 'returning' || k === 'trapping' || k === 'driving') ? 1 + COPY.BIAS * Math.max(0, huntRate(t) - huntRate(l)) : 1; if (r() < DO_LEARN * (RIVAL.on ? RIVAL.LEARN : 1) * po.mult * bias * (0.5 + express(w, l, 'flexibility'))) learnSkill(w, l, k, po.how, t.id);
  }
  for (const q of [a, b]) for (const k of q.skills ?? []) if (hasAccess(w, q.siteId, k)) touch(w, q, skillRef(k), 0.05); // practising it keeps it
}

/** Stored food keeps better where there is a vessel and the plants are tended. */
export const storeKeep = (w: NativeCivilization, siteId: string) => hasAccess(w, siteId, 'vessel') && hasAccess(w, siteId, 'tending') ? 0.998 : 0.995;

export function ecologyReport(w: NativeCivilization) {
  const eco = w.eco; const sites = Object.entries(eco?.sites ?? {});
  const kinds: Record<string, number> = {}; for (const [, s] of sites) for (const a of s.access) kinds[a.kind] = (kinds[a.kind] ?? 0) + 1;
  const mean = (f: (s: SiteEco) => number) => sites.length ? sites.reduce((a, [, s]) => a + f(s), 0) / sites.length : 0;
  const idleN = sites.reduce((a, [id]) => a + idle(w, id).length, 0);
  return { idle: idleN, skilled: w.people.filter(p => p.diedAt === undefined && (p.skills ?? []).length).length, sites: sites.length, stats: eco?.stats, access: kinds, soil: mean(s => s.soil), surface: mean(s => s.surface), dirt: mean(s => s.dirt), plants: mean(s => s.plants), herb: mean(s => s.herb), pred: mean(s => s.pred) };
}
