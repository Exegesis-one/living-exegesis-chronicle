// The history of how the people came to talk about things, read from the contacts and the coinage records: where one word covers many kinds (their categories) and where they keep kinds apart (what they
// have learned matters), who was misheard and what came back, which forms were tried before one settled, and which held words a new word was copied from. Nothing here is a category the engine assigned;
// a word is a category only because the people use it for several kinds, and a distinction exists only because they chose two words where one would do.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { deriveGlossProfile, glossForm } from './native-gloss';
import { thing } from './native-thing-names';

interface Index { byForm: Map<string, Set<string>>; byRef: Map<string, Map<string, { n: number; first: number; last: number }>>; mis: Map<string, { n: number; said: string; heard: string; tick: number; by: string; with: string; id: string }[]>; coined: Map<string, { from: string[]; compound: boolean; tick: number }> }
const CACHE = new WeakMap<object, Index>();
const show = (w: NativeCivilization, f: string | string[]) => glossForm(Array.isArray(f) ? f : f.split(' '), w.glossProfile ?? deriveGlossProfile(w.descent));
function index(w: NativeCivilization): Index {
  let ix = CACHE.get(w); if (ix) return ix; ix = { byForm: new Map(), byRef: new Map(), mis: new Map(), coined: new Map() }; CACHE.set(w, ix);
  for (const e of w.episodes) {
    if (!e.referent || !e.form?.length || e.referent.startsWith('name:')) continue;
    const f = e.form.join(' '); (ix.byForm.get(f) ?? ix.byForm.set(f, new Set()).get(f)!).add(e.referent);
    const m = ix.byRef.get(e.referent) ?? new Map(); const c = m.get(f); if (c) { c.n++; c.last = e.tick; } else m.set(f, { n: 1, first: e.tick, last: e.tick }); ix.byRef.set(e.referent, m);
    if (e.mismatch && e.received?.length && e.received.join(' ') !== f) { const a = ix.mis.get(e.referent) ?? []; a.push({ n: 1, said: f, heard: e.received.join(' '), tick: e.tick, by: e.actor, with: e.listener, id: e.id }); ix.mis.set(e.referent, a); }
  }
  for (const r of w.records) if (r.id.startsWith('coined:')) ix.coined.set(r.id.slice(7), { from: r.parents.filter(x => x !== r.id.slice(7) && !x.startsWith('contact:') && !x.startsWith('usage:')), compound: r.process.includes('compound'), tick: r.step });
  return ix;
}
const STOP = new Set(['the', 'a', 'of', 'in', 'that', 'which', 'and', 'older', 'living', 'now', 'kin', 'to']);
const toks = (w: NativeCivilization, id: string) => (nativeConcepts(w).get(id)?.describe ?? '').toLowerCase().split(/[^a-z]+/).filter(t => t && !STOP.has(t));

