// Bonds, births and clone lines in a native civilization EMERGE from how people's days go; nothing
// here is a counter that fires. Each person carries a mood, a health and a store of what they have
// gathered. The weather of each site drifts over spells of days; bad weather hurts, good weather
// lifts. A contact lands well or badly from both people's moods, whether the work succeeded, and
// chance; that leaves a warmth (affinity) from each toward the other, which fades and can go sour.
// A BOND is a choice taken on a good moment by two people who have both come to warm to one another
// (one goes to live at the other's site); it can lapse if the warmth sours. A CHILD needs a bonded
// female and male who are both well, in good humour and not lately a parent; a CLONE BUDS when a
// clone is well-stocked, healthy and in good humour. A hurt person does neither. Clones are identical
// to the parent at first and differ only by a mutation (like plants).
// How each reacts is set by their DISPOSITIONS (native-temperament.ts): the evolved lineage's own trait genome, copied with error from the first cell's fidelity, and bent by a life of injury, scarcity and warmth. What a trait does: cohesion = warmth and bonding; flexibility = mending and resisting injury; mobility = exposure to hurt; harvest+ingestion = appetite; manipulation = gathering skill; sensing = how strongly weather and company move the mood; memory = how long warmth is kept; size = bearing wounds and burning food; branching = fertility. The land feeds a limited number
// (capacityOf), so crowding thins stores; hunger and injury can kill.
// Every constant is an engine posit (stated, not calibrated). Deterministic in the world seed.
import { yieldAt } from './native-yield';
import { feel, witness } from './native-felt';
import { bequeath } from './native-property';
import { court } from './native-mating';
import { journeyStep, noteMove } from './native-journey';
import { shapeAttachment, fadeCharacter, attachOf } from './native-psyche';
import { TAKINGS_ENABLED, LEARNING_PERIOD, shareFactor, contest, HUNGRY_BELOW, meetTrial, noteLife, craftOf, fadeTrial, healthCeiling, inheritScars, learnCraft, craftYield, craftShelter } from './native-power';
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { inheritOrder } from './native-grammar';
import { inheritDisc, DISCOURSE } from './native-discourse';
import { note } from './native-log';
import { guardOf } from './native-expect';
import { harmed } from './native-attribution';
import { howNamed } from './native-naming';
import { FORAGE } from './native-foraging';
import { rite } from './native-intoxicant';
import { exposureLeft } from './native-shelter';
import { stepRelief, tellPlaces } from './native-relief';
import { tellLegs } from './native-trails';
import { fancy } from './native-choice';
import type { DescentRecord } from './descent-types';
import type { LexiconContext } from './word-lineage';
import { coinWord } from './word-lineage';
import { hash, rng } from './library';
import { hungerSlights, confront } from './native-grievance';
import { wearByUse } from './native-grammar';
import { enforceBudget } from './native-memory';
import { stepEcology, drink, devise, forage, teachAccess, storeKeep, hasAccess, effectProd } from './native-ecology';
import { noteProvision, juvenile } from './native-grammar';
import { occasion, PRIOR_CARE } from './native-expect';
import { express, ensureGenome, inheritGenome, inheritPlasticity, lean, relax } from './native-temperament';
import { ringOnce } from './native-greed';
import { traitOf } from './native-personality';
import { courtshipReception, reproductiveMorphology, reproductiveEstablishment } from './reproductive-morphology';

