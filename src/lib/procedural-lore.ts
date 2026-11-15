import { hash, rng } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { residentRuntime } from './grn';

/**
 * Hearth lore: a resident retells what they actually lived, heard or saw through their own lens, and the retelling is allowed to
 * fabricate. Bartlett's operations (omission, conventionalisation, rationalisation, importation) transform real seeds into tales.
 * Every tale names the seed it grew from and is labelled as a tale; tales are derived on demand and never saved, never ledger
 * evidence, never authority. Different seeds, lenses and recursion depths give each resident hundreds of distinct tellings.
 */
export type TaleGenre = 'hearth tale' | 'rumour' | 'trade superstition' | 'grievance';
export interface Tale { id: string; genre: TaleGenre; title: string; paragraphs: string[]; seed: string; operations: string[]; /** Teller's narrative β (gene network): how far they dramatize. */ beta: number }

interface Seed { text: string; source: string; withName?: string; tick: number }
const nameOf = (s: AmnesiacState, id?: string) => { const c = id ? s.characters.find(x => x.id === id) : undefined; return c?.entries.find(e => e.field === 'Name')?.value as string | undefined; };
const field = (c: CharacterCard, f: string) => c.entries.find(e => e.field === f)?.value as string | undefined;

function seedsOf(s: AmnesiacState, c: CharacterCard): Seed[] {
  const out: Seed[] = [];
  for (const e of c.life?.log ?? []) out.push({ text: e.text, source: `lived · tick ${e.tick}`, ...(nameOf(s, e.withId) ? { withName: nameOf(s, e.withId)! } : {}), tick: e.tick });
  for (const r of [...(c.recollections ?? []), ...(c.lasting ?? [])]) out.push({ text: r.text, source: `remembered · ${r.cite}`, ...(nameOf(s, r.withId) ? { withName: nameOf(s, r.withId)! } : {}), tick: r.tick });
  for (const st of c.life?.stories ?? []) out.push({ text: st.text, source: `heard (${st.held})`, ...(nameOf(s, st.fromId) ? { withName: nameOf(s, st.fromId)! } : {}), tick: st.tick });
  for (const t of c.life?.tales ?? []) out.push({ text: t, source: 'a tale they keep', tick: 0 });
  for (const e of s.world?.events ?? []) if (e.witnesses?.includes(c.id) || e.actorId === c.id || e.targetId === c.id) out.push({ text: e.text, source: `witnessed · ${e.citation.cite}`, ...(nameOf(s, e.actorId !== c.id ? e.actorId : e.targetId) ? { withName: nameOf(s, e.actorId !== c.id ? e.actorId : e.targetId)! } : {}), tick: e.tick ?? 0 });
  if (c.memory) out.push({ text: c.memory.text, source: `their memory · ${c.memory.citation.cite}`, tick: 0 });
  return out.filter(x => x.text && x.text.length > 8);
}

const LENS: Record<string, { agent: string[]; moral: string[]; open: string[] }> = {
  provision: { agent: ['the hungry season', 'a thief of stores', 'the soil itself'], moral: ['A full store forgives nothing; an empty one remembers everything.', 'Whoever counts the grain counts the dead.'], open: ['When the stores were low', 'In the lean months'] },
  mastery: { agent: ['a careless hand', 'the tool that turned', 'an older maker'], moral: ['The work keeps what the worker forgets.', 'A crooked edge tells on its maker.'], open: ['At the bench', 'Before the work was finished'] },
  kinship: { agent: ['a cousin who would not speak', 'the dead grandmother', 'the house across the way'], moral: ['Blood keeps its own ledger.', 'No one is a stranger who has eaten at your fire.'], open: ['Among our own', 'When the family still met'] },
  autonomy: { agent: ['those who give orders', 'the watcher on the road', 'a council that decided too fast'], moral: ['Every rule hides a person who wanted it.', 'Walk your own track and the ground answers.'], open: ['Before anyone told us how', 'Out past the last house'] },
  reverence: { agent: ['the old ones under the hill', 'a sign in the water', 'the first reader'], moral: ['What is forgotten still watches.', 'Nothing falls that was not first loosened.'], open: ['In the time before counting', 'When the signs were still clear'] },
  restitution: { agent: ['the one who never paid', 'a broken promise', 'the ruling that went wrong'], moral: ['A debt walks after the debtor.', 'Wrongs settle like silt; they do not leave.'], open: ['After the wrong was done', 'The year nobody was answered'] },
};
const GENRES: TaleGenre[] = ['hearth tale', 'rumour', 'trade superstition', 'grievance'];
const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
const clip = (t: string) => t.replace(/\s+/g, ' ').replace(/[.。]+$/, '').slice(0, 220);

