// Telos seeds GENERATED from a narrative grammar, not listed. A seed is a small story whose pieces
// come from structuralist accounts of how grand narratives are built, and whose ground is a fact the
// world's own history already settled. Same (world seed, index), same seed. Standalone: wired into
// nothing, registered nowhere.
//
// Sources (author, work and year are from memory and have not yet been checked against the texts):
//  - Greimas, Sémantique structurale (1966): a story's roles are six actants -- subject, object,
//    sender, receiver, helper, opponent. Greimas & Rastier (1968): the semiotic square -- a term (S1),
//    its contrary (S2), and the complex terms "both" and "neither" that sit between them.
//  - Lévi-Strauss, "The Structural Study of Myth" (1955): myth is a set of oppositions worked through
//    a MEDIATING term that is partly each pole. Here: the square's complex terms.
//  - Propp, Morphology of the Folktale (1928): a story is an ORDERED run of functions (lack, struggle,
//    victory, liquidation of the lack, return), the order fixed and the content free.
//  - Todorov, Grammaire du Décaméron (1969): a story moves from an equilibrium through a disruption
//    to a new equilibrium (the same, or a changed one).
//  - Bremond, Logique du récit (1973): every step is a fork; the story is one path through what could
//    have gone either way. Here: four endings, picked by the seed.
// The oppositions themselves, their labels and the mapping from a term to a testable need are this
// engine's own authoring, not scholarship. So is the rule that a seed begins where the history put
// the people (the "sender" is the history's own fact), and the revision order below.
import { hash, rng } from '../library';
import { globCascade } from '../glob-cascade';
import { biology, type Biology } from '../organism-lineage';
import { fillFree, type Filled } from '../free-attributes';
import { planetaryAffordanceOf, type PlanetaryAffordanceVector } from '../planetary-affordance';
import { positSapientBody, type PositedBody } from '../sapient-body';
import type { AmnesiacState } from '../amnesiac';
import { readWorld, type WorldReading } from './world-reading';
import { checkNeed, type NeedCheck, type NeedStatus } from './trial';
import type { Need } from './telos';

export interface History { worldSeed: number; pav: PlanetaryAffordanceVector; world: WorldReading; body: PositedBody; free: Filled[]; sexual: boolean; bio: Biology }
export function historyOf(worldSeed: number): History {
  const pav = planetaryAffordanceOf({ worldSeed } as unknown as AmnesiacState), world = readWorld(pav);
  const body = positSapientBody(worldSeed, world.carrying);
  const free = fillFree(worldSeed, undefined, { world, body, pav }, {}, ['birth']);
  const bio = biology(worldSeed, globCascade(worldSeed, pav));
  return { worldSeed, pav, world, body, free, sexual: bio.origin?.established !== undefined, bio };
}

type Pole = 'a' | 'b';
export interface Term { label: string; need?: Need }
export interface Opposition {
  id: string;
  /** The history fact that makes this a real opposition in this world. */
  fact: (h: History) => string;
  a: Term; b: Term;
  /** The square's complex terms. A mediator is built from the pole the history gave, so `both` asks only for that pole's need (the contrary is held as a figure, not a fact); `neither` asks for none. (Engine posit.) */
  both: string; neither: string;
  /** Which pole the history gives. Undefined: the history says nothing yet (the opposition can still be an object or helper). */
  given?: (h: History) => Pole;
}