export interface Bond { a: string; b: string; tick: number; siteId: string; moved?: string; endedAt?: number; tried?: number }
export const CLIMATE_LAND = 0.9, CLIMATE_LAT = 0.3;
/** Coefficient of relationship between two people from the recorded tree: for each common ancestor, 1/2 to the power of the steps through it from each (parent and child 1/2, full siblings 1/2, half siblings 1/4, cousins 1/8). Founders have no recorded ancestors, so they are unrelated. */
export function relatedness(w: NativeCivilization, aId: string, bId: string, depth = 6): number {
  if (aId === bId) return 1;
  const by = new Map(w.people.map(p => [p.id, p])), climb = (id: string) => { const m = new Map<string, number>([[id, 1]]); let layer = [id]; for (let d = 1; d <= depth && layer.length; d++) { const next: string[] = []; for (const x of layer) for (const par of by.get(x)?.parentIds ?? []) { m.set(par, (m.get(par) ?? 0) + 0.5 ** d); next.push(par); } layer = next; } return m; };
  const A = climb(aId), B = climb(bId); let r = 0; for (const [id, x] of A) { const y = B.get(id); if (y) r += x * y; }
  return Math.min(1, r);
}
/** Those raised in one household lose their attraction to one another (Westermarck 1891; Wolf 1995): the aversion follows the recorded relationship, full at 1/2. Children are born into their parents' household, so every recorded kin pair counts as co-reared (engine posit). */
export const kinAversion = (w: NativeCivilization, aId: string, bId: string) => Math.min(1, 2 * relatedness(w, aId, bId, 2)); // only those raised together (parents, grandparents) count: deep shared ancestry in a small closed band does not make people feel like siblings
/** What a child of close kin pays (inbreeding depression; Bittles & Neel 1994): health at birth falls with the parents' relatedness (engine posit, 0.8 per unit). */
export const INBREEDING_COST = 0.8;
/** Births are allowed past a site's capacity by this factor (people do overshoot), so crowding thins stores and hunger sets the limit. SAFETY_CEILING only guards the run's cost. */
export const OVERSHOOT = 1.4;
/** Bonds are sex-blind unless this is on: a same-sex pair is chosen as often as any other, and cannot bear. On, they form at SAME times the rate (default off). */
export const BONDSEX = { on: false, TAIL: 0.12, NOISE: 0.6 };
/** Whom a person is drawn to, 0 (the other sex only) .. 1 (the same sex only), in between both. A founder draws it from the world's seed (most near 0, a minority spread wider, as a population's is); a child takes the mean of her parents' and a small drift, so it runs in families and settles by who bears and who is helped (FERTILE). */
export function leanOf(w: NativeCivilization, p: NativePerson): number {
  if (p.orient !== undefined) return p.orient; const seed = w.descent.seed, u = (t: string) => (hash(`${seed}:lean:${p.id}:${t}`) % 10000) / 10000, parents = (p.parentIds ?? []).map(id => w.people.find(q => q.id === id)).filter((q): q is NativePerson => !!q);
  // drift is in log-odds, so it is even-handed at both ends (a wall at 0 would push the mean up)
  const logit = (x: number) => { const c = Math.max(0.01, Math.min(0.99, x)); return Math.log(c / (1 - c)); };
  const z = parents.length ? parents.reduce((t, q) => t + logit(leanOf(w, q)), 0) / parents.length + (u('d') - 0.5) * 2 * BONDSEX.NOISE : logit(u('t') < BONDSEX.TAIL ? 0.25 + 0.75 * u('w') : 0.1 * u('n') ** 2);
  return (p.orient = 1 / (1 + Math.exp(-z)));
}
/** Mating effort and the taste for new partners (default off). Trivers (1972) and Bateman (1948): the sex that pays less for a child gains more from more partners, so its drive for novelty runs higher, and the other sex gains more from guarding what it has.
 *  Here the cost of a birth falls on the one who bears (BEAR: the mother pays in full, the father a tenth), and a person's drive is a heritable log-odds (`drive`, drawn from the seed, children from parents + drift) shifted at expression by K × the log of how much more the other sex pays.
 *  A bonded person may bond again, and a pair who are not bonded may conceive, in proportion to both drives and to how new the other is; a partner left behind loses warmth and holds a grudge. Nothing sets who strays; it follows from the cost and the drive. */
export const NOVELTY = { on: false, K: 0.5, SPREAD: 1.2, NOISE: 0.4, EXTRA: 6, FATHER: 0.1, HURT: 0.3, GRUDGE: 0.3 };
export const NSTATS = { strayed: 0, second: 0, extraKids: 0 };
const sigm = (z: number) => 1 / (1 + Math.exp(-z));
export function driveOf(w: NativeCivilization, p: NativePerson): number {
  const base = (() => { if (p.drive !== undefined) return p.drive; const seed = w.descent.seed, u = (t: string) => (hash(`${seed}:drive:${p.id}:${t}`) % 10000) / 10000, parents = (p.parentIds ?? []).map(id => w.people.find(q => q.id === id)).filter((q): q is NativePerson => !!q);
    return (p.drive = parents.length ? parents.reduce((t, q) => t + (q.drive ?? 0), 0) / parents.length + (u('d') - 0.5) * 2 * NOVELTY.NOISE : (u('f') - 0.5) * 2 * NOVELTY.SPREAD); })();
  const own = p.sex === 'female' ? 1 : p.sex === 'male' ? NOVELTY.FATHER : 0.5, other = p.sex === 'female' ? NOVELTY.FATHER : p.sex === 'male' ? 1 : 0.5; // what a birth costs her sex, in mothers' units
  return sigm(base + NOVELTY.K * Math.log(own / other) * -0.5);
}
const partnersOf = (w: NativeCivilization, p: NativePerson) => (w.bonds ?? []).filter(x => !x.endedAt && (x.a === p.id || x.b === p.id)).map(x => (x.a === p.id ? x.b : x.a));
const drawn = (w: NativeCivilization, a: NativePerson, b: NativePerson) => { if (a.sex === 'clone' || b.sex === 'clone') return 1; const f = (x: NativePerson) => { const l = leanOf(w, x); return a.sex === b.sex ? l : 1 - 0.5 * l; }; return Math.sqrt(f(a) * f(b)); };
/** A site's forage is drawn down by those over its capacity: per contact step each person pays DEPLETION × (load − 0.9) from their store when load (living here ÷ capacity) exceeds 0.9. Stores also have a ceiling, so plenty cannot pile up without limit (engine posits). */
export const DEPLETION = 0.4, STORE_CAP = 8;
/** Fertility answers conditions (default off): the sparser a place is against what it can feed, the better fed the pair, and the more kin at hand to help mind a child, the likelier a birth and the shorter the rest between; budding likewise.
 *  The rates then settle where a place can hold them, not at one number. DENSITY: gain at an empty place (0 at capacity). SURPLUS: gain at a full store. HELP: gain per kin beside her (to 2). REFRAC: how much a full store shortens the rest. */
