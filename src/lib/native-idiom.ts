// How a person PHRASES what she says. Nothing here is a fixed house style: every habit of speech (the line she ends on, how she frames a custom, how she names a want) is one of many possible turns, and which one a person has comes from three things read off the record: the first people of her place (their accident of phrasing becomes the place's idiom), the parent she was raised by (a phrase is learned at a parent's knee, with drift), and chance. Places and lineages therefore drift apart in how they talk, the way they drift apart in what they forbid.
// The pools are the possible turns of phrase (an authored stock, like the lexicon's sounds); which turns a world keeps is its own.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { holdOf } from './native-coupling';
import { figurativeOdds, deedSymbolName } from './native-concepts';

const memo = new WeakMap<NativeCivilization, { n: number; by: Map<string, NativePerson>; founder: Map<string, string> }>();
function index(w: NativeCivilization) {
  let m = memo.get(w); if (m && m.n === w.people.length) return m;
  const by = new Map(w.people.map(p => [p.id, p])), founder = new Map<string, string>(), born = (p: NativePerson) => p.bornAt ?? -1e6 + (hash(p.id) % 1000);
  for (const p of w.people) { const f = founder.get(p.siteId); if (!f || born(p) < born(by.get(f)!)) founder.set(p.siteId, p.id); }
  m = { n: w.people.length, by, founder }; memo.set(w, m); return m;
}
const unit = (w: NativeCivilization, k: string) => (hash(`${w.descent.seed}:${k}`) % 10000) / 10000;

/** Which of n turns of phrase this person has for a slot: a parent's (copied with drift), the founders' of her place, or her own. */
export function idiom(w: NativeCivilization, p: NativePerson, slot: string, n: number, depth = 0): number {
  if (n <= 1) return 0; const m = index(w), roll = unit(w, `${p.id}:${slot}:src`);
  const parents = (p.parentIds ?? []).map(id => m.by.get(id)).filter((x): x is NativePerson => !!x);
  if (parents.length && roll < 0.55 && depth < 12) return idiom(w, parents[Math.floor(unit(w, `${p.id}:${slot}:par`) * parents.length)]!, slot, n, depth + 1);
  if (roll < 0.8 + 0.2 * holdOf(w, p.siteId)) { const f = m.by.get(m.founder.get(p.siteId) ?? ''); return Math.floor(unit(w, `${f?.id ?? p.siteId}:${slot}:own`) * n); }
  return Math.floor(unit(w, `${p.id}:${slot}:own`) * n);
}
/** A turn from the pool: her habitual one, or its neighbour when the mood takes her (r in 0..1 is the occasion). */
export function turn<T>(w: NativeCivilization, p: NativePerson, slot: string, pool: T[], r: number): T { const i = idiom(w, p, slot, pool.length); return pool[(i + (r > 0.72 ? 1 : 0)) % pool.length]!; }
/** Some places and lines round every telling off with a saying; some hardly ever do. The rate is her place's, bent by her. */
export function closes(w: NativeCivilization, p: NativePerson, r: number): boolean {
  const site = 0.1 + 0.75 * unit(w, `${w.people.length ? index(w).founder.get(p.siteId) ?? p.siteId : p.siteId}:closing`), own = (unit(w, `${p.id}:closing`) - 0.5) * 0.3; return r < Math.min(0.95, Math.max(0.05, site + own));
}