export const OPPOSITIONS: readonly Opposition[] = [
  { id: 'flame', fact: h => h.world.fire.why, a: { label: 'a flame kept alive', need: 'open-fire' }, b: { label: 'a hearth gone cold' },
    both: 'a flame banked under ash', neither: 'a warmth with no fire in it', given: h => h.world.fire.value ? 'a' : 'b' },
  { id: 'turn', fact: h => h.world.cycle.why, a: { label: 'a turn of time that can be counted', need: 'regular-cycle' }, b: { label: 'time with no turn in it' },
    both: 'a turn kept by the body, not the sky', neither: 'a turn that is only remembered', given: h => h.world.cycle.value === 'regular' ? 'a' : 'b' },
  { id: 'mark', fact: h => h.world.persistence.why, a: { label: 'a mark that lasts', need: 'lasting-marks' }, b: { label: 'a mark that must be remade' },
    both: 'a mark whose remaking is an office', neither: 'a mark that is only spoken', given: h => h.world.persistence.value === 'lasting' ? 'a' : 'b' },
  { id: 'way', fact: h => h.world.persistence.why, a: { label: 'a way that stays', need: 'lasting-route' }, b: { label: 'a way that is gone unless walked' },
    both: 'a way kept open by walking', neither: 'a way known only by report', given: h => h.world.persistence.value === 'lasting' ? 'a' : 'b' },
  { id: 'word', fact: h => `${h.world.carrying.why.sound}; ${h.world.carrying.why.sight}`, a: { label: 'a word that is heard', need: 'heard-signal' }, b: { label: 'a word that is seen', need: 'seen-signal' },
    both: 'a word both sung and shown', neither: 'a word that is only felt', given: h => h.body.channels.includes('voice') || h.body.channels.includes('click') ? 'a' : 'b' },
  { id: 'young', fact: h => `young are ${h.body.rearing}, and ${h.world.persistence.why}`, a: { label: 'young that come in a clutch', need: 'egg-laying' }, b: { label: 'young born one at a time' },
    both: 'a clutch carried in the body', neither: 'young who are brought in from elsewhere', given: h => h.free.find(f => f.id === 'birth')?.value === 'egg-clutch' ? 'a' : 'b' },
  { id: 'kin', fact: h => h.sexual ? 'exchange took hold in this world\'s biology' : 'exchange never took hold in this world\'s biology', a: { label: 'descent from two', need: 'paired-kin' }, b: { label: 'descent from one', need: 'clone-line' },
    both: 'a line that is both one and two', neither: 'a line that is chosen, not born', given: h => h.sexual ? 'a' : 'b' },
  // The history says nothing about these yet: they can be an object or a helper, never the ground.
  { id: 'count', fact: () => 'no count is modelled yet', a: { label: 'a count with a first and a last', need: 'ordinal-count' }, b: { label: 'a heap that is not counted' },
    both: 'a count that is only a rhythm', neither: 'a count that is only a name' },
  { id: 'house', fact: () => 'no settlement is modelled yet', a: { label: 'a house raised by all', need: 'shared-building' }, b: { label: 'a house held by one' },
    both: 'a house raised by all and held by one', neither: 'a house that is only a place' },
];
const opp = (id: string) => OPPOSITIONS.find(o => o.id === id)!;
const GROUNDED = OPPOSITIONS.filter(o => o.given);

export type Arc = 'restoration' | 'mediation' | 'reversal' | 'dissolution';
/** Propp's functions, in his order, as the engine uses them for each ending. */
const FUNCTIONS: Record<Arc, readonly string[]> = {
  restoration: ['lack', 'struggle', 'victory', 'liquidation of the lack', 'return'],
  mediation: ['lack', 'struggle', 'mediation', 'liquidation of the lack'],
  reversal: ['lack', 'struggle', 'defeat', 'new equilibrium'],
  dissolution: ['lack', 'struggle', 'defeat', 'nothing held'],
};
export interface Held { arc: Arc; label: string; needs: Need[] }
export interface Story {
  /** Greimas's actants. */
  actants: { subject: string; object: string; sender: string; receiver: string; helper?: string; opponent: string };
  opposition: string; helperOpposition?: string;
  /** Propp's functions, in order. */
  functions: readonly string[];
  /** Todorov: where they begin and where they end. */
  begin: string; end: Held;
}
export interface CheckedNeed extends NeedCheck { }
export interface GeneratedSeed {
  id: string; statement: string; needs: Need[]; story: Story;
  /** The seed as first generated, kept when the history forced a change. */
  firstStatement?: string;
  revisions: string[];
  checks: CheckedNeed[]; reachable: NeedStatus;
  /** What makes two seeds the same shape (for counting divergence). */
  shape: string;
}