export const FERTILE = { on: false, DENSITY: 1.5, SURPLUS: 1, HELP: 0.3, REFRAC: 0.5 };
export const CONCEIVE = 0.012, CONCEIVE_DAYS_MAX = 120;
/** The most living people a run allows (a guard on the run's cost, not a fact of the world); raise it to let places fill to what their practices can feed. */
/** `n` is the floor every world may reach; above it, a world may hold only what its own sites can feed together (their practice-raised capacities), up to `hard`, a guard on the browser's cost and never a fact of the world. Without real tending/herding/channels capacity stays near forage level, so towns cannot be forced. */
import { FISH } from './native-habitat';
import { seaHeadroom } from './native-fishing';
import { noteSighting } from './native-showing';
export const POPCAP = { n: 48, hard: 160 };
export const SAFETY_CEILING = 48, WARM_AT = 1.6, REFRACTORY = 160, BUDDING_STORE = 3, /** What a body can hold when food is really sought and found (native-ecology.ts FORAGE.real) is less than the old yields gave, so budding asks for what it can hold: about two hungry-lines' worth. */ BUDDING_STORE_REAL = 1.2;

const unit = (seed: number, tag: string) => (hash(`${seed}:${tag}`) % 10000) / 10000;
/** Weather at a site on a given day, -1 (hard) .. 1 (fair): smooth over spells of ~4 days, world-wide harshness. */
export function weatherOf(w: NativeCivilization, siteId: string, day: number): number {
  const seed = w.descent.seed, k = Math.floor(day / 4), f = (day % 4) / 4, t = f * f * (3 - 2 * f);
  const at = (i: number) => unit(seed, `weather:${siteId}:${i}`) * 2 - 1;
  const harsh = 0.45 + unit(seed, 'harshness') * 0.4;
  // A site's climate lean is read from where and what it is, not drawn: poorer ecologies (richness) mean harder days, and sites placed toward the north edge of the layout are colder (engine posits: CLIMATE_LAND, CLIMATE_LAT).
  const site = w.sites.find(x => x.id === siteId), climate = site ? Math.max(-0.5, Math.min(0.5, -CLIMATE_LAND * (0.65 - richness(w, siteId)) + CLIMATE_LAT * ((site.y - 355) / 215))) : 0;
  return Math.max(-1, Math.min(1, (at(k) * (1 - t) + at(k + 1) * t) * harsh + climate));
}
export const living = (w: NativeCivilization) => w.people.filter(p => p.diedAt === undefined);
export const dayOf = (w: NativeCivilization) => Math.floor(w.ticks / Math.max(1, living(w).length));
/** How much a site can feed: the standing population of the lineage it works, relative to the richest site (0.3..1). */
const richCache = new WeakMap<object, Map<string, number>>();
export function richness(w: NativeCivilization, siteId: string): number {
  let m = richCache.get(w.descent.radiation); if (!m) { m = new Map(); richCache.set(w.descent.radiation, m); }
  const hit = m.get(siteId); if (hit !== undefined) return hit;
  const pop = (id: string) => w.descent.radiation.nodes.find(n => n.id === id)?.population ?? 0, site = w.sites.find(x => x.id === siteId);
  const max = Math.max(1e-9, ...w.sites.map(x => pop(x.ecologyId)));
  const v = 0.3 + 0.7 * (site ? pop(site.ecologyId) / max : 0.5); m.set(siteId, v); return v;
}
/** People a site can hold: its richness, over the weather's present yield. A carrying capacity that comes from the land, not a number. */
/** What the practices her people hold add to the number a place can feed (default off, `HOLDS.on`): tending and herding feed more from the same ground, a channel or well waters ground that was dry, a vessel and a trap keep and take more. Engine posits, each a share of the place's plain capacity. */
export const HOLDS = { on: false, GAIN: { tending: 0.35, herding: 0.3, channel: 0.2, well: 0.15, seep: 0.1, vessel: 0.1, trapping: 0.15, float: 0.2, fire: 0.1, filter: 0.05 } as Record<string, number> };
const held = (w: NativeCivilization, siteId: string) => HOLDS.on ? 1 + Object.entries(HOLDS.GAIN).reduce((t, [k, g]) => t + (hasAccess(w, siteId, k as never) ? g : 0), 0) : 1;
/** Default off, `SURPLUS.on`: what a place has learned and built lets it feed more people than its land alone (engine posit), so a place can become a town. Each way of making a living it has taken up (its techniques) and each hall or work-place it keeps counts once; the gain is concave (GAIN per e-fold), and the world's ceiling rises by HARD times. Without this a place stays at a household's few and the people spread thin instead. */
export const SURPLUS = { on: false, GAIN: 1.2, HARD: 6 };
const standing = (w: NativeCivilization, siteId: string) => Object.keys(w.techSite?.[siteId] ?? {}).length + (w.works?.places ?? []).filter(p => p.siteId === siteId).length;
const surplus = (w: NativeCivilization, siteId: string) => SURPLUS.on ? 1 + SURPLUS.GAIN * Math.log(1 + standing(w, siteId)) : 1;
/** `CAP.scale` (default 1, off): how many people a place can feed, scaled. At 1 a place holds about 2-6, so a world of a few places can never hold more than a few dozen. */
export const CAP = { scale: 1 };
export const capacityOf = (w: NativeCivilization, siteId: string, day: number) => Math.max(2, Math.round(CAP.scale * (2 + 4 * richness(w, siteId)) * (1 + 0.4 * weatherOf(w, siteId, day)) * held(w, siteId) * surplus(w, siteId)));
/** The living ceiling a world has earned: the sum of its sites' capacities (engine posit), never below POPCAP.n nor above POPCAP.hard. */
export function popCeiling(w: NativeCivilization, day: number): number {
  const fed = w.sites.reduce((t, s) => t + capacityOf(w, s.id, day), 0);
  const base = Math.max(POPCAP.n, Math.min(POPCAP.hard * (SURPLUS.on ? SURPLUS.HARD : 1), fed));
  return FISH.on ? Math.round(base + (POPCAP.hard - base) * Math.min(1, seaHeadroom(w))) : base;
}
const clamp = (x: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, x));
const stateOf = (w: NativeCivilization, p: NativePerson) => { ensureGenome(w, p); p.mood ??= 0; p.health ??= 1; p.store ??= 0; return p as NativePerson & { mood: number; health: number; store: number; genes: number[]; plastic: number[] }; };

