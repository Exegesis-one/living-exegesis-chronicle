// Ways of taking an edge on another person (default off, `EDGE.on`). Where people look for an advantage in how they deal with each other, what they do is not one thing. It is a LEVER (what is done:
// short-weighing, free-riding, a slander, a gift that binds) used on a DIMENSION of something both have a stake in (its quantity, its quality, who knows, who owes, who is held in esteem), in an ARENA
// where their interests meet (a swap, a share-out, shared work, the common stock, what is known, standing, courtship, aid, a coalition, a feast, a debt), in a MODE of concealment (open, covert,
// deniable, through another, put off). The ways are the combinations the three allow, so the catalogue is generated, not listed (`EDGES`, `edgeReport`), and each lever and arena carries the
// scholarship it is taken from. Nothing is a thief or a cheat: each person looks, now and then, at who is near and what could be had, weighs the gain against the chance of being seen and what follows
// (a grudge, lost trust, a taking back, the place hearing of it), her conscience for kin and friends, and what has paid her before; she does what weighs best. A way that pays is repeated and a way that
// is caught is learned from.
// The other side learns too. For each LEVER a person has a WARD (how well she sees it done to her) and a WILE (how well she does it unseen), each learned from what happens to her: robbed by one lever she
// watches for that lever; caught with one she learns to hide it better or to turn to another. Takers drift to the levers the places have not warded, and wards follow, which is the quarrel that does not
// end; the young start at half their parents' skill, so it ratchets. Rates are this engine's posits, bounded. Every lever's and arena's source is from memory and to be checked against the texts.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { juvenile } from './native-grammar';
import { slight } from './native-grievance';
import { lensOf } from './native-inner';
import { mindOf } from './native-mind';
import { ADV, standings } from './native-advantage';
import { vigOf, ingenuity } from './native-vigilance';
import { foundFromCoalition, stepFactions } from './native-factions';

