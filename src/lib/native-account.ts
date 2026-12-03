// What a person can say of a word she has, from her own record and nothing else: when and from whom she first had it,
// how often the thing was where she was and where, when it was the food in the place while she worked, what she has
// worked on it for, how often she has said it herself, how many others have it, which of the stories she holds it
// stands in, and what she has come to expect of it. Read-only. The account may be wrong about the world, but every line
// of it comes from something that happened to her, and a word she met nowhere has no account beyond the telling it came in.
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { juvenile } from './native-grammar';
import { glossForm } from './native-gloss';

export interface WordAccount {
  ref: string; kind: string; form: string; uses: number;
  first: { how: 'met' | 'told' | 'passed on' | 'unrecorded'; by?: string; tick?: number; site?: string };
  seen?: { n: number; t0: number; t1: number; top: [string, number][]; fed: number; work: number; ok: number };
  others: number; stories: { id: string; kind: string; lines: number }[];
  expects: { cue: string; outcome: string; s: number; n: number }[];
  /** How many separate things she can say of it (first, seen, fed, worked, said, others, stories, expects). */
  depth: number;
  /** The account as lines, in the viewer's English around her own word forms. */
  story: string[];
}
const KIND: Record<string, string> = { name: 'a name', life: 'a living thing', ground: 'a feature of the ground', tool: 'a tool', body: 'a part of the body' };
const idx = new WeakMap<object, { size: number; byId: Map<string, NativeReceipt> }>();
export function receiptOf(w: NativeCivilization, id: string) {
  let m = idx.get(w.episodes);
  if (!m || m.size > w.episodes.length) { m = { size: 0, byId: new Map() }; idx.set(w.episodes, m); }
  for (let i = m.size; i < w.episodes.length; i++) m.byId.set(w.episodes[i]!.id, w.episodes[i]!);
  m.size = w.episodes.length;
  return m.byId.get(id);
}
const nameOf = (w: NativeCivilization, id?: string) => (id && w.people.find(p => p.id === id)?.name) || (id ? id.replace('person:born:', '#') : 'someone');

export function wordAccount(w: NativeCivilization, p: NativePerson, ref: string): WordAccount | undefined {
  const k = p.known?.[ref]; if (!k) return;
  const form = glossForm(k.form), ep = receiptOf(w, k.receiptId), by = ep && (ep.actor === p.id || ep.listener === p.id) ? (ep.actor === p.id ? ep.listener : ep.actor) : ep?.actor;
  const led = p.ledger?.[ref], kind = KIND[ref.split(':')[0] ?? ''] ?? 'a thing';
  const site = ep?.siteId ?? ep?.visitSiteId;
  const took = !!ep && (ep.actor === p.id || ep.listener === p.id), first: WordAccount['first'] = { how: k.heard ? 'told' : took ? 'met' : ep ? 'passed on' : 'unrecorded', ...(by ? { by } : {}), ...(ep ? { tick: ep.tick } : {}), ...(site ? { site } : {}) };
  const seen = led && { n: led.n, t0: led.t0, t1: led.t1, top: Object.entries(led.at).sort((a, b) => b[1] - a[1]).slice(0, 3) as [string, number][], fed: led.fed, work: led.work, ok: led.ok };
  const others = w.people.filter(q => q.id !== p.id && q.diedAt === undefined && q.known?.[ref]).length;
  const stories: WordAccount['stories'] = [];
  for (const id of p.texts ?? []) { const t = (w.codex ?? []).find(x => x.id === id); if (!t) continue; const n = t.lines.filter(l => l.agent === ref || l.patient === ref).length; if (n) stories.push({ id: t.id, kind: t.kind, lines: n }); }
  const expects = Object.entries(p.expect ?? {}).filter(([c]) => c.includes(ref)).map(([c, e]) => { const [cue, outcome] = c.split('>'); return { cue: cue!, outcome: outcome!, s: +e.s.toFixed(2), n: e.n }; });
  const uses = k.uses ?? 0, depth = [true, !!seen, !!seen?.fed, !!seen?.work, uses > 0, others > 0, stories.length > 0, expects.length > 0].filter(Boolean).length;
  const story: string[] = [`${form}: ${kind}.`];
  story.push(first.how === 'unrecorded' ? 'She keeps the word, but no record tells how she first came to it.' : first.how === 'passed on' ? `She had the word from others; it was first worked out between ${nameOf(w, ep?.actor)} and ${nameOf(w, ep?.listener)}${first.tick !== undefined ? ` at ${first.tick}` : ''}${first.site ? ` at ${first.site}` : ''}, before she came to it.` : first.how === 'met' ? `She first had the word in a contact${first.tick !== undefined ? ` at ${first.tick}` : ''}${first.site ? ` at ${first.site}` : ''}, working it out with ${nameOf(w, first.by)}.` : `She first had the word from a telling${first.by ? ` by ${nameOf(w, first.by)}` : ''}${first.tick !== undefined ? ` at ${first.tick}` : ''}; she had not met the thing when she heard it.`);
  if (seen) { story.push(`It has been there where she was ${seen.n} times, from ${seen.t0} to ${seen.t1}${seen.top.length ? `, most at ${seen.top.map(([s, n]) => `${s} (${n})`).join(', ')}` : ''}.`);
    if (seen.fed) story.push(`It was part of the food in the place ${seen.fed} times when she worked and ate.`);
    if (seen.work) story.push(`She worked on it ${seen.work} times and it went well in ${seen.ok}.`); }
  else story.push('No retained observation says where she encountered it.');
  story.push(uses ? `She has said the word ${uses} time${uses === 1 ? '' : 's'}.` : k.uses === undefined ? 'No use of the word is recorded.' : 'She has never said it herself.');
  story.push(others ? `${others} other${others === 1 ? '' : 's'} living ha${others === 1 ? 's' : 've'} the word.` : 'No one else living has the word.');
  if (stories.length) story.push(`It stands in ${stories.length} stor${stories.length === 1 ? 'y' : 'ies'} she holds (${stories.map(s => `${s.kind}, ${s.lines} line${s.lines === 1 ? '' : 's'}`).join('; ')}).`);
  for (const e of expects.slice(0, 3)) story.push(`She expects: ${e.cue.replace(/^at:/, 'at ')} → ${e.outcome.replace(/^see:/, 'to see ')} (${Math.round(e.s * 100)}% sure after ${e.n}).`);
  return { ref, kind, form, uses, first, ...(seen ? { seen } : {}), others, stories, expects, depth, story };
}

