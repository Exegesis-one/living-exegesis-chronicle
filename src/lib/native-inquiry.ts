// Asking about a word. Any name in a telling can be asked about; the questions offered are only those this teller can answer from
// what she knows (a person she has no history with offers little; one who wronged her offers what they did and what she thinks of them).
// The answers are the same beats the stories are made of, selected by what was asked, and each answer is again marked up so a word in
// it can be asked about in turn.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { storyOf, beatText, introPerson, refName, type Beat } from './native-story';
import { introPlace, introFood } from './native-introduce';
import { conceptFeeling } from './native-concepts';
import { juvenile } from './native-grammar';

export interface Span { text: string; ref?: string }
export interface Question { id: string; label: string }
export interface Reply { ref: string; question: string; spans: Span[]; text: string }
type Kind = 'person' | 'place' | 'life';
const kindOf = (ref: string): Kind | undefined => ref.startsWith('person:') ? 'person' : ref.startsWith('place:') ? 'place' : ref.startsWith('life:') ? 'life' : undefined;
// Each question: its words, and the kinds of beat that answer it (or a composed answer). Offered only when there is something to say.
const ASK: Record<Kind, { id: string; label: string; kinds?: string[] }[]> = {
  person: [{ id: 'who', label: 'Who is that?' }, { id: 'did', label: 'What did they do?', kinds: ['deed'] }, { id: 'think', label: 'What do you think of them?' },
    { id: 'taught', label: 'What did they teach you?', kinds: ['taught'] }, { id: 'family', label: 'Who are their people?', kinds: ['kin', 'kids', 'mate', 'bond', 'age'] },
    { id: 'fed', label: 'Did they feed you?', kinds: ['fed', 'lives-on'] }, { id: 'fate', label: 'Where are they now?', kinds: ['where'] }],
  place: [{ id: 'what', label: 'What is that place?' }, { id: 'happened', label: 'What happened there?', kinds: ['harm', 'deed', 'fear'] }, { id: 'who', label: 'Who lives there?' },
    { id: 'habit', label: 'Why do you go there?', kinds: ['habit', 'first', 'home'] }],
  life: [{ id: 'what', label: 'What is that?' }, { id: 'does', label: 'What does it do to you?', kinds: ['trouble', 'harm', 'habit'] }, { id: 'found', label: 'Where is it found?', kinds: ['first'] },
    { id: 'foods', label: 'What else goes with it?', kinds: ['foods'] }],
};
const livingAt = (w: NativeCivilization, siteId: string) => w.people.filter(x => x.diedAt === undefined && x.siteId === siteId);
function opinion(w: NativeCivilization, p: NativePerson, ref: string): string[] {
  const id = ref.slice(7), out: string[] = [], feel = conceptFeeling(w, p, [ref]), st = storyOf(w, p, ref, { all: true });
  if (feel) out.push(feel);
  for (const b of st?.beats ?? []) if (b.kind === 'grudge' || b.kind === 'theirs') out.push(beatText(w, p, b));
  const af = w.affinity?.[`${p.id}>${id}`]; if (af !== undefined && af > 0.25) out.push('I am warm toward them'); else if (af !== undefined && af < -0.15) out.push('I do not warm to them');
  return out;
}
function bodies(w: NativeCivilization, p: NativePerson, ref: string, qid: string): string[] {
  const k = kindOf(ref)!, q = ASK[k].find(x => x.id === qid); if (!q) return [];
  if (k === 'person' && qid === 'who') return [introPerson(w, p, ref.slice(7))];
  if (k === 'person' && qid === 'think') return opinion(w, p, ref);
  if (k === 'place' && qid === 'what') return [introPlace(w, p, ref.slice(6))];
  if (k === 'place' && qid === 'who') { const rs = livingAt(w, ref.slice(6)).filter(x => x.id !== p.id); return rs.length ? [`${rs.slice(0, 5).map(x => x.name).join(', ')}${rs.length > 5 ? ' and others' : ''} live there`] : []; }
  if (k === 'life' && qid === 'what') { const f = conceptFeeling(w, p, [ref]); return [introFood(refName(w, p, ref)), ...(f ? [f] : [])]; }
  return (storyOf(w, p, ref, { all: true })?.beats ?? []).filter((b: Beat) => q.kinds?.includes(b.kind)).map(b => beatText(w, p, b));
}
/** The questions she can answer about this word, in the order a stranger would ask them. */
export function questionsFor(w: NativeCivilization, p: NativePerson, ref: string): Question[] {
  const k = kindOf(ref); if (!k) return [];
  return ASK[k].filter(q => bodies(w, p, ref, q.id).length > 0).map(q => ({ id: q.id, label: q.label }));
}
/** Names she knows that can be asked about, found in a line of her speech, longest first so a long name is not cut by a short one. */
function lexicon(w: NativeCivilization, p: NativePerson): [string, string][] {
  const out: [string, string][] = [];
  for (const x of w.people) if (x.id !== p.id && x.name) out.push([x.name, `person:${x.id}`]);
  for (const s of w.sites) { const n = (s as { name?: string }).name; if (n) out.push([n, `place:${s.id}`]); }
  for (const k of Object.keys(p.ledger ?? {})) if (k.startsWith('life:')) { const n = refName(w, p, k); if (n && n !== k) out.push([n, k]); }
  return out.sort((a, b) => b[0].length - a[0].length);
}
/** Her words with each name she can be asked about marked. */
export function markup(w: NativeCivilization, p: NativePerson, text: string): Span[] {
  const lex = lexicon(w, p); if (!lex.length) return [{ text }];
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), by = new Map(lex.map(([n, r]) => [n.toLowerCase(), r]));
  const re = new RegExp(`(?<![\\p{L}\\p{M}])(${lex.map(([n]) => esc(n)).join('|')})(?![\\p{L}\\p{M}])`, 'giu'), spans: Span[] = []; let at = 0;
  for (const m of text.matchAll(re)) { const i = m.index!; if (i > at) spans.push({ text: text.slice(at, i) }); spans.push({ text: m[0], ref: by.get(m[0].toLowerCase())! }); at = i + m[0].length; }
  if (at < text.length) spans.push({ text: text.slice(at) });
  return spans;
}
/** Her answer to one question about one word, with its own names marked in turn. */
export function answerAbout(w: NativeCivilization, p: NativePerson, ref: string, qid: string): Reply | undefined {
  const parts = bodies(w, p, ref, qid); if (!parts.length) return undefined;
  const text = (juvenile(p, w.ticks) ? parts.slice(0, 2) : parts).map(t => /[.!?]$/.test(t) ? t : `${t}.`).join(' ');
  return { ref, question: ASK[kindOf(ref)!].find(q => q.id === qid)!.label, spans: markup(w, p, text), text };
}