export const EDGE = { on: false, EVERY: 40, P: 0.25, LOOK: 4, EXPLORE: 0.1, CONSC: 0.25, LOSS: 0.6, DETECT: 1.5, HIT: 0.3, HEAR: 0.35, OK: 0.08, CAUGHT: 0.25, KIN: 0.5, FORGET: 0.9995, RET: 0.5, FRICTION: 0.2, INTEREST: 0.3, LEARN: 0.2, KEEP: 400, REP: 1, REPAIR: 0.6, QUORUM: 0.3, THRESH: 0.06, LEVY: 0.25, SHUN: 200, GOSSIP: 0.4, POLITICS: true, ACCESS: true, SUSPECT: 0.5, SUSP: 0.03, Z: 1, WRONGS: 1.5, COOL: 400, BURDEN: 0.03, CRAFT: true, OBS: 0.8, DEVISE: 0.35, COPYD: 0.25, COPYW: 0.15, STEP: 0.7, COVER: 0.5, SAT: 0.5, RELATED: true };
export type Dim = 'quantity' | 'quality' | 'information' | 'obligation' | 'timing' | 'share' | 'access' | 'labour' | 'credit' | 'commons' | 'skill' | 'standing' | 'guilt' | 'regard' | 'mate' | 'aid' | 'coalition' | 'store';
export type Mode = 'open' | 'covert' | 'deniable' | 'deputed' | 'delayed';
export type Kind = 'take' | 'esteem' | 'bind';
/** What is at stake in each dimension (a share of the other's store for goods; a shift in esteem for the rest), and the word the way is named by. */
export const DIMS: Record<Dim, { noun: string; stake: number }> = {
  quantity: { noun: 'count', stake: 0.10 }, quality: { noun: 'quality', stake: 0.06 }, information: { noun: 'knowledge', stake: 0.05 }, obligation: { noun: 'obligation', stake: 0.06 }, timing: { noun: 'timing', stake: 0.04 },
  share: { noun: 'share', stake: 0.12 }, access: { noun: 'access', stake: 0.05 }, labour: { noun: 'work', stake: 0.05 }, credit: { noun: 'credit', stake: 0.04 }, commons: { noun: 'common stock', stake: 0.06 },
  skill: { noun: 'know-how', stake: 0.04 }, standing: { noun: 'standing', stake: 0.05 }, guilt: { noun: 'blame', stake: 0.03 }, regard: { noun: 'regard', stake: 0.04 }, mate: { noun: 'partner', stake: 0.06 },
  aid: { noun: 'help', stake: 0.08 }, coalition: { noun: 'band', stake: 0.05 }, store: { noun: 'store', stake: 0.08 },
};
const A = (id: string, inn: string, dims: Dim[], src: string) => ({ id, in: inn, dims, src });
export const ARENAS = [
  A('swap', 'a swap', ['quantity', 'quality', 'information', 'obligation', 'timing', 'store'], 'Sahlins 1972 (reciprocity); Mauss 1925'),
  A('shareout', 'the share-out', ['quantity', 'share', 'access', 'timing', 'aid'], 'Kaplan & Hill 1985, Gurven 2004 (food sharing); Peterson 1993'),
  A('work', 'shared work', ['labour', 'credit', 'timing', 'quality'], 'Olson 1965 (collective action); Scott 1985'),
  A('commons', 'the common stock', ['commons', 'access', 'quantity'], 'Hardin 1968; Ostrom 1990'),
  A('lore', 'what is known', ['information', 'skill', 'access', 'credit'], 'Whiten & Byrne 1988; Henrich 2016 (cultural learning)'),
  A('standing', 'standing', ['standing', 'guilt', 'regard', 'credit'], 'Goffman 1959; Dunbar 1996; Bourdieu 1986'),
  A('courtship', 'courtship', ['mate', 'standing', 'regard'], 'Buss 1988; Schmitt & Buss 2001'),
  A('aid', 'a time of need', ['aid', 'obligation', 'regard'], 'Trivers 1971; Arrow 1963 (moral hazard)'),
  A('band', 'the band', ['coalition', 'standing', 'access'], 'Boehm 1999; Wrangham & Peterson 1996'),
  A('feast', 'a feast', ['standing', 'quantity', 'obligation'], 'Hayden 2014; Mauss 1925'),
  A('debt', 'a debt', ['obligation', 'store', 'timing'], 'Graeber 2011; Sahlins 1972'),
  A('ground', 'the ground', ['access', 'commons'], 'Bailey 1969 (stratagems and spoils)'),
] as { id: string; in: string; dims: Dim[]; src: string }[];
const L = (id: string, g: string, k: Kind, dims: Dim[], y: number, c: number, o: number, modes: Mode[], src: string) => ({ id, g, k, dims, y, c, o, modes, src });
/** y = how much of the stake it gets; c = what it costs her to do; o = how easily the other sees it done. */
export const LEVERS = [
  L('shortweigh', 'short-weighing', 'take', ['quantity', 'share'], 0.9, 0.1, 0.5, ['covert', 'deniable', 'delayed'], 'Trivers 1971 (subtle cheating)'),
  L('passoff', 'passing off poorer goods', 'take', ['quality'], 0.8, 0.1, 0.35, ['covert', 'deniable'], 'Akerlof 1970 (lemons)'),
  L('misreport', 'misreporting', 'take', ['quantity', 'information', 'access', 'aid'], 0.6, 0.1, 0.3, ['covert', 'deniable', 'deputed'], 'Whiten & Byrne 1988 (tactical deception)'),
  L('withhold', 'withholding', 'take', ['information', 'skill', 'share', 'aid'], 0.5, 0.05, 0.25, ['covert', 'deniable'], 'Whiten & Byrne 1988 (concealment); Scott 1990 (hidden transcript)'),
  L('freeride', 'free-riding', 'take', ['labour', 'commons', 'coalition'], 0.7, 0.05, 0.45, ['covert', 'deniable'], 'Olson 1965; Hardin 1968'),
  L('footdrag', 'foot-dragging', 'take', ['labour', 'timing'], 0.5, 0.05, 0.5, ['deniable', 'covert'], 'Scott 1985 (weapons of the weak)'),
  L('pilfer', 'pilfering', 'take', ['store', 'share', 'commons', 'quantity'], 0.8, 0.15, 0.4, ['covert', 'deputed', 'delayed'], 'Scott 1985'),
  L('overdraw', 'taking past a fair share of', 'take', ['commons', 'share'], 0.9, 0.1, 0.55, ['open', 'covert'], 'Hardin 1968; Ostrom 1990'),
  L('grab', 'grabbing first the best of', 'take', ['share', 'access'], 0.8, 0.05, 0.8, ['open'], 'Hawkes 1993 (tolerated theft)'),
  L('demand', 'demanding', 'take', ['share', 'store', 'aid'], 0.7, 0.05, 1, ['open'], 'Peterson 1993; Blurton Jones 1984 (demand sharing)'),
  L('feign', 'feigning need of', 'take', ['aid', 'share', 'store'], 0.6, 0.1, 0.3, ['deniable', 'covert'], 'Goffman 1959; Scott 1985 (dissimulation)'),
  L('bluff', 'bluffing strength over', 'take', ['share', 'access', 'store'], 0.6, 0.15, 0.6, ['open', 'deniable'], 'Schelling 1960; Dawkins & Krebs 1978'),
  L('coerce', 'taking by threat', 'take', ['store', 'share', 'access'], 1, 0.3, 1, ['open'], 'Wrangham & Peterson 1996; Boehm 1999 (dominance)'),
  L('stall', 'stalling over', 'take', ['timing', 'obligation'], 0.4, 0.05, 0.4, ['deniable'], 'Schelling 1960'),
  L('sabotage', 'spoiling a rival\'s', 'take', ['labour', 'store', 'credit'], 0.5, 0.25, 0.3, ['covert', 'deputed', 'delayed'], 'Scott 1985'),
  L('gatekeep', 'gatekeeping', 'take', ['access', 'information', 'skill'], 0.7, 0.1, 0.6, ['open', 'deniable'], 'Bailey 1969; Bourdieu 1986'),
  L('misdirect', 'misdirecting over', 'take', ['information', 'access'], 0.5, 0.1, 0.3, ['covert', 'deputed'], 'Whiten & Byrne 1988 (distraction)'),
  L('baitswitch', 'bait and switch on', 'take', ['quality', 'quantity', 'obligation'], 0.9, 0.2, 0.35, ['covert', 'delayed'], 'Goffman 1952 (cooling the mark); Maurer 1940'),
  L('hoard', 'hoarding to sell dear', 'take', ['store', 'quantity', 'commons'], 0.7, 0.1, 0.5, ['covert', 'open'], 'Cialdini 1984 (scarcity); Akerlof 1970'),
  L('exaggerate', 'exaggerating a loss of', 'take', ['aid', 'store'], 0.6, 0.1, 0.35, ['deniable', 'covert'], 'Arrow 1963 (moral hazard)'),
  L('misteach', 'teaching it wrong:', 'take', ['skill', 'information'], 0.4, 0.1, 0.2, ['covert', 'deniable'], 'Whiten & Byrne 1988'),
  L('renege', 'defaulting on', 'take', ['obligation', 'store'], 0.8, 0.1, 0.6, ['open', 'deniable', 'delayed'], 'Trivers 1971; Axelrod 1984'),
  L('falsepromise', 'promising without meaning to keep', 'take', ['obligation', 'coalition', 'mate'], 0.6, 0.1, 0.3, ['covert', 'deniable'], 'Schelling 1960; Frank 1988'),
  L('claimcredit', 'claiming the credit for', 'take', ['credit', 'standing'], 0.5, 0.05, 0.5, ['open', 'deniable'], 'Goffman 1959'),
  L('kinfavour', 'tilting toward kin', 'take', ['share', 'aid'], 0.5, 0, 0.4, ['open', 'deniable'], 'Hamilton 1964; Boehm 1999'),
  L('flatter', 'flattering for', 'esteem', ['regard', 'standing', 'information'], 0.4, 0.05, 0.3, ['open', 'covert'], 'Jones 1964 (ingratiation); Cialdini 1984 (liking)'),
  L('boast', 'boasting of', 'esteem', ['standing', 'mate', 'credit'], 0.5, 0.1, 0.9, ['open'], 'Zahavi 1975; Veblen 1899; Goffman 1959'),
  L('slander', 'slandering over', 'esteem', ['standing', 'regard', 'guilt'], 0.6, 0.15, 0.4, ['covert', 'deputed', 'deniable'], 'Dunbar 1996; Boehm 1999; Wiessner 2005'),
  L('shun', 'rallying to shun over', 'esteem', ['standing', 'access', 'coalition'], 0.7, 0.2, 0.7, ['open', 'deputed'], 'Boehm 1999 (levelling); Williams 2007 (ostracism)'),
  L('scapegoat', 'laying the blame for', 'esteem', ['guilt', 'standing'], 0.6, 0.15, 0.5, ['open', 'deniable'], 'Girard 1972'),
  L('vouch', 'getting others to vouch for', 'esteem', ['standing', 'regard', 'information'], 0.4, 0.1, 0.3, ['covert', 'deputed'], 'Cialdini 1984 (social proof)'),
  L('divide', 'dividing them over', 'esteem', ['coalition', 'regard'], 0.6, 0.15, 0.2, ['covert', 'deputed'], 'Machiavelli 1532; Whiten & Byrne 1988 (manipulation)'),
  L('poach', 'courting away', 'esteem', ['mate'], 0.6, 0.15, 0.4, ['covert', 'deniable'], 'Schmitt & Buss 2001 (mate poaching)'),
  L('showgift', 'giving to be seen giving', 'esteem', ['standing', 'obligation'], 0.5, 0.2, 0.9, ['open'], 'Hayden 2014; Mauss 1925'),
  L('bindgift', 'giving to bind', 'bind', ['obligation', 'regard', 'standing'], 0.8, 0.2, 0.9, ['open'], 'Mauss 1925; Sahlins 1972; Wiessner 1982 (hxaro)'),
  L('lend', 'lending at a return', 'bind', ['obligation', 'store'], 0.7, 0.15, 0.8, ['open', 'deniable'], 'Graeber 2011; Sahlins 1972'),
  L('patron', 'making dependants over', 'bind', ['labour', 'obligation', 'aid'], 0.7, 0.2, 0.7, ['open', 'deniable'], 'Wolf 1966; Bailey 1969'),
] as { id: string; g: string; k: Kind; dims: Dim[]; y: number; c: number; o: number; modes: Mode[]; src: string }[];
/** How much of the other's seeing a mode leaves, and what is left to her if seen (a deniable act is suspected, not proved). */
const MODE: Record<Mode, { see: number; blame: number; word: string }> = { open: { see: 1, blame: 1, word: 'openly' }, covert: { see: 0.45, blame: 1, word: 'covertly' }, deniable: { see: 0.65, blame: 0.4, word: 'deniably' }, deputed: { see: 0.35, blame: 0.5, word: 'through another' }, delayed: { see: 0.3, blame: 0.8, word: 'later' } };
export interface Edge { key: string; arena: string; dim: Dim; lever: string; mode: Mode; name: string; kind: Kind; src: string }
/** Every way the arenas, dimensions, levers and modes allow. */
export const EDGES: Edge[] = (() => { const out: Edge[] = []; for (const a of ARENAS) for (const d of a.dims) for (const l of LEVERS) if (l.dims.includes(d)) for (const m of l.modes) out.push({ key: `${a.id}/${d}/${l.id}/${m}`, arena: a.id, dim: d, lever: l.id, mode: m, name: `${l.g} the ${DIMS[d].noun} in ${a.in}, ${MODE[m].word}`, kind: l.k, src: `${l.src}; ${a.src}` }); return out; })();
const LV = new Map(LEVERS.map(l => [l.id, l])), ARENA = new Map(ARENAS.map(a => [a.id, a]));
export const ESTATS = { tries: 0, done: 0, seen: 0, taken: 0, esteem: 0, bound: 0, retaliated: 0, byEdge: {} as Record<string, number>, byLever: {} as Record<string, { n: number; seen: number }>, byArena: {} as Record<string, number>, taught: 0, repaid: 0, reneged: 0, byMode: {} as Record<string, number[]>, devised: 0, copiedWard: 0, copiedWile: 0, toldWile: 0, byBucket: {} as Record<string, number[]>, suspected: 0, sanctions: 0, levied: 0, backed: 0, repairs: 0, refused: 0, leaders: {} as Record<string, number> };
export interface EdgeSkill { q: Record<string, number>; ward: Record<string, number>; wile: Record<string, number>; taught?: true; acts?: number; caught?: number; wrongs?: number }
export interface Debt { by: string; to: string; amt: number; t: number }
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:edge:${k.join(':')}`) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const sk = (p: NativePerson): EdgeSkill => (p.edge ??= { q: {}, ward: {}, wile: {} });
const aff = (w: NativeCivilization, a: string, b: string) => (w.affinity ?? {})[`${a}>${b}`] ?? 0;
const bump = (w: NativeCivilization, a: string, b: string, d: number) => { const m = (w.affinity ??= {}); m[`${a}>${b}`] = (m[`${a}>${b}`] ?? 0) + d; };
/** How far an arena is really in play between two people, from what they hold and where they stand (0 = not at all). */
function inPlay(w: NativeCivilization, arena: string, a: NativePerson, b: NativePerson, here: NativePerson[], rank: Map<string, { rank: number }>, debt: boolean): number {
  const reg = aff(w, b.id, a.id), open = (a.shunUntil ?? 0) > (w.eco?.tick ?? 0) ? 0.25 : c01(0.7 + 2 * reg), sa = a.store ?? 0, sb = b.store ?? 0, e = w.eco?.sites[a.siteId], ra = rank.get(a.id)?.rank ?? 0.5, rb = rank.get(b.id)?.rank ?? 0.5;
  if (EDGE.ACCESS && arena !== 'standing' && arena !== 'band' && open < 1 && u(w, 'refuse', a.id, b.id, w.eco?.tick ?? 0) > open) { ESTATS.refused++; return 0; }
  switch (arena) {
    case 'swap': return sa > 0.05 && sb > 0.05 ? 0.6 + 0.4 * Math.max(0, aff(w, a.id, b.id)) : 0; case 'shareout': return here.length >= 3 ? 0.5 : 0.2; case 'work': return sa > 0 ? 0.5 : 0.2;
    case 'commons': return e ? 0.3 + 0.7 * (1 - c01(e.plants)) : 0.3; case 'lore': return c01(0.15 + 0.2 * Math.abs((a.skills?.length ?? 0) - (b.skills?.length ?? 0))); case 'standing': return rb > ra ? 0.7 : 0.25;
    case 'courtship': return a.sex && b.sex && a.sex !== b.sex ? 0.3 : 0; case 'aid': return (a.health ?? 1) < 0.6 || (b.health ?? 1) < 0.6 ? 0.7 : 0.1; case 'band': return here.length >= 4 ? 0.5 : 0.1;
    case 'feast': return sa > 0.5 ? 0.35 : 0.1; case 'debt': return debt ? 0.9 : 0.1; case 'ground': return w.sites.length > 1 ? 0.25 : 0.1; default: return 0.2;
  }
}
/** What the people here, on the whole, think of her: the mean of their regard (affinity) for her. */
export function repute(w: NativeCivilization, p: NativePerson, here: NativePerson[]): number { let t = 0, n = 0; for (const q of here) if (q.id !== p.id) { t += aff(w, q.id, p.id); n++; } return n ? t / n : 0; }
/** Regard relative to the place: her repute less the mean of everyone's, in units of the spread, so a place that is warm throughout does not hide the one who is cooler. */
export function relRepute(w: NativeCivilization, p: NativePerson, here: NativePerson[]): number { const rs = here.map(q => repute(w, q, here)), m = rs.reduce((x, y) => x + y, 0) / rs.length, sd = Math.sqrt(rs.reduce((x, y) => x + (y - m) ** 2, 0) / rs.length) || 1; return (repute(w, p, here) - m) / Math.max(sd, 0.05); }
/** How much she has to lose by being thought ill of: more where she has friends and standing among many. */
const dependence = (w: NativeCivilization, p: NativePerson, here: NativePerson[]) => { let f = 0; for (const q of here) if (q.id !== p.id && aff(w, q.id, p.id) > 0.1) f++; return 0.3 + Math.min(1, f / Math.max(2, here.length - 1)); };
const kinOf = (a: NativePerson, b: NativePerson) => !!(a.parentIds?.includes(b.id) || b.parentIds?.includes(a.id) || (a.parentIds?.length && a.parentIds.some(x => b.parentIds?.includes(x))));
/** The best defence (ward) and the best ruse (wile) of each lever known at each place: a defence is only as good as it is against the best ruse about, and the reverse (Red Queen: van Valen 1973; Dawkins & Krebs 1978). */
const BEST = new Map<string, Record<string, { ward: number; wile: number; mean: number }>>();
/** Levers that are near kin in how they work: a guard against one also checks its relatives, and a practised hand carries over (Whiten & Byrne 1988 group deceptions by function; Goffman 1952 on the con). */
const FAMILIES = [['shortweigh', 'passoff', 'baitswitch', 'misreport', 'hoard', 'exaggerate'], ['pilfer', 'overdraw', 'grab', 'freeride', 'footdrag', 'sabotage'], ['demand', 'coerce', 'bluff', 'feign'], ['slander', 'shun', 'scapegoat', 'divide', 'vouch', 'flatter', 'boast', 'claimcredit', 'showgift'], ['misdirect', 'misteach', 'withhold', 'gatekeep'], ['renege', 'falsepromise', 'stall'], ['bindgift', 'lend', 'patron', 'poach', 'kinfavour']];
const KIN = new Map<string, string[]>(); for (const f of FAMILIES) for (const l of f) KIN.set(l, f.filter(x => x !== l));
const reach = (m: Record<string, number>, l: string) => { let v = m[l] ?? 0; if (EDGE.RELATED) for (const x of KIN.get(l) ?? []) v = Math.max(v, EDGE.COVER * (m[x] ?? 0)); return v; };
/** How much of a lever's yield is left where its defence is widespread. */
const left = (site: string, l: string) => EDGE.CRAFT ? 1 - EDGE.SAT * (BEST.get(site)?.[l]?.mean ?? 0) : 1;
/** The chance the other sees it done. */
export function seesIt(b: NativePerson, a: NativePerson, edge: Edge): number {
  const l = LV.get(edge.lever)!, kb = sk(b), ka = sk(a), best = BEST.get(b.siteId)?.[edge.lever], ward = reach(kb.ward, edge.lever) / (1 + (EDGE.CRAFT ? EDGE.OBS * (best?.wile ?? 0) : 0)), wile = reach(ka.wile, edge.lever) / (1 + (EDGE.CRAFT ? EDGE.OBS * (best?.ward ?? 0) : 0));
  return Math.min(0.97, l.o * MODE[edge.mode].see * Math.max(0.2, 1 + EDGE.DETECT * (ward - wile)) * (0.6 + 0.8 * vigOf(b)));
}
export function stepEdges(w: NativeCivilization, tick: number) {
  if (!EDGE.on || tick % EDGE.EVERY || !w.sites.length) return;
  const live = w.people.filter(p => p.diedAt === undefined), by = new Map(w.people.map(p => [p.id, p])), bySite = new Map<string, NativePerson[]>();
  for (const p of live) if (!juvenile(p, tick)) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  const stand = standings(w, bySite), debts = (w.debts ??= []), log = (w.edgeLog ??= []);
  // debts fall due: a debtor repays out of what she has, or does not
  for (let i = debts.length - 1; i >= 0; i--) { const d = debts[i]!, a = by.get(d.by), b = by.get(d.to); if (!a || !b || a.diedAt !== undefined || b.diedAt !== undefined) { debts.splice(i, 1); continue; } if (tick - d.t < 120 || u(w, 'due', i, tick) > 0.3) continue; const pay = Math.min(d.amt, (b.store ?? 0) * 0.5); if (pay > 0.003) { b.store = (b.store ?? 0) - pay; a.store = (a.store ?? 0) + pay; d.amt -= pay; ESTATS.repaid++; if (d.amt < 0.003) debts.splice(i, 1); } }
  for (const p of live) { const k = p.edge; if (k) { for (const x of Object.keys(k.ward)) k.ward[x] = k.ward[x]! * EDGE.FORGET; for (const x of Object.keys(k.wile)) k.wile[x] = k.wile[x]! * EDGE.FORGET; }
    if (!k?.taught && p.bornAt !== undefined && tick - p.bornAt >= 200 && p.parentIds?.length) { const ps = p.parentIds.map(i => by.get(i)).filter((x): x is NativePerson => !!x), m = sk(p); for (const f of ['ward', 'wile'] as const) for (const ps_ of ps) for (const [x, v] of Object.entries(ps_.edge?.[f] ?? {})) m[f][x] = Math.max(m[f][x] ?? 0, EDGE.KIN * v / ps.length); m.taught = true; ESTATS.taught++; } }
  if (EDGE.CRAFT) for (const [site, here] of bySite) { const best: Record<string, { ward: number; wile: number; mean: number }> = {};
    for (const p of here) { const k = p.edge; if (!k) continue; for (const [l, v] of Object.entries(k.ward)) (best[l] ??= { ward: 0, wile: 0, mean: 0 }).ward = Math.max(best[l]?.ward ?? 0, v); for (const [l, v] of Object.entries(k.wile)) (best[l] ??= { ward: 0, wile: 0, mean: 0 }).wile = Math.max(best[l]?.wile ?? 0, v); }
    for (const l of Object.keys(best)) best[l]!.mean = here.reduce((t, p) => t + (p.edge ? reach(p.edge.ward, l) : 0), 0) / here.length;
    BEST.set(site, best);
    // learning from one another: a defence is shown freely, a ruse only to those one trusts (a secret, Whiten & Byrne 1988; Henrich 2016 on copying the successful)
    for (const p of here) { const me = sk(p), peers = here.filter(q => q.id !== p.id && q.edge);
      for (const l of Object.keys(best)) { const mine = me.ward[l] ?? 0, mw = me.wile[l] ?? 0, ing = ingenuity(p);
        if (peers.length && u(w, 'cw', p.id, l, tick) < EDGE.COPYD * ing) { const q = peers[Math.floor(u(w, 'cwq', p.id, l, tick) * peers.length)]!, theirs = q.edge!.ward[l] ?? 0; if (theirs > mine + 0.05) { me.ward[l] = mine + EDGE.STEP * (theirs - mine); ESTATS.copiedWard++; } }
        if (peers.length && u(w, 'cl', p.id, l, tick) < EDGE.COPYW * ing) { const q = peers[Math.floor(u(w, 'clq', p.id, l, tick) * peers.length)]!, theirs = q.edge!.wile[l] ?? 0; if (theirs > mw + 0.05 && aff(w, p.id, q.id) > 0.2 && aff(w, q.id, p.id) > 0.1) { me.wile[l] = mw + EDGE.STEP * (theirs - mw); ESTATS.copiedWile++; ESTATS.toldWile++; } } } } }
  for (const [site, here] of bySite) { if (here.length < 2) continue;
    for (const a of here) { const st = stand.get(a.id), M = mindOf(w, a), L = lensOf(w, a); if (!st || u(w, 'look', a.id, tick) > EDGE.P * (0.4 + st.want) * (0.5 + M.drive.pow + M.drive.ach) * (0.5 + (L.acuity ?? 0.5))) continue;
      const rep0 = EDGE.REP ? Math.max(-1, Math.min(1, relRepute(w, a, here) / 2)) : 0, dep = dependence(w, a, here), others = here.filter(q => q.id !== a.id), targets = [...others].sort((x, y) => u(w, 'tg', a.id, x.id, tick) - u(w, 'tg', a.id, y.id, tick)).slice(0, EDGE.LOOK), me = sk(a); let best: { e: Edge; b: NativePerson; ev: number } | undefined, any: { e: Edge; b: NativePerson }[] = [];
      for (const b of targets) { const owes = debts.some(d => (d.by === a.id && d.to === b.id) || (d.by === b.id && d.to === a.id)), plays = new Map(ARENAS.map(x => [x.id, inPlay(w, x.id, a, b, here, stand, owes)])), kin = kinOf(a, b) ? 1 : 0, friend = Math.max(0, aff(w, a.id, b.id));
        for (const e of EDGES) { const pl = plays.get(e.arena)!; if (pl <= 0) continue; const l = LV.get(e.lever)!, stake = DIMS[e.dim].stake * ((b.store ?? 0) + 0.2) * pl, ps = seesIt(b, a, e), gain = stake * l.y * left(site, e.lever), ev = gain * (1 - ps) - ps * EDGE.LOSS * (0.5 * stake + 0.03) * MODE[e.mode].blame - l.c * stake - EDGE.CONSC * (kin * 0.1 + friend * 0.05) - ps * MODE[e.mode].blame * EDGE.REP * dep * 0.05 * (e.kind === 'take' ? 1 : 0.4) + (e.kind !== 'take' && rep0 < 0 ? EDGE.REPAIR * (-rep0) * 0.1 * l.y : 0) + 0.3 * (me.q[e.key] ?? 0);
          if (u(w, 'x', a.id, b.id, e.key, tick) < 0.05) any.push({ e, b }); if (!best || ev > best.ev) best = { e, b, ev }; } }
      let pick = best; if (u(w, 'explore', a.id, tick) < EDGE.EXPLORE && any.length) { const r = any[Math.floor(u(w, 'xr', a.id, tick) * any.length)]!; pick = { e: r.e, b: r.b, ev: 1 }; } if (!pick || pick.ev <= 0) continue;
      ESTATS.tries++; const { e, b } = pick, l = LV.get(e.lever)!, kb = sk(b), pl = inPlay(w, e.arena, a, b, here, stand, false), stake = DIMS[e.dim].stake * ((b.store ?? 0) + 0.2) * pl, saw = u(w, 'saw', a.id, b.id, e.key, tick) < seesIt(b, a, e);
      let moved = 0; if (e.kind === 'take') { moved = Math.min(b.store ?? 0, stake * l.y * left(site, e.lever)); b.store = (b.store ?? 0) - moved; a.store = (a.store ?? 0) + moved * (1 - EDGE.FRICTION); ESTATS.taken += moved; }
      else if (e.kind === 'bind') { const g = Math.min(a.store ?? 0, stake * l.y); a.store = (a.store ?? 0) - g; b.store = (b.store ?? 0) + g; debts.push({ by: a.id, to: b.id, amt: g * (1 + EDGE.INTEREST), t: tick }); moved = g; ESTATS.bound += g; bump(w, b.id, a.id, 0.03); }
      else { const hearers = others.filter(q => q.id !== b.id); for (const q of hearers) { const belief = 0.5 + 0.5 * Math.max(0, aff(w, q.id, a.id)); if (['slander', 'shun', 'scapegoat', 'divide', 'poach'].includes(e.lever)) bump(w, q.id, b.id, -0.04 * belief * l.y); else bump(w, q.id, a.id, 0.03 * belief * l.y); } ESTATS.esteem++; moved = 0; }
      ESTATS.done++; me.acts = (me.acts ?? 0) + 1; { const bk = (ESTATS.byBucket[e.lever] ??= [0, 0, 0, 0]); bk[Math.min(3, Math.floor(tick / 6000))]!++; } { const h = (ESTATS.byMode[e.mode] ??= [0, 0, 0, 0, 0, 0, 0, 0]); h[Math.min(7, Math.floor(tick / 3000))]!++; } if (e.kind !== 'take' && rep0 < 0) ESTATS.repairs++; ESTATS.byEdge[e.key] = (ESTATS.byEdge[e.key] ?? 0) + 1; ESTATS.byArena[e.arena] = (ESTATS.byArena[e.arena] ?? 0) + 1; const bl = (ESTATS.byLever[e.lever] ??= { n: 0, seen: 0 }); bl.n++;
      let net = moved * (1 - EDGE.FRICTION) - l.c * stake;
      if (saw) { if (EDGE.CRAFT) { if (u(w, 'dv', b.id, e.key, tick) < EDGE.DEVISE * ingenuity(b)) { kb.ward[e.lever] = c01((kb.ward[e.lever] ?? 0) + 0.15); ESTATS.devised++; } if (u(w, 'dw', a.id, e.key, tick) < EDGE.DEVISE * ingenuity(a)) { me.wile[e.lever] = c01((me.wile[e.lever] ?? 0) + 0.15); ESTATS.devised++; } } me.caught = (me.caught ?? 0) + 1; me.wrongs = (me.wrongs ?? 0) + (e.kind === 'take' ? 1 : 0.5) * MODE[e.mode].blame; bl.seen++; ESTATS.seen++; const ing = ingenuity(b); kb.ward[e.lever] = c01((kb.ward[e.lever] ?? 0) + EDGE.HIT * ing * (1 - (kb.ward[e.lever] ?? 0))); me.wile[e.lever] = c01((me.wile[e.lever] ?? 0) + EDGE.CAUGHT * ingenuity(a) * (1 - (me.wile[e.lever] ?? 0)));
        slight(w, b, a.id, 0.3 * MODE[e.mode].blame * (e.kind === 'esteem' ? 0.7 : 1), `edge:${e.key}`); bump(w, b.id, a.id, -0.08 * MODE[e.mode].blame); const ret = e.kind === 'take' ? Math.min(a.store ?? 0, EDGE.RET * moved * (0.5 + (b.health ?? 1))) : 0; if (ret > 0.003) { a.store = (a.store ?? 0) - ret; b.store = (b.store ?? 0) + ret; ESTATS.retaliated++; net -= ret; }
        for (const q of others) if (q.id !== b.id && u(w, 'hear', q.id, a.id, e.key, tick) < 0.4) { const kq = sk(q); kq.ward[e.lever] = c01((kq.ward[e.lever] ?? 0) + EDGE.HEAR * EDGE.HIT * ingenuity(q) * (1 - (kq.ward[e.lever] ?? 0))); bump(w, q.id, a.id, -0.04 * MODE[e.mode].blame); }
        if (e.kind === 'bind') { const di = debts.findIndex(d => d.by === a.id && d.to === b.id && d.t === tick); if (di >= 0 && u(w, 'bk', a.id, tick) < 0.5) debts.splice(di, 1); } }
      else { if (e.kind === 'take' && moved > 0.003 && EDGE.SUSPECT && u(w, 'susp', b.id, a.id, tick) < EDGE.SUSPECT * (0.5 + c01(0.5 - aff(w, b.id, a.id)))) { ESTATS.suspected++; me.wrongs = (me.wrongs ?? 0) + 0.3; bump(w, b.id, a.id, -EDGE.SUSP * MODE[e.mode].blame); for (const q of others) if (q.id !== b.id && u(w, 'sg', q.id, a.id, tick) < EDGE.GOSSIP * 0.5) bump(w, q.id, a.id, -0.5 * EDGE.SUSP); }
        me.wile[e.lever] = c01((me.wile[e.lever] ?? 0) + EDGE.OK * ingenuity(a) * (1 - (me.wile[e.lever] ?? 0))); if (e.kind === 'take') kb.ward[e.lever] = c01((kb.ward[e.lever] ?? 0) + 0.3 * EDGE.HIT * ingenuity(b) * (1 - (kb.ward[e.lever] ?? 0)) * (stake > 0.02 ? 1 : 0)); }
      me.q[e.key] = (me.q[e.key] ?? 0) + EDGE.LEARN * (net * 20 - (me.q[e.key] ?? 0)); log.push({ t: tick, a: a.id, b: b.id, e: e.key, saw, moved: +moved.toFixed(3) }); if (log.length > EDGE.KEEP) log.shift(); void ADV; }
  }
  if (EDGE.POLITICS) stepPolitics(w, tick, bySite, debts.length);
  stepFactions(w, tick);
}
const COOL = new Map<string, number>();
/** What the faction politics hold outside the world (the per-site cooldown), so a world can be saved and resumed. */
export const edgeState = () => Object.fromEntries(COOL); export const setEdgeState = (o: Record<string, number>) => { COOL.clear(); for (const [k, v] of Object.entries(o)) COOL.set(k, v); };
export const PSTATS = { checks: 0, quorumFailed: 0, factions: [] as number[], bigFaction: 0 };
/** Politics, from the ways above and nothing laid on top. Where a taker's name has fallen low among the people she lives with (her `repute`) and enough of those she has wronged can act together (a quorum, with the best-regarded of them leading), they act: they take part of her store between them, shun her for a while, and cling closer to one another for it (Boehm 1999, reverse dominance; Wiessner 2005, norm enforcement by gossip; Wrangham 1999, coalitionary control). Nobody is appointed; a leader is whoever the wronged hold in highest regard, and a faction is whoever holds together by regard. */
function stepPolitics(w: NativeCivilization, tick: number, bySite: Map<string, NativePerson[]>, nDebts: number) {
  void nDebts;
  for (const [site, here] of bySite) { if (here.length < 4) continue; PSTATS.checks++; for (const p of here) if (p.edge?.wrongs) p.edge.wrongs *= 0.9;
    let worst: NativePerson | undefined, wr = 0; for (const p of here) { const r = relRepute(w, p, here); if (r < wr) { wr = r; worst = p; } }
    if (worst && wr < -EDGE.Z && (worst.edge?.wrongs ?? 0) >= EDGE.WRONGS && (worst.shunUntil ?? 0) <= tick && tick >= (COOL.get(site) ?? 0)) {
      const mine = (q: NativePerson) => { let t = 0, n = 0; for (const o of here) if (o.id !== q.id && o.id !== worst!.id) { t += aff(w, q.id, o.id); n++; } return n ? t / n : 0; };
      const sup = here.filter(q => q.id !== worst!.id && aff(w, q.id, worst!.id) < mine(q) - 0.05);
      if (sup.length < Math.max(2, Math.ceil(EDGE.QUORUM * (here.length - 1)))) { PSTATS.quorumFailed++; }
      else { const lead = sup.reduce((x, y) => (repute(w, y, here) > repute(w, x, here) ? y : x)), take = (worst.store ?? 0) * EDGE.LEVY; worst.store = (worst.store ?? 0) - take; for (const q of sup) q.store = (q.store ?? 0) + take / sup.length; worst.shunUntil = tick + EDGE.SHUN; COOL.set(site, tick + EDGE.COOL); worst.edge!.wrongs = 0; for (const q of sup) q.store = Math.max(0, (q.store ?? 0) * (1 - EDGE.BURDEN)); ESTATS.sanctions++; ESTATS.levied += take; ESTATS.backed += sup.length; ESTATS.leaders[lead.id] = (ESTATS.leaders[lead.id] ?? 0) + 1; foundFromCoalition(w, lead, sup, tick);
        for (let i = 0; i < sup.length; i++) { bump(w, sup[i]!.id, lead.id, 0.04); for (let j = i + 1; j < sup.length; j++) { bump(w, sup[i]!.id, sup[j]!.id, 0.02); bump(w, sup[j]!.id, sup[i]!.id, 0.02); } }
        // the wronged are not fond of her afterwards; those who sided with her are not fond of the leader
        for (const q of here) if (!sup.includes(q) && q.id !== worst.id && aff(w, q.id, worst.id) > 0.1) bump(w, q.id, lead.id, -0.03); } }
    if (tick % (EDGE.EVERY * 5) === 0) { const par = new Map<string, string>(); const find = (x: string): string => { let r = x; while (par.get(r) !== r) r = par.get(r)!; return r; }; for (const p of here) par.set(p.id, p.id); for (const a of here) for (const b of here) if (a.id < b.id && aff(w, a.id, b.id) > 0.12 && aff(w, b.id, a.id) > 0.12) par.set(find(a.id), find(b.id)); const sizes = new Map<string, number>(); for (const p of here) sizes.set(find(p.id), (sizes.get(find(p.id)) ?? 0) + 1); const real = [...sizes.values()].filter(n => n >= 3); PSTATS.factions.push(real.length); PSTATS.bigFaction = Math.max(PSTATS.bigFaction, ...real, 0); } }
}
/** What the catalogue holds and how many of its ways have been used. */
export function edgeReport(w?: NativeCivilization) {
  const srcs = new Set<string>(); for (const l of LEVERS) srcs.add(l.src); for (const a of ARENAS) srcs.add(a.src); const used = Object.keys(ESTATS.byEdge).length, lv = new Set(Object.keys(ESTATS.byLever));
  return { ways: EDGES.length, levers: LEVERS.length, arenas: ARENAS.length, dims: Object.keys(DIMS).length, sources: srcs.size, used, leversUsed: lv.size, byKind: { take: EDGES.filter(e => e.kind === 'take').length, esteem: EDGES.filter(e => e.kind === 'esteem').length, bind: EDGES.filter(e => e.kind === 'bind').length }, ...(w ? {} : {}) };
}
void ARENA;