const uniq = <T>(xs: T[]) => [...new Set(xs)];
function endOf(arc: Arc, o: Opposition, g: Pole, r: () => number): Held {
  const c: Pole = g === 'a' ? 'b' : 'a';
  switch (arc) {
    case 'restoration': return { arc, label: o[g].label, needs: o[g].need ? [o[g].need!] : [] };
    case 'reversal': return { arc, label: o[c].label, needs: o[c].need ? [o[c].need!] : [] };
    case 'mediation': return r() < 0.5 ? { arc, label: o.both, needs: o[g].need ? [o[g].need!] : [] } : { arc, label: o.neither, needs: [] };
    case 'dissolution': return { arc, label: `neither ${o.a.label} nor ${o.b.label}`, needs: [] };
  }
}

function tell(h: History, o: Opposition, g: Pole, helper: { o: Opposition; pole: Pole } | undefined, end: Held): { statement: string; story: Story; needs: Need[] } {
  const c: Pole = g === 'a' ? 'b' : 'a', G = o[g].label, C = o[c].label;
  const aid = helper ? `; with ${helper.o[helper.pole].label} to aid them` : '';
  const close = end.arc === 'restoration' ? `In the end they hold ${G} again.`
    : end.arc === 'mediation' ? `In the end they hold ${end.label}, which is wholly neither ${G} nor ${C}.`
    : end.arc === 'reversal' ? `In the end they hold ${C}, and ${G} is gone from their keeping.`
    : `In the end they hold neither ${G} nor ${C}.`;
  const statement = `Because ${o.fact(h)}, the people begin holding ${G}. Set against it is ${C}${aid}. ${close}`;
  const needs = uniq([...(o[g].need ? [o[g].need!] : []), ...end.needs, ...(helper?.o[helper.pole].need ? [helper.o[helper.pole].need!] : [])]);
  const story: Story = {
    actants: { subject: 'the people', object: end.label, sender: o.fact(h), receiver: 'the people', ...(helper ? { helper: helper.o[helper.pole].label } : {}), opponent: C },
    opposition: o.id, ...(helper ? { helperOpposition: helper.o.id } : {}), functions: FUNCTIONS[end.arc], begin: G, end,
  };
  return { statement, story, needs };
}

/** What a need comes to in this world. The birth need is checked against a free attribute filled WITH the suggestion, as the trial sheet does. */
function check(h: History, need: Need): NeedCheck {
  if (need === 'paired-kin') return h.sexual ? { need, status: 'met', why: 'exchange took hold in the biology: descent from two' } : { need, status: 'unmet', why: 'exchange never took hold in the biology: this world\'s living things are clones', revise: 'read descent as a clone line, from one' };
  if (need === 'clone-line') return !h.sexual ? { need, status: 'met', why: 'exchange never took hold in the biology: descent from one' } : { need, status: 'unmet', why: 'exchange took hold in the biology: descent is from two', revise: 'read descent as from two' };
  const free = need === 'egg-laying' ? fillFree(h.worldSeed, undefined, { world: h.world, body: h.body, pav: h.pav }, { birth: 'egg-clutch' }, ['birth']) : h.free;
  return checkNeed(need, h.world, h.body, free);
}