export interface VocabReport { adults: number; per: { id: string; known: number; encountered: number; named: number; used: number; usedShare: number; meanSeen: number; deep: number; storyWords: number; storyWordsDeep: number; mattered: number; matteredNamed: number }[]; mean: { known: number; namedShare: number; matteredNamedShare: number; usedShare: number; meanSeen: number; deepShare: number; storyDeepShare: number } }
/** The scoreboard for a speaker who can talk about her surroundings: breadth against what she has been near, how much of it she has said herself, how much each word rests on, and how much of what she tells she could say more of when asked. */
export function vocabularyReport(w: NativeCivilization, deepAt = 5): VocabReport {
  const per = w.people.filter(p => p.diedAt === undefined && !juvenile(p, w.ticks)).map(p => {
    const led = p.ledger ?? {}, known = Object.keys(p.known ?? {}), enc = Object.keys(led), named = enc.filter(r => p.known?.[r]).length, used = known.filter(r => (p.known[r]!.uses ?? 0) > 0).length;
    const seenN = known.map(r => led[r]?.n ?? 0), accounts = known.map(r => wordAccount(w, p, r)!), deep = accounts.filter(a => a.depth >= deepAt).length;
    const sw = new Set<string>(); for (const id of p.texts ?? []) { const t = (w.codex ?? []).find(x => x.id === id); if (t) for (const l of t.lines) for (const r of [l.agent, l.patient]) if (r && p.known?.[r]) sw.add(r); }
    const swDeep = [...sw].filter(r => (accounts[known.indexOf(r)]?.depth ?? 0) >= deepAt).length;
    const mat = enc.filter(r => (led[r]!.fed > 0 || led[r]!.work > 0)); return { id: p.id, mattered: mat.length, matteredNamed: mat.filter(r => p.known?.[r]).length, known: known.length, encountered: enc.length, named, used, usedShare: +(used / Math.max(1, known.length)).toFixed(3), meanSeen: +(seenN.reduce((a, b) => a + b, 0) / Math.max(1, known.length)).toFixed(1), deep, storyWords: sw.size, storyWordsDeep: swDeep };
  });
  const m = (f: (x: VocabReport['per'][0]) => number) => +(per.reduce((a, x) => a + f(x), 0) / Math.max(1, per.length)).toFixed(3);
  return { adults: per.length, per, mean: { known: m(x => x.known), namedShare: m(x => x.named / Math.max(1, x.encountered)), matteredNamedShare: m(x => x.matteredNamed / Math.max(1, x.mattered)), usedShare: m(x => x.usedShare), meanSeen: m(x => x.meanSeen), deepShare: m(x => x.deep / Math.max(1, x.known)), storyDeepShare: m(x => x.storyWordsDeep / Math.max(1, x.storyWords)) } };
}