/** Called once per contact: moods, health and stores move through each person's dispositions; warmth is kept; bonds, children, buds and deaths may follow. */
/** Growing old (Gompertz, scaled to this world's own childhood: a child is learning for LEARNING_PERIOD ticks, as a human child is for about fifteen years, so a tick is about 0.03 years): the risk of dying rises exponentially with age, and the risk accrued since she was last looked at is taken in one draw. Without it nobody died of age and a world turned over only five generations in a hundred thousand contacts. */
export const SENESCENCE = { on: true, A: 3e-5 * 15 / LEARNING_PERIOD, B: 0.085 * 15 / LEARNING_PERIOD };
const birthOf = (p: NativePerson) => p.bornAt ?? -(LEARNING_PERIOD + hash(`${p.id}:age`) % (2 * LEARNING_PERIOD)); // the first generation were already grown when the record began
function senesce(w: NativeCivilization, p: NativePerson, er: () => number): boolean {
  if (!SENESCENCE.on) return false;
  const born = birthOf(p), a0 = p.agedTo !== undefined ? p.agedTo - born : Math.max(0, -born), a1 = w.ticks - born; p.agedTo = w.ticks;
  if (a1 <= a0) return false;
  const H = (SENESCENCE.A / SENESCENCE.B) * (Math.exp(SENESCENCE.B * a1) - Math.exp(SENESCENCE.B * a0));
  return er() < 1 - Math.exp(-H);
}
/** Fisher (1930): where one sex is the rarer, a parent who bears the rarer sex has more grandchildren, so selection pulls the sex ratio of births back toward whichever sex the living are short of. Off, a birth is an even draw. */
export const SEXRATIO = { on: false, PULL: 1.6 };
const femaleOdds = (w: NativeCivilization) => { if (!SEXRATIO.on) return 0.5; let f = 0, m = 0; for (const p of w.people) if (p.diedAt === undefined) { if (p.sex === 'female') f++; else if (p.sex === 'male') m++; } const share = f + m ? f / (f + m) : 0.5; return Math.max(0.12, Math.min(0.88, 0.5 + SEXRATIO.PULL * (0.5 - share))); };
export function kinStep(w: NativeCivilization, ctx: LexiconContext, actorId: string, listenerId: string, e: NativeReceipt, r: () => number) {
  const rp = w.descent.reproduction; if (!rp) return;
  const A = w.people.find(p => p.id === actorId), B = w.people.find(p => p.id === listenerId); if (!A || !B) return;
  const a = stateOf(w, A), b = stateOf(w, B), day = dayOf(w), liv = living(w), here = (id: string) => liv.filter(x => x.siteId === id).length;
  stepEcology(w); enforceBudget(w); journeyStep(w);
  const er = rng(hash(`${w.descent.seed}:eco:${w.ticks}`));
  hungerSlights(w, a, b, e, er); confront(w, a, b, e, er);
  if (e.success) wearByUse(w, a, b, e.referent, er);
  for (const p of [a, b]) {
    const wx = weatherOf(w, p.siteId, day), soc = express(w, p, 'cohesion'), res = express(w, p, 'flexibility'), mob = express(w, p, 'mobility'), app = (express(w, p, 'harvest') + express(w, p, 'ingestion')) / 2, vol = express(w, p, 'sensing'), skill = express(w, p, 'manipulation'), size = express(w, p, 'size');
    const h0 = p.health;
    const crowd = Math.max(1, here(p.siteId) / capacityOf(w, p.siteId, day));
    p.mood = clamp(p.mood * (1 - (0.08 + 0.2 * vol)) + (0.08 + 0.2 * vol) * ((wx < 0 ? wx * exposureLeft(w, p) : wx) * 1.4 * (0.5 + vol) + (p.health - 0.6) + (soc - 0.5) * 0.4 + (r() - 0.5) * 0.8), -1, 1);
    if (wx < -0.3) meetTrial(p, 0.02);
    if (r() < (0.012 + 0.05 * Math.max(0, -wx)) * (0.7 + mob * 0.8) * craftShelter(p) * effectProd(w, p.siteId, 'cold-risk') * exposureLeft(w, p) * (1 - guardOf(p, 'exposure'))) { feel(p, 'cold', 0.4); meetTrial(p, 0.4); harmed(w, p, 0.4, 'exposure'); p.health = clamp(p.health - (0.25 + r() * 0.4) * (1.2 - res) * (1.1 - size * 0.4), 0, 1); p.mood = clamp(p.mood - 0.4, -1, 1); lean(w, p, 'flexibility', -0.04); lean(w, p, 'sensing', 0.02); }
    else p.health = clamp(p.health + (0.01 + 0.03 * res) * (0.3 + 0.7 * Math.min(1, p.store / HUNGRY_BELOW)), 0, 1); // an unfed body mends slowly
    drink(w, p, er);
    devise(w, p, er, e);
    const food = FORAGE.real || e.outcome > 0 ? forage(w, p, er) : 0;
    if (FORAGE.real || e.outcome > 0) noteProvision(w, p, food);
    const gain = (FORAGE.real ? FORAGE.coef : e.outcome > 0 ? e.outcome : 0) * (p === a ? 1 : 0.5) * 1.5 * food * (1 + wx * 0.4) * (0.7 + 0.6 * app) * (0.7 + 0.6 * skill) * craftYield(p) * yieldAt(p.siteId) * shareFactor(w, p, crowd) / crowd;
    // A child is fed by the ones who bore it, and expects to be from the start; a day it is not is a break.
    if (juvenile(p, w.ticks)) { const other = p === a ? b : a; if (p.parentIds?.includes(other.id)) occasion(w, p, `by:${other.id}`, 'fed', gain > 0.01 || p.store >= HUNGRY_BELOW, { about: other.id, prior: PRIOR_CARE }); }
    const load = here(p.siteId) / capacityOf(w, p.siteId, day);
    p.store = Math.min(STORE_CAP, Math.max(0, p.store * (p.lessons?.spoils ? Math.max(storeKeep(w, p.siteId), 0.998) : storeKeep(w, p.siteId)) - 0.002 * (0.5 + size) - (reproductiveMorphology(w, p)?.cost ?? 0) - DEPLETION * Math.max(0, load - 0.9) + gain));
    fadeTrial(p); fadeCharacter(p);
    if (p.store <= 0.02) { feel(p, 'hunger', 0.03); meetTrial(p, 0.05); p.health = clamp(p.health - 0.01 * (1.2 - res), 0, 1); lean(w, p, 'manipulation', 0.002); lean(w, p, 'ingestion', 0.002); }
    if (gain > 0) lean(w, p, 'manipulation', 0.001);
    relax(p); p.health = Math.min(p.health, healthCeiling(p));
    stepRelief(w, p, h0, er);
    // Death: wounds or hunger that a body could not mend.
    const aged = senesce(w, p, er);
    if (aged || p.health <= 0 && r() < 0.4 + 0.2 * (1 - res)) die(w, p, aged ? 'age' : p.store <= 0.02 ? 'hunger' : 'wounds');
  }
  tellPlaces(a, b);
  tellLegs(w, a, b);
  if (a.diedAt !== undefined || b.diedAt !== undefined) return;
  for (const { learner, model } of learnCraft(a, b, e.success, r(), q => Math.min(1, express(w, q, 'memory') * (0.6 + 0.8 * attachOf(q))), w.ticks)) noteLife(w, 'craft', learner, craftOf(learner), model.id);
  // Scarcity made visible: a poorer visitor at a host's site takes from the host's store (native-power.ts).
  if (TAKINGS_ENABLED && e.visitSiteId && a.siteId !== e.visitSiteId) contest(w, a, b, e.visitSiteId, e.outcome);
  rite(w, a, b);
  if (e.visitSiteId) { const visitor = e.visitSiteId === a.siteId ? b : a; teachAccess(w, visitor, visitor === a ? b : a, er); }
  const socA = express(w, a, 'cohesion') * (1 + 0.1 * traitOf(w, a, 'sociability')), socB = express(w, b, 'cohesion') * (1 + 0.1 * traitOf(w, b, 'sociability')), memA = express(w, a, 'memory'), memB = express(w, b, 'memory');
  const went = clamp((a.mood + b.mood) / 2 + (e.success ? 0.35 : -0.25) + (r() - 0.5) * 0.6, -1, 1);
  for (const c of [a, b]) if (shapeAttachment(c, went, c.bornAt !== undefined && w.ticks - c.bornAt < LEARNING_PERIOD)) noteLife(w, 'imprint', c, attachOf(c));
  const aff = (w.affinity ??= {}), ab = `${a.id}>${b.id}`, ba = `${b.id}>${a.id}`;
  const attractionA = courtshipReception(w, a, b), attractionB = courtshipReception(w, b, a);
  aff[ab] = (aff[ab] ?? 0) * (0.9 + 0.09 * memA) + 0.3 * went * (0.6 + 0.8 * socA) * (a.health < 0.3 ? 0.3 : 1) + attractionA;
  aff[ba] = (aff[ba] ?? 0) * (0.9 + 0.09 * memB) + 0.3 * went * (0.6 + 0.8 * socB) * (b.health < 0.3 ? 0.3 : 1) + attractionB;
  if (went > 0.3) { lean(w, a, 'cohesion', 0.002); lean(w, b, 'cohesion', 0.002); } else if (went < -0.3) { lean(w, a, 'cohesion', -0.002); lean(w, b, 'cohesion', -0.002); }
  const bonds = (w.bonds ??= []), key = [a.id, b.id].sort().join('>');
  const open = bonds.find(x => !x.endedAt && [x.a, x.b].sort().join('>') === key);
  const well = (p: typeof a) => p.health > 0.5 && p.mood > 0.1;
  if (open) {
    if ((aff[ab] ?? 0) < 0.2 && (aff[ba] ?? 0) < 0.6 && r() < 0.25) {
      open.endedAt = w.ticks;
      w.records.push({ id: `bond-lapsed:${a.id}:${b.id}:${w.ticks}`, parents: [a.id, b.id], step: w.ticks, domain: 'usage', process: 'a bond lapsed', parts: ['tether'], values: { warmth: aff[ab] ?? 0 }, reason: 'Warmth soured between two who had chosen to live among one another.' });
    }
  } else if ((aff[ab] ?? 0) >= WARM_AT && (aff[ba] ?? 0) >= WARM_AT && well(a) && well(b) && r() < 0.3 * (0.5 + (socA + socB) / 2) * (BONDSEX.on ? drawn(w, a, b) : 1) * (NOVELTY.on ? (partnersOf(w, a).some(x => x !== b.id) ? 0.15 + 0.85 * driveOf(w, a) : 1) * (partnersOf(w, b).some(x => x !== a.id) ? 0.15 + 0.85 * driveOf(w, b) : 1) : 1) * (1 - kinAversion(w, a.id, b.id)) * (fancy(w, a, b) + fancy(w, b, a)) / 2 && court(w, a, b)) {
    const mover = a.store <= b.store ? a : b, stays = mover === a ? b : a, moved = mover.siteId !== stays.siteId ? mover.id : undefined;
    if (moved) { noteMove(mover, 'mate'); mover.siteId = stays.siteId; }
    bonds.push({ a: a.id, b: b.id, tick: w.ticks, siteId: stays.siteId, ...(moved ? { moved } : {}) });
    w.records.push({ id: `bond:${a.id}:${b.id}:${w.ticks}`, parents: [a.id, b.id, e.id], step: w.ticks, domain: 'usage', process: 'two chose to live among one another', parts: ['tether'], values: { warmth: Math.min(aff[ab] ?? 0, aff[ba] ?? 0), mood: (a.mood + b.mood) / 2, attractionA, attractionB },
      reason: 'Kin are made by choice: after contacts that went well on days that were good, two decided to live at one site.' });
  }
  if (liv.length >= popCeiling(w, day)) return;
  const fertile = (ps: (typeof a)[]) => { if (!FERTILE.on) return 1; const sid = ps[0]!.siteId, load = Math.min(1, here(sid) / Math.max(1, capacityOf(w, sid, day))), fed = Math.min(1, ps.reduce((t, p) => t + p.store, 0) / ps.length / 2), kin = Math.min(2, liv.filter(q => q.siteId === sid && !(ps as NativePerson[]).includes(q) && ps.some(p => q.parentIds?.includes(p.id) || p.parentIds?.includes(q.id) || (p.parentIds ?? []).some(id => q.parentIds?.includes(id)))).length); return (1 + FERTILE.DENSITY * (1 - load)) * (1 + FERTILE.SURPLUS * fed) * (1 + FERTILE.HELP * kin); };
  const idle = (p: typeof a) => !p.lastBirth || w.ticks - p.lastBirth > REFRACTORY * (FERTILE.on ? 1 - FERTILE.REFRAC * Math.min(1, p.store / 2) : 1);
  const room = (siteId: string) => here(siteId) < capacityOf(w, siteId, day) * OVERSHOOT;
  const bear = (parents: (typeof a)[], sex: NonNullable<NativePerson['sex']>, extra: Partial<NativePerson>) => {
    const from = parents[0]; if (!from) return;
    const site = w.sites.find(s => s.id === from.siteId); if (!site || !room(site.id)) return;
    const id = `person:born:${w.ticks}`, nameId = `name:${id}`;
    if (w.people.some(p => p.id === id)) return;
    const word = coinWord(ctx, { id: nameId, features: [`participant:kin:${from.id}`, 'part:tether', `site:${site.id}`], frequency: 0.25 }, w.descent.lexicon, 40, howNamed(w, nameId));
    w.descent.lexicon.push(word);
    const { genes, changed } = inheritGenome(w, parents, id);
    if (extra.mutations !== undefined) extra = { ...extra, mutations: (from.mutations ?? 0) + changed };
    const rec: DescentRecord = { id: nameId, parents: [...parents.map(p => p.id), word.parent.startsWith('need:') ? 'body:derived' : word.parent], step: w.ticks, domain: 'usage', process: 'locally coined identifying form', parts: ['template', 'tether'], values: { distinct: word.homophone ? 0 : 1 }, reason: "A child is named from the parent's held forms, varied until contrastive." };
    w.records.push(rec, { id, parents: parents.map(p => p.id), step: w.ticks, domain: 'body', process: extra.mutations !== undefined ? 'a clone budded from one parent' : 'a child born of two bonded parents', parts: ['template'], values: { mutations: extra.mutations ?? 0, mood: from.mood, store: from.store, establishment: reproductiveEstablishment(w, parents), ...Object.fromEntries(genes.map((g, i) => [`locus${i}`, g])) }, reason: "Reproduction by the world's recorded mode, when the parents were well and in good humour; establishment is weighted by their expressed brood protection and costly display. The genome is recombined from two, or copied from one with a rare mutation." });
    const taken = new Set([...w.people.map(p => p.name), ...w.sites.map(s => (s as { name?: string }).name).filter(Boolean)]);
    let name = word.form.units.join(' ');
    for (let k = 0; taken.has(name) && k < 64; k++) name = `${name} ${word.form.units[k % word.form.units.length] ?? 'a'}`; // own-syllable epithet until contrastive
    w.people.push({ id, name, nameParents: [nameId, ...parents.map(p => p.id)], siteId: site.id, ancestorId: from.ancestorId, originEpisodeId: from.originEpisodeId,
      known: {}, stories: [], games: [], sex, bornAt: w.ticks, parentIds: parents.map(p => p.id), order: inheritOrder(parents, id), ...(DISCOURSE.on ? { disc: inheritDisc(parents) } : {}), mood: 0.3, health: parents.length === 2 ? clamp(1 - INBREEDING_COST * relatedness(w, parents[0]!.id, parents[1]!.id), 0.2, 1) : 1, store: 0, craft: 0, scars: inheritScars(parents), genes, plastic: inheritPlasticity(parents), ...extra });
    note(w, 'b', id); noteSighting(w, 'ev:birth', w.people[w.people.length - 1]!);
    for (const p of parents) { const share = NOVELTY.on && parents.length === 2 ? (p.sex === 'female' ? 1 : NOVELTY.FATHER) : 1; p.lastBirth = w.ticks; p.health = clamp(p.health - 0.2 * share, 0, 1); p.store *= 1 - 0.5 * share; }
  };
  const vigA = express(w, a, 'branching'), vigB = express(w, b, 'branching');
  // A pair who live together are together between the days the sampler happens to pick them: the chance is per day shared since they were last tried (CONCEIVE per day), so a bonded pair is not starved by how rarely its contact is drawn.
  const since = open ? Math.min(CONCEIVE_DAYS_MAX, w.ticks - (open.tried ?? open.tick)) : 0; if (open) open.tried = w.ticks;
  const conceives = 1 - (1 - Math.min(0.5, CONCEIVE * fertile([a, b]) * (0.6 + (vigA + vigB) * 0.4) * reproductiveEstablishment(w, [a, b]))) ** Math.max(1, since);
  if (open && a.sex !== 'clone' && b.sex !== 'clone' && a.sex !== b.sex && well(a) && well(b) && idle(a) && idle(b) && weatherOf(w, a.siteId, day) * Math.min(exposureLeft(w, a), exposureLeft(w, b)) > -0.1 && r() < conceives) { bear([a, b], r() < femaleOdds(w) ? 'female' : 'male', {}); return; }
  if (NOVELTY.on && !open && a.sex && b.sex && a.sex !== 'clone' && b.sex !== 'clone' && a.sex !== b.sex && well(a) && well(b) && idle(a) && idle(b) && !kinAversion(w, a.id, b.id)) {
    const pa = partnersOf(w, a), pb = partnersOf(w, b), novel = 1 - Math.max(0, Math.min(1, (aff[ab] ?? 0) / WARM_AT)), tie = pa.length || pb.length ? 1 : 0.5;
    if (r() < Math.min(0.25, CONCEIVE * NOVELTY.EXTRA * fertile([a, b]) * driveOf(w, a) * driveOf(w, b) * (0.3 + novel) * tie)) {
      for (const [x, y, ps] of [[a, b, pa], [b, a, pb]] as const) for (const cid of ps) { const c = w.people.find(q => q.id === cid); if (!c || c.id === y.id) continue; aff[`${c.id}>${x.id}`] = (aff[`${c.id}>${x.id}`] ?? 0) - NOVELTY.HURT; (c.grudge ??= {})[x.id] = Math.min(1, (c.grudge[x.id] ?? 0) + NOVELTY.GRUDGE); if (c.tr) c.tr.jeal = Math.min(1, c.tr.jeal + 0.3); ringOnce(x, w.ticks, 'strayed', y.id); ringOnce(c, w.ticks, 'wronged', x.id); NSTATS.strayed++; }
      NSTATS.extraKids++; bear([a, b], r() < femaleOdds(w) ? 'female' : 'male', {}); return;
    }
  }
  for (const c of [a, b]) if (c.sex === 'clone' && well(c) && c.health > 0.7 && c.store >= (FORAGE.real ? BUDDING_STORE_REAL : BUDDING_STORE) && idle(c) && r() < 0.05 * fertile([c]) * (0.6 + express(w, c, 'branching')) * reproductiveEstablishment(w, [c])) {
    bear([c], 'clone', { mutations: c.mutations ?? 0, lineId: c.lineId ?? c.id }); return;
  }
}

/** A death, with all that follows from it (native-mortality.ts also ends lives through here). */
export function die(w: NativeCivilization, p: NativePerson, cause: string) {
  if (p.diedAt !== undefined) return;
  p.diedAt = w.ticks; p.cause = cause; noteSighting(w, `ev:death:${p.cause}`, p); bequeath(w, p); witness(w, p);
  for (const x of w.bonds ?? []) if (!x.endedAt && (x.a === p.id || x.b === p.id)) x.endedAt = w.ticks;
  w.records.push({ id: `death:${p.id}`, parents: [p.id], step: w.ticks, domain: 'body', process: `died of ${p.cause}`, parts: ['template'], values: { health: 0, store: p.store }, reason: 'A body that is hurt or unfed past mending does not recover.' });
}