export const CLOSE: Record<string, string[]> = {
  skeptical: ['I say only what I saw.', 'I would not swear to more than that.', 'That is as far as I can go.', 'Ask me what I know and I will tell you; the rest is breath.', 'I was there for that much and no more.', 'Do not make it bigger than it was.', 'What I did not see, I leave.', 'Take that and weigh it yourself.'],
  synthetic: ['It fits with the rest of what has happened here.', 'It is one thread among the others.', 'Put it beside the other things and it makes sense.', 'Nothing here stands alone.', 'It belongs with what came before.', 'It was always going to join up with the rest.', 'Lay it next to the last one and you will see.', 'Everything here leans on something.'],
  dialectical: ['Some say it was right and some wrong, and I have held both.', 'There is a case for each side, and I have felt each.', 'It was right, and it was wrong, and I stay between.', 'Ask two of us and you will have two stories.', 'I argue it with myself most nights.', 'Whoever is certain was not there.', 'It cuts both ways and I have not stopped feeling both edges.', 'I could defend it, and I could damn it.'],
  necessitarian: ['Such a thing could only end so.', 'It could not have gone another way.', 'Given what we were, it was bound to come.', 'What happened had to happen.', 'The shape of it was fixed from the start.', 'Nothing else was left to be done.', 'We were walking toward it all along.', 'It came the way water comes downhill.'],
  questioning: ['I still do not know why it was done.', 'Why, I ask myself, and no answer comes.', 'I turn it over and find no bottom.', 'What was the reason? I would like to be told.', 'It sits with me as a question.', 'Perhaps someone knows. I do not.', 'I keep asking and it keeps being quiet.', 'There is a why in it that I have not found.'],
  harmonizing: ['It is well that it ended as it did.', 'In the end it settled, and that is good.', 'We are whole again, more or less.', 'It came out gently enough.', 'Things are mended, and I am glad.', 'Let it lie now; it has found its place.', 'What is done has made peace with itself.', 'We have come through it together.'],
  hermeneutical: ['So it is told, and so we keep it.', 'I give it as it was given to me.', 'This is how it was handed down.', 'It is in the telling that it lives.', 'I say it the way I heard it said.', 'Hold it as I hold it, and pass it on.', 'What it means is in how we tell it.', 'The old ones told it so, and I do not change their words.'],
};
export const NORM_FRAME: ((at: string, neg: string, bare: string) => string)[] = [
  (at, neg) => `At ${at} we ${neg}.`, (at, _n, bare) => `Here at ${at}, none of us will ${bare}.`, (at, _n, bare) => `It is not done at ${at}: ${bare}.`,
  (at, _n, bare) => `At ${at}, to ${bare} is left undone.`, (at, _n, bare) => `Among us at ${at}, no one would ${bare}.`, (at, _n, bare) => `At ${at}, ${bare}? Never.`,
];
export const MET_POOL: Record<string, string[]> = {
  ridicule: ['made light of it until it was felt', 'laughed at the doer until it stung', 'mocked the doer until the shame set in', 'teased it into shame'],
  shun: ['turned their backs and none would sit with the doer', 'left the doer to eat alone', 'would not speak to the doer or share a fire', 'closed the circle against the doer'],
  repair: ['made the doer put it right', 'set the doer to mend what was done', 'would not rest until the doer had made it good', 'had the doer pay it back'],
  expel: ['put the doer out', 'drove the doer from the place', 'sent the doer away with nothing', 'would not have the doer among them'],
  hide: ['kept it quiet among themselves', 'spoke of it to no one outside', 'buried it in silence', 'let it lie unsaid'],
  accuse: ['laid it on one they held against', 'named the one they already disliked', 'put it on a person none would defend', 'found someone to carry it'],
};
export const FELL_ME = ['and it fell on me', 'and I bore it', 'and it was I who paid', 'and it landed on me'];
export const FELL_KIN = ['and it fell on one of mine', 'and one of my own bore it', 'and it landed on my kin', 'and my kin paid for it'];
export const SAW_OPEN: ((at: string) => string)[] = [at => `I saw how it went at ${at} when`, at => `I was at ${at} when`, at => `I watched at ${at} as`, at => `I stood by at ${at} when`];
export const NORM_STRONG = ['No one here would think of it.', 'It does not cross anyone\'s mind.', 'A child knows it before she can walk.', 'It is simply not a thing.', 'We would sooner not speak of the doing.'];
export const NORM_WEAK = ['Most keep to it.', 'Mostly it holds.', 'It is kept, though not by all.', 'The most of us keep it, and the rest are watched.', 'It holds when people remember it.'];
export const NORM_FORGOTTEN = ['Why, no one now living saw it begin; we keep it because it is kept.', 'Nobody remembers the start of it. It was here before us.', 'It is older than any of us can say.', 'The beginning is gone; the custom stayed.', 'Ask why and you will get a shrug and the same answer: it is done.'];
export const NORM_INNER = ['I do not need them to tell me.', 'It is in me already.', 'I would stop myself before anyone spoke.', 'I carry the watching inside.'];
export const WANT_FRAME: ((x: string) => string)[] = [x => `What I want most is ${x}. I do not say so to everyone.`, x => `${x[0]!.toUpperCase()}${x.slice(1)}: that is what I would have. I keep it close.`, x => `If I am asked, I do not say it, but I want ${x}.`, x => `There is one thing I want, ${x}, and I tell few.`, x => `Under everything else is wanting ${x}.`, x => `I would give much for ${x}. I do not say so.`];
export const WANT_HELD: ((x: string) => string)[] = [x => `What I want is ${x}, and I have kept it down, and it has not gone.`, x => `I have pressed down the wish for ${x}. It does not stay pressed.`, x => `${x[0]!.toUpperCase()}${x.slice(1)}. I put it away and it comes back each season.`, x => `Wanting ${x} did not leave when I told it to.`];