/** A word that covers several kinds: how many, and what they have in common that the people have not troubled to tell apart. */
export function categoryOfWord(w: NativeCivilization, form: string): { n: number; common: string[]; ids: string[] } | undefined {
  const refs = [...(index(w).byForm.get(form) ?? [])]; if (refs.length < 3) return undefined;
  const sets = refs.map(r => new Set(toks(w, r))), common = [...sets[0]!].filter(t => sets.every(s => s.has(t)));
  return { n: refs.length, common, ids: refs.slice(0, 3) };
}
/** What this word keeps apart from kin words: the descriptive feature on which its referent differs from another kind they do word separately, where the rest is the same. */
export function distinction(w: NativeCivilization, id: string): { feature: string; other: string; cause?: { ill: number; failed: number } } | undefined {
  if (!/^(life|ground):/.test(id)) return undefined;
  const ix = index(w), mine = new Set(toks(w, id)), form = [...(ix.byRef.get(id) ?? [])].sort((a, b) => b[1].n - a[1].n)[0]?.[0]; if (!form || !mine.size) return undefined;
  for (const [r] of ix.byRef) { if (r === id || !r.startsWith(id.split(':')[0]!)) continue; const o = new Set(toks(w, r)), diff = [...mine].filter(t => !o.has(t)), back = [...o].filter(t => !mine.has(t));
    const rf = [...(ix.byRef.get(r) ?? [])].sort((a, b) => b[1].n - a[1].n)[0]?.[0];
    if (rf && rf !== form && r.startsWith(id.split(':')[0] + ':') && diff.length === 1 && back.length === 1 && [...mine].filter(t => o.has(t)).length >= 2) { const sp = w.records.find(x => x.id === `split:${id}` || x.id === `split:${r}`), v = sp?.values as Record<string, number> | undefined; return { feature: `${diff[0]}, the other ${back[0]}`, other: r, ...(v && (v['ill'] || v['failed']) ? { cause: { ill: v['ill'] ?? 0, failed: v['failed'] ?? 0 } } : {}) }; } }
  return undefined;
}
/** The telling of how the word for it was found: the forms tried, who was misheard and as what, and which held words it was copied from. */
export function tongueHistory(w: NativeCivilization, p: NativePerson, id: string): { text: string; ids: string[] } | undefined {
  const ix = index(w), forms = [...(ix.byRef.get(id) ?? [])].sort((a, b) => a[1].first - b[1].first), mis = ix.mis.get(id) ?? [], co = ix.coined.get(id), name = thing(w, p, id), parts: string[] = [], ids: string[] = [id];
  if (!forms.length) return undefined;
  if (co?.from.length) { const src = co.from.slice(0, 2).map(x => thing(w, p, x)); parts.push(`When ${name} was first named, the word was ${co.compound ? 'made of two we already had' : 'copied from the word we had'} for ${src.join(co.compound ? ' and ' : '')}, since it was nearest`); ids.push(...co.from.slice(0, 2)); }
  if (mis.length) { const m = mis[0]!, mine = mis.some(x => x.by === p.id || x.with === p.id); parts.push(`${mis.length === 1 ? 'Once' : `${mis.length} times`} it was misheard${mine ? ' with me' : ''}: ${m.by === p.id ? 'I' : (w.people.find(q => q.id === m.by)?.name ?? 'someone')} said ${show(w, m.said)} and ${show(w, m.heard)} came back`); ids.push(m.id); }
  const sp = w.records.find(r => r.id === `split:${id}`) as (typeof w.records[number] & { evidence?: string[]; noticedBy?: string }) | undefined;
  if (sp) { const v = sp.values as Record<string, number>, who = w.people.find(q => q.id === sp.noticedBy), head = sp.parents.find(x => x !== id), mine = sp.noticedBy === p.id;
    if (v?.['ill'] || v?.['failed']) { parts.push(`It was said with the word for ${head ? thing(w, p, head) : 'its nearest'} until ${v['ill'] ? `${v['ill'] === 1 ? 'someone was' : `${v['ill']} of us were`} made ill by it` : `${v['failed']} dealings over it went wrong`}${who ? `; ${mine ? 'I was the first' : `${who.name} was the first`}, and ${mine ? 'I' : 'they'} would not have the two called alike after` : ''}`); ids.push(...(sp.evidence ?? [])); } }
  if (forms.length > 1) { const win = [...forms].sort((a, b) => b[1].n - a[1].n)[0]!; parts.push(`${forms.length} forms were tried before ${show(w, win[0])} became the one most say${win[1].n > 3 ? `, ${win[1].n} times by my count` : ''}`); }
  const d = distinction(w, id); if (d) parts.push(`We say ${thing(w, p, id)} apart from ${thing(w, p, d.other)}; one is ${d.feature}${d.cause ? `, and saying them alike ${d.cause.ill ? 'made people ill' : 'went wrong'} until we did` : ''}`);
  return parts.length ? { text: `${parts.join('. ')}.`, ids } : undefined;
}
/** A person's own trouble in being understood, the worst one: what she said, what came back, how many times. */
export function troubleOf(w: NativeCivilization, p: NativePerson): { id: string; n: number; said: string; heard: string; with: string; evId: string } | undefined {
  const ix = index(w); let best: ReturnType<typeof troubleOf>;
  for (const [ref, ms] of ix.mis) { const mine = ms.filter(m => m.by === p.id || m.with === p.id); if (mine.length && (!best || mine.length > best.n)) { const m = mine[0]!; best = { id: ref, n: mine.length, said: show(w, m.said), heard: show(w, m.heard), with: m.by === p.id ? m.with : m.by, evId: m.id }; } }
  return best;
}