/** Generate seed number `index` for a world, check it against the history, revise it if the history refuses it. */
export function generateSeed(h: History, index: number): GeneratedSeed {
  const r = rng(hash(`${h.worldSeed}:narrative:${index}`));
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
  const o = pick(GROUNDED), g = o.given!(h);
  const others = OPPOSITIONS.filter(x => x.id !== o.id);
  const helper = r() < 0.7 ? { o: pick(others), pole: (r() < 0.5 ? 'a' : 'b') as Pole } : undefined;
  const arcs: Arc[] = ['restoration', 'mediation', 'reversal', 'dissolution'];
  const first = tell(h, o, g, helper, endOf(pick(arcs), o, g, r));
  const revisions: string[] = [];
  let cur = first, curHelper = helper;
  const run = (t: typeof first) => t.needs.map(n => check(h, n));
  let checks = run(cur);
  // Revision, in order: drop an unreachable helper; then fall back along the arcs (reversal -> a "neither"
  // mediation -> dissolution), the story giving way, never the history.
  const unmet = () => checks.filter(c => c.status === 'unmet');
  if (unmet().length && curHelper && helper && cur.story.actants.helper) {
    const hn = helper.o[helper.pole].need;
    if (hn && unmet().some(c => c.need === hn)) { revisions.push(`dropped the aid of ${helper.o[helper.pole].label}: ${unmet().find(c => c.need === hn)!.why}`); curHelper = undefined; cur = tell(h, o, g, undefined, cur.story.end); checks = run(cur); }
  }
  for (const next of ['mediation-neither', 'dissolution'] as const) {
    if (!unmet().length) break;
    const bad = unmet()[0]!;
    revisions.push(`the ending "${cur.story.end.label}" is refused (${bad.need}: ${bad.why}); the story now ends in ${next === 'dissolution' ? 'nothing held' : `${o.neither}`}`);
    cur = tell(h, o, g, curHelper, next === 'dissolution' ? endOf('dissolution', o, g, r) : { arc: 'mediation', label: o.neither, needs: [] });
    checks = run(cur);
  }
  const reachable: NeedStatus = checks.some(c => c.status === 'unmet') ? 'unmet' : checks.some(c => c.status === 'open') ? 'open' : 'met';
  return { id: `${h.worldSeed}:${index}`, statement: cur.statement, needs: cur.needs, story: cur.story, ...(revisions.length ? { firstStatement: first.statement } : {}), revisions, checks, reachable,
    shape: `${o.id}/${cur.story.end.arc}/${cur.story.helperOpposition ?? '-'}` };
}
export const generateSeeds = (h: History, n: number) => Array.from({ length: n }, (_, i) => generateSeed(h, i));

export function renderSeed(s: GeneratedSeed): string {
  const L = [`SEED ${s.id} [${s.shape}] -- ${s.reachable}`, `  ${s.statement}`, `  functions: ${s.story.functions.join(' > ')}`,
    `  actants: subject ${s.story.actants.subject}; object ${s.story.actants.object}; opponent ${s.story.actants.opponent}${s.story.actants.helper ? `; helper ${s.story.actants.helper}` : ''}`];
  for (const c of s.checks) L.push(`  ${c.status.padEnd(5)} ${c.need} -- ${c.why}`);
  for (const v of s.revisions) L.push(`  REVISED: ${v}`);
  if (s.firstStatement) L.push(`  first posited: ${s.firstStatement}`);
  return L.join('\n');
}

/** A seed posited BEFORE any history exists, for the hidden telos that steers a descent: the same
 *  grammar with nothing grounding it (the opening pole is drawn, not given by the world), so what it
 *  asks for does not depend on the IAS and the world can bend it afterwards. Nothing is checked here;
 *  that is the descent's job. `key` is any string (the descent passes its seed id). */
export interface PostedGoal { statement: string; needs: Need[]; shape: string }
export function postGoal(key: string, index: number): PostedGoal {
  const r = rng(hash(`${key}:posted-goal:${index}`));
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
  const o = pick(OPPOSITIONS), g: Pole = r() < 0.5 ? 'a' : 'b', c: Pole = g === 'a' ? 'b' : 'a';
  const helperO = pick(OPPOSITIONS.filter(x => x.id !== o.id)), hp: Pole = r() < 0.5 ? 'a' : 'b', withHelper = r() < 0.7;
  const arc = pick(['restoration', 'mediation', 'reversal', 'dissolution'] as const);
  const end = endOf(arc, o, g, r);
  const close = arc === 'restoration' ? `hold ${o[g].label} again` : arc === 'mediation' ? `hold ${end.label}, wholly neither ${o[g].label} nor ${o[c].label}` : arc === 'reversal' ? `hold ${o[c].label}, ${o[g].label} gone from their keeping` : `hold neither ${o[g].label} nor ${o[c].label}`;
  const needs = uniq<Need>([...(o[g].need ? [o[g].need!] : []), ...end.needs, ...(withHelper && helperO[hp].need ? [helperO[hp].need!] : [])]);
  return { statement: `A people holding ${o[g].label}, with ${o[c].label} set against it${withHelper ? ` and ${helperO[hp].label} to aid them`: ''}, come to ${close}.`, needs, shape: `${o.id}/${arc}/${withHelper ? helperO.id : '-'}` };
}
