// Asking about a word. Any name in a telling can be asked about; the questions offered are only those this teller can answer from
// what she knows (a person she has no history with offers little; one who wronged her offers what they did and what she thinks of them).
// The answers are the same beats the stories are made of, selected by what was asked, and each answer is again marked up so a word in
// it can be asked about in turn.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { storyOf, beatText, introPerson, refName, type Beat } from './native-story';
import { introPlace, introFood } from './native-introduce';
import { conceptFeeling } from './native-concepts';
import { nativeConcepts } from './native-civilization';
import { juvenile } from './native-grammar';
import { DO, WHY, met } from './native-deed-testimony';
import { genealogyOf } from './native-genealogy';
import { constellationOf } from './native-constellation';
import { symbolOf, nameOf as symName } from './native-concepts';

export interface Span { text: string; ref?: string }
export interface Question { id: string; label: string }
export interface Reply { ref: string; question: string; spans: Span[]; text: string }
type Kind = 'person' | 'place' | 'life' | 'deed' | 'norm';
const kindOf = (ref: string): Kind | undefined => ref.startsWith('person:') ? 'person' : ref.startsWith('place:') ? 'place' : ref.startsWith('life:') ? 'life' : ref.startsWith('deed:') ? 'deed' : ref.startsWith('norm:') ? 'norm' : undefined;
// Each question: its words, and the kinds of beat that answer it (or a composed answer). Offered only when there is something to say.
const ASK: Record<Kind, { id: string; label: string; kinds?: string[] }[]> = {
  person: [{ id: 'who', label: 'Who is that?' }, { id: 'did', label: 'What did they do?', kinds: ['deed'] }, { id: 'think', label: 'What do you think of them?' },
    { id: 'taught', label: 'What did they teach you?', kinds: ['taught'] }, { id: 'family', label: 'Who are their people?', kinds: ['kin', 'kids', 'mate', 'bond', 'age'] },
    { id: 'fed', label: 'Did they feed you?', kinds: ['fed', 'lives-on'] }, { id: 'with', label: 'What do you see them with?' }, { id: 'left', label: 'What did they leave behind?' }, { id: 'fate', label: 'Where are they now?', kinds: ['where'] }],
  place: [{ id: 'what', label: 'What is that place?' }, { id: 'happened', label: 'What happened there?', kinds: ['harm', 'deed', 'fear'] }, { id: 'who', label: 'Who lives there?' },
    { id: 'habit', label: 'Why do you go there?', kinds: ['habit', 'first', 'home'] }, { id: 'claim', label: 'Whose is it?' }, { id: 'with', label: 'What goes on there?' }],
  deed: [{ id: 'who', label: 'Who did it?' }, { id: 'hurt', label: 'Who was hurt?' }, { id: 'why', label: 'Why did they do it?' }, { id: 'said', label: 'What did they say for themselves?' },
    { id: 'answered', label: 'How did people answer it?' }, { id: 'since', label: 'Has it happened since?' }],
  norm: [{ id: 'began', label: 'Who began it?' }, { id: 'why', label: 'Why is it done?' }, { id: 'kept', label: 'Is it kept?' }, { id: 'broken', label: 'What happens to one who breaks it?' }],
  life: [{ id: 'what', label: 'What is that?' }, { id: 'does', label: 'What does it do to you?', kinds: ['trouble', 'harm', 'habit'] }, { id: 'found', label: 'Where is it found?', kinds: ['first'] },
    { id: 'foods', label: 'What else goes with it?', kinds: ['foods'] }, { id: 'with', label: 'What do you find it with?' }],
};
const livingAt = (w: NativeCivilization, siteId: string) => w.people.filter(x => x.diedAt === undefined && x.siteId === siteId);
function opinion(w: NativeCivilization, p: NativePerson, ref: string): string[] {
  const id = ref.slice(7), out: string[] = [], feel = conceptFeeling(w, p, [ref]), st = storyOf(w, p, ref, { all: true });
  if (feel) out.push(feel);
  for (const b of st?.beats ?? []) if (b.kind === 'grudge' || b.kind === 'theirs') out.push(beatText(w, p, b));
  const af = w.affinity?.[`${p.id}>${id}`]; if (af !== undefined && af > 0.25) out.push('I am warm toward them'); else if (af !== undefined && af < -0.15) out.push('I do not warm to them');
  return out;
}
const nm = (w: NativeCivilization, id: string) => w.people.find(x => x.id === id)?.name;
const names = (w: NativeCivilization, ids: string[]) => ids.map(i => nm(w, i)).filter(Boolean) as string[];
const list = (xs: string[]) => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '';
/** Who held what and where it went (native-property.ts): a person's estate, or what was settled at a place. */
function estates(w: NativeCivilization, p: NativePerson, ref: string): string[] {
  const es = ((w as unknown as { property?: { estates: { from: string; siteId: string; heirs: { id: string; share: number }[]; contested?: string[]; home?: string }[] } }).property?.estates ?? []);
  const mine = ref.startsWith('person:') ? es.filter(e => e.from === ref.slice(7)) : es.filter(e => e.siteId === ref.slice(6));
  return mine.slice(-3).map(e => { const hs = names(w, e.heirs.map(h => h.id)), from = nm(w, e.from); return from && hs.length ? `What ${ref.startsWith('person:') ? 'they' : from} held went to ${list(hs)}${e.contested?.length ? ', and not without quarrel' : ''}` : ''; }).filter(Boolean);
}
function deedBodies(w: NativeCivilization, p: NativePerson, ref: string, qid: string): string[] {
  const d = w.mores?.deeds.find(x => x.id === ref.slice(5)); if (!d) return [];
  const at = (w.sites.find(s => s.id === d.siteId) as { name?: string } | undefined)?.name ?? 'that place', who = d.actor === p.id ? 'I' : nm(w, d.actor);
  if (qid === 'who') return who ? [d.actor === p.id ? `It was I who ${DO[d.kind]}, at ${at}` : `It was ${who} who ${DO[d.kind]}, at ${at}`] : [];
  if (qid === 'hurt') { const v = names(w, d.victims); return v.length ? [`${list(v.map(x => x === p.name ? 'I' : x))} bore it`] : []; }
  if (qid === 'why') return d.motive && WHY[d.motive] ? [`${who ?? 'They'} did it ${WHY[d.motive]}`] : [];
  if (qid === 'said') return d.said ? [d.said === 'confessed' ? 'They owned to it' : d.said === 'denied' ? 'They denied it' : d.said === 'blamed' ? 'They put it on another' : 'They were caught at it'] : [];
  if (qid === 'answered') return d.response ? [`They ${met(w, p, d.response)}`] : d.hidden ? ['Those who knew kept it quiet'] : [];
  if (qid === 'since') { const n = w.mores!.deeds.filter(x => x.kind === d.kind && x.siteId === d.siteId && x.tick > d.tick).length; return [n ? `It has happened ${n === 1 ? 'once' : n + ' times'} since at ${at}` : `It has not happened again at ${at}`]; }
  return [];
}
function normBodies(w: NativeCivilization, p: NativePerson, ref: string, qid: string): string[] {
  const n = w.mores?.norms.find(x => x.id === ref.slice(5)); if (!n) return [];
  const g = genealogyOf(w, n), at = (w.sites.find(s => s.id === n.siteId) as { name?: string } | undefined)?.name ?? 'that place';
  if (qid === 'began') return g.forgotten ? ['No one living was there when it began'] : g.origin?.actor ? [g.origin.actor === p.id ? 'It began with me' : `It began with ${nm(w, g.origin.actor)}`] : [];
  if (qid === 'why') return [`It began when someone ${DO[n.kind]} at ${at}, and the place would not have it again`];
  if (qid === 'kept') return [n.strength > 0.6 ? 'It is kept by nearly all' : n.strength > 0.3 ? 'It is kept, though not by all' : 'It is kept by few now'];
  if (qid === 'broken') { const rs = Object.entries(g.uses).sort((a, b) => b[1]! - a[1]!).map(([r]) => `They ${met(w, p, r)}`); return rs.slice(0, 2); }
  return [];
}
const EVENT_WORD: Record<string, string> = { told: 'what I was told', fed: 'being fed', witness: 'what I have seen happen', recall: 'remembering', warn: 'warnings', grievance: 'old wrongs', wound: 'being hurt', craft: 'making', bond: 'bonding', birth: 'births', brood: 'bringing up young', imprint: 'what stayed with me', anticipate: 'waiting for something' };
const alive = (w: NativeCivilization, q: NativePerson) => q.diedAt === undefined || q.diedAt > w.ticks;
/** What she knows of a person, short: from the knot map, and failing that from who told her of them. Everyone she has a name for has at least this. */
export function knownAs(w: NativeCivilization, p: NativePerson, o: NativePerson): string {
  if (p.parentIds?.includes(o.id)) return 'who raised me';
  if (o.parentIds?.includes(p.id)) return 'my child';
  if ((p.parentIds ?? []).some(x => o.parentIds?.includes(x))) return 'who shares my parent';
  const bond = (w.bonds ?? []).find(b => (b.a === p.id && b.b === o.id) || (b.b === p.id && b.a === o.id));
  if (bond) return bond.endedAt !== undefined ? 'once my mate' : 'my mate';
  if (p.home && p.home === o.home) return 'who sleeps under my roof';
  const told = p.stories.find(st => st.kind === 'received' && (st.referent === `name:${o.id}` || st.referent === o.id) && st.fromId);
  const teller = told ? w.people.find(x => x.id === told.fromId)?.name : undefined;
  const where = (w.sites.find(x => x.id === o.siteId) as { name?: string } | undefined)?.name;
  if (o.siteId === p.siteId) return alive(w, o) ? 'who lives here' : 'who is dead now';
  return teller ? `of whom ${teller} told me` : where ? `who lives at ${where}` : 'whom I know only by name';
}
/** A member of a constellation in her words; a person comes with what she knows of them. */
export function labelOf(w: NativeCivilization, p: NativePerson, ref: string): string | undefined {
  if (ref.startsWith('event:')) return EVENT_WORD[ref.slice(6)];
  if (ref.startsWith('deed:')) return `what was done there (${DO[ref.slice(5) as keyof typeof DO] ?? ref.slice(5)})`;
  if (ref.startsWith('site:')) return (w.sites.find(x => x.id === ref.slice(5)) as { name?: string } | undefined)?.name;
  if (ref.startsWith('cause:')) return undefined;
  const o = w.people.find(x => x.id === ref); if (o) return `${o.name}, ${knownAs(w, p, o)}`;
  if (ref.startsWith('life:')) return refName(w, p, ref);
  const c = nativeConcepts(w).get(ref); if (c?.describe) return c.describe;
  return symName(symbolOf(w, p, ref));
}
/** What she finds round a thing, from her own scenes (native-constellation.ts), in her words. */
function together(w: NativeCivilization, p: NativePerson, ref: string): string[] {
  const focal = ref.startsWith('person:') ? ref.slice(7) : ref.startsWith('place:') ? `site:${ref.slice(6)}` : ref, c = constellationOf(w, p, focal); if (!c || !c.members.length) return [];
  const parts = [...new Set(c.members.map(m => labelOf(w, p, m.ref)).filter((x): x is string => !!x))].slice(0, 5); return parts.length ? [ref.startsWith('place:') ? `There I am with ${list(parts)}` : `I find it with ${list(parts)}`] : [];
}
function bodies(w: NativeCivilization, p: NativePerson, ref: string, qid: string): string[] {
  const k = kindOf(ref)!, q = ASK[k].find(x => x.id === qid); if (!q) return [];
  if (k === 'deed') return deedBodies(w, p, ref, qid);
  if (k === 'norm') return normBodies(w, p, ref, qid);
  if (qid === 'left' || qid === 'claim') return estates(w, p, ref);
  if (qid === 'with') return together(w, p, ref);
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
  const text = (juvenile(p, w.ticks) ? parts.slice(0, 2) : parts).map(t => { const c = t.replace(/^\S/, ch => ch.toUpperCase()); return /[.!?]$/.test(c) ? c : `${c}.`; }).join(' ');
  return { ref, question: ASK[kindOf(ref)!].find(q => q.id === qid)!.label, spans: markup(w, p, text), text };
}
/** The deed or custom an account of hers is about, if it is one: so the account itself can be asked about. */
export const refOfAccount = (w: NativeCivilization, id: string): string | undefined => w.mores?.deeds.some(d => d.id === id) ? `deed:${id}` : w.mores?.norms.some(n => n.id === id) ? `norm:${id}` : undefined;
