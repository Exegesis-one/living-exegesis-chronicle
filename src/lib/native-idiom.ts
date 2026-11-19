// How a person PHRASES what she says. Nothing here is a fixed house style: every habit of speech (the line she ends on, how she frames a custom, how she names a want) is one of many possible turns, and which one a person has comes from three things read off the record: the first people of her place (their accident of phrasing becomes the place's idiom), the parent she was raised by (a phrase is learned at a parent's knee, with drift), and chance. Places and lineages therefore drift apart in how they talk, the way they drift apart in what they forbid.
// The pools are the possible turns of phrase (an authored stock, like the lexicon's sounds); which turns a world keeps is its own.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';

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
  if (roll < 0.8) { const f = m.by.get(m.founder.get(p.siteId) ?? ''); return Math.floor(unit(w, `${f?.id ?? p.siteId}:${slot}:own`) * n); }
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
export const NORM_FRAME: ((at: string, not: string) => string)[] = [
  (at, not) => `At ${at} we do not ${not}.`, (at, not) => `Here at ${at}, none of us will ${not}.`, (at, not) => `It is not done at ${at}, to ${not}.`,
  (at, not) => `We of ${at} leave off ${not.replace(/^(\w+)/, '$1ing')}.`, (at, not) => `${at} does not ${not}, and that is all.`, (at, not) => `To ${not}, at ${at}? No.`,
];
export const NORM_STRONG = ['No one here would think of it.', 'It does not cross anyone\'s mind.', 'A child knows it before she can walk.', 'It is simply not a thing.', 'We would sooner not speak of the doing.'];
export const NORM_WEAK = ['Most keep to it.', 'Mostly it holds.', 'It is kept, though not by all.', 'The most of us keep it, and the rest are watched.', 'It holds when people remember it.'];
export const NORM_FORGOTTEN = ['Why, no one now living saw it begin; we keep it because it is kept.', 'Nobody remembers the start of it. It was here before us.', 'It is older than any of us can say.', 'The beginning is gone; the custom stayed.', 'Ask why and you will get a shrug and the same answer: it is done.'];
export const NORM_INNER = ['I do not need them to tell me.', 'It is in me already.', 'I would stop myself before anyone spoke.', 'I carry the watching inside.'];
export const WANT_FRAME: ((x: string) => string)[] = [x => `What I want most is ${x}. I do not say so to everyone.`, x => `${x[0]!.toUpperCase()}${x.slice(1)}: that is what I would have. I keep it close.`, x => `If I am asked, I do not say it, but I want ${x}.`, x => `There is one thing I want, ${x}, and I tell few.`, x => `Under everything else is wanting ${x}.`, x => `I would give much for ${x}. I do not say so.`];
export const WANT_HELD: ((x: string) => string)[] = [x => `What I want is ${x}, and I have kept it down, and it has not gone.`, x => `I have pressed down the wish for ${x}. It does not stay pressed.`, x => `${x[0]!.toUpperCase()}${x.slice(1)}. I put it away and it comes back each season.`, x => `Wanting ${x} did not leave when I told it to.`];