// ---- Clause grammar: word choice and order, per place and lineage -------------------------------------------------------------
// A telling of a deed is built from parts (who, did, to what, where, why) and arranged the way THIS person's people arrange them: which word they use for the doing and the thing, whether the doer or the deed comes first, whether the verb sits before or after what it acts on, how a refusal is marked, whether "I" is dropped, whether the place comes first. Each is a habit that passes down like the sayings above, so settlements and lineages come to speak differently even in the same language, as dialects do. The rendering is English because the page is; the arrangement is the people's own.
type Kind = 'befoul' | 'poison' | 'infect' | 'take' | 'steal' | 'injure';
export const VERBS: Record<Kind, { v: [string, string][]; o: string[] }> = {
  befoul: { v: [['foul', 'fouled'], ['spoil', 'spoiled'], ['dirty', 'dirtied'], ['sour', 'soured'], ['taint', 'tainted']], o: ['the water', 'the drinking-water', 'what all drink', 'the place we draw from'] },
  poison: { v: [['poison', 'poisoned'], ['spike', 'spiked'], ['dose', 'dosed'], ['sicken', 'sickened']], o: ['another\'s food', 'another\'s bowl', 'a neighbour\'s meal', 'what another would eat'] },
  infect: { v: [['carry sickness to', 'carried sickness to'], ['bring sickness among', 'brought sickness among'], ['spread the sickness to', 'spread the sickness to'], ['sicken', 'sickened']], o: ['those who live close', 'the well ones', 'the next household', 'everyone nearby'] },
  take: { v: [['take', 'took'], ['lure away', 'lured away'], ['win', 'won'], ['steal', 'stole']], o: ['another\'s mate', 'one already bonded', 'what was another\'s by bond', 'a partner not free'] },
  steal: { v: [['take', 'took'], ['lift', 'lifted'], ['carry off', 'carried off'], ['pocket', 'pocketed'], ['help oneself to', 'helped themselves to']], o: ['what another had stored', 'another\'s store', 'the stored food of another', 'what was laid by'] },
  injure: { v: [['strike down', 'struck down'], ['hurt', 'hurt'], ['beat', 'beat'], ['wound', 'wounded'], ['lay low', 'laid low']], o: ['another', 'a neighbour', 'one of us', 'someone near'] },
};
/** A people whose speech has few thing-words: the deed is an event with a doer as one of its causes. */
export const PROCS: Record<Kind, string[]> = {
  befoul: ['a fouling of the drinking', 'a souring where the water runs', 'a spoiling of what is drunk'], poison: ['a sickening in the eating', 'a dosing of the meal', 'a spiking of what is eaten'],
  infect: ['a spreading of sickness among the near', 'a sickness passing close by', 'a carrying of illness to the next fire'], take: ['a drawing-away of a bond', 'a taking of the pairing', 'a winning of one already joined'],
  steal: ['a lifting of what was laid by', 'a taking from the store', 'a carrying-off of the keeping'], injure: ['a striking down', 'a hurting among us', 'a laying low'],
};
export const ORDERS = ['SOV', 'SOV', 'SOV', 'SOV', 'SOV', 'SVO', 'SVO', 'SVO', 'SVO', 'SVO', 'VSO', 'VSO', 'VSO'];
export interface Gram { proc: boolean; order: string; objFirst: boolean; neg: number; drop: number; place: number; why: number }
export function gramOf(w: NativeCivilization, p: NativePerson): Gram {
  const order = ORDERS[idiom(w, p, 'order', ORDERS.length)]!; return { proc: idiom(w, p, 'proc', 8) === 0, order, objFirst: order.indexOf('O') < order.indexOf('V'), neg: idiom(w, p, 'neg', 4), drop: idiom(w, p, 'drop', 3), place: idiom(w, p, 'place', 2), why: idiom(w, p, 'why', 2) };
}
const cap = (s: string) => s.replace(/^\S/, c => c.toUpperCase());
const WHYS: Record<string, string[]> = { spite: ['out of spite', 'from spite', 'in spite'], careless: ['out of carelessness', 'for lack of care', 'carelessly'], want: ['for want of a mate', 'wanting a mate', 'from the want of a mate'], need: ['out of need', 'from need', 'being in need'], rank: ['to be above the rest', 'to stand over the others', 'for standing'] };
const wordOf = (w: NativeCivilization, p: NativePerson, kind: Kind, k: 'v' | 'o'): any => { const pool = VERBS[kind][k] as any[]; return pool[idiom(w, p, `${k}:${kind}`, pool.length)]; };
/** The same parts arranged as her people arrange them, rendered as English a reader can follow: the order of doer, doing and thing becomes the frame English has for it. Doer first reads plainly; thing first ("the water, I fouled") puts the thing in front as a topic; verb first becomes a cleft ("it was I who fouled the water"); a doer her speech leaves out is left out. */
export function frameClause(g: Gram, c: { S?: string; V: string; O?: string }, at?: string, why?: string, present = false): string {
  const S = c.S ?? '', O = c.O ?? '', VO = [c.V, O].filter(Boolean).join(' ');
  let t: string;
  if (g.order === 'VSO' && S) t = `it ${present ? 'is' : 'was'} ${S} who ${VO}`;
  else if (g.objFirst && O && !/^(me|us|him|her|them)\b/.test(O)) t = S ? `${O}, ${S} ${c.V}` : `${O}, ${c.V}`;
  else t = [S, VO].filter(Boolean).join(' ');
  if (at) t = g.place === 1 ? `at ${at}, ${t}` : `${t} at ${at}`;
  if (why) t = g.why === 1 ? `${why}, ${t}` : `${t}, ${why}`;
  return t;
}
/** A deed as this person's people would put it: "I fouled the water at X, out of spite" in her order and words. mid: a clause inside a sentence (no capital). */
export function ren(w: NativeCivilization, p: NativePerson, who: string, kind: string, at?: string, motive?: string, mid = false, onMe = false): string {
  if (!(kind in VERBS)) return `${who} did something at ${at ?? 'here'}`;
  const sym = (w as { systems?: boolean }).systems ? deedSymbolName(w, p, kind, onMe) : undefined;
  if (sym && unit(w, `${p.id}:fig:${kind}:${who}:${at ?? ''}`) < figurativeOdds(w, p)) { const t = `${at ? `at ${at} ` : ''}it was ${sym}, through ${who === 'I' ? 'me' : who}`; const plain = `${who === 'I' ? 'I' : who} ${(wordOf(w, p, kind as Kind, 'v') as [string, string])[1]} ${wordOf(w, p, kind as Kind, 'o') as string}`; return `${mid ? t : cap(t)} [she means: ${plain}]`; }
  const g = gramOf(w, p);
  if (g.proc) { const pool = PROCS[kind as Kind], ev = pool[idiom(w, p, `proc:${kind}`, pool.length)]!; const t = `there was ${ev}${at ? ` at ${at}` : ''}, through ${who === 'I' ? 'me' : who}`; return mid ? t : cap(t); }
  const v = (wordOf(w, p, kind as Kind, 'v') as [string, string])[1], o = wordOf(w, p, kind as Kind, 'o') as string;
  const subj = who === 'I' && g.drop === 2 ? '' : who, why = motive && WHYS[motive] ? WHYS[motive]![idiom(w, p, `whyw:${motive}`, WHYS[motive]!.length)]! : '';
  const s = frameClause(g, { S: subj, V: v, O: o }, at, why);
  return mid ? s : cap(s);
}
/** What a place does not do, in a person's own arrangement: [full negated phrase after "we", the bare phrase]. */
export function negVp(w: NativeCivilization, p: NativePerson, kind: string, fallback: string): { neg: string; bare: string } {
  if (!(kind in VERBS)) return { neg: `do not ${fallback}`, bare: fallback };
  const g = gramOf(w, p); if (g.proc) { const pool = PROCS[kind as Kind]; return { neg: `let there be no ${pool[idiom(w, p, `proc:${kind}`, pool.length)]!.replace(/^an? /, '')}`, bare: '' }; }
  const v = (wordOf(w, p, kind as Kind, 'v') as [string, string])[0], o = wordOf(w, p, kind as Kind, 'o') as string, bare = `${v} ${o}`;
  const neg = [`do not ${v} ${o}`, `never ${v} ${o}`, `would not ${v} ${o}`, `will not ${v} ${o}`][g.neg]!;
  return { neg, bare };
}