/** Tell tale number `n` (0-based). The same resident and n always tell the same tale; higher n reaches deeper, more recursive retellings. */
export function tellTale(s: AmnesiacState, c: CharacterCard, n: number): Tale | null {
  const seeds = seedsOf(s, c); if (!seeds.length) return null;
  // Narrative β from the gene network: low β tells close to what happened, high β fabricates agency and grows the tale.
  const beta = residentRuntime(s, c).rt.beta, bk = Math.min(1, beta / 4);
  const r = rng(hash(`${c.id}:tale:${n}`)), seed = seeds[Math.floor(r() * seeds.length)]!;
  const lens = LENS[c.life?.drive ?? 'reverence'] ?? LENS['reverence']!, trade = field(c, 'Occupation') ?? 'their work';
  const genre = pick(r, GENRES), depth = 1 + Math.floor(n / Math.max(1, seeds.length)) + (r() < 0.15 + 0.5 * bk ? 1 : 0);
  const others = s.characters.filter(x => x.id !== c.id && x.communityId === c.communityId && !x.diedAt);
  const imported = seed.withName ?? (others.length ? nameOf(s, pick(r, others).id) : undefined);
  const place = s.places.length ? pick(r, s.places).name : 'the old ground';
  const agent = pick(r, lens.agent), ops: string[] = [];
  const p: string[] = [];
  p.push(`${pick(r, lens.open)}, ${clip(seed.text).replace(/^./, x => x.toLowerCase())}.`);
  if (r() < 0.3 + 0.5 * bk) { ops.push('omission'); p.push(`They leave out how it began. "That part doesn't matter," they say, "what matters is what came after."`); }
  ops.push('conventionalisation');
  p.push(`They tell it the way a ${trade} would: ${pick(r, ['as a thing that bent before it broke', 'as a measure that came up short', 'as a knot that would not hold', 'as a fire that took too long to catch'])}.`);
  if (r() < 0.2 + 0.8 * bk) { ops.push('rationalisation'); p.push(`"It was ${agent}," they insist. ${genre === 'rumour' ? 'Others have said so, they claim, though they will not say who.' : genre === 'grievance' ? 'They have not forgiven it, and say so twice.' : 'Everyone at the fire knows it, they say.'}`); }
  if (imported && (seed.withName || r() < 0.2 + 0.8 * bk)) { ops.push('importation'); p.push(`${imported} is in it now${seed.withName ? '' : ', though nothing says they were there'}, standing by ${place}${genre === 'trade superstition' ? ', touching the tool before the work, as one must' : ''}.`); }
  for (let d = 1; d < depth; d++) { ops.push('retelling'); p.push(pick(r, [`Told again, it grows: by now there were ${2 + Math.floor(r() * 5)} of them, and it happened at night.`, `In this telling the sign came first, and the trouble only followed it.`, `They half-remember that someone else told it better, and borrow that ending.`])); }
  p.push(pick(r, lens.moral));
  const title = `${genre[0]!.toUpperCase()}${genre.slice(1)}: ${clip(seed.text).split(' ').slice(0, 6).join(' ')}…`;
  return { beta, id: `${c.id}:tale:${n}`, genre, title, paragraphs: p, seed: `${clip(seed.text)} (${seed.source})`, operations: [...new Set(ops)] };
}

/** How many distinct tellings this resident can give: seeds × genres × lens agents, before recursion. */
export const repertoireSize = (s: AmnesiacState, c: CharacterCard) => seedsOf(s, c).length * GENRES.length * 3;
