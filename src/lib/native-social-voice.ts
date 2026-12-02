// What people say of whom they believe, what their days out have cost them, and what they have made into tellings: trust (w.trust), everyday encounters (w.encounters), the codex (w.codex).
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Pursuit } from './native-pursuit';
import { thing } from './native-thing-names';
import { hash } from './library';
const YEAR = 960;
const jit = (w: NativeCivilization, p: NativePerson, k: string) => (hash(`${w.descent.seed}:${p.id}:sv:${k}`) % 1000) / 1000;
const person = (w: NativeCivilization, id?: string) => id ? w.people.find(q => q.id === id) : undefined;
const times = (n: number) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const ago = (w: NativeCivilization, tick: number) => { const y = Math.round((w.ticks - tick) / YEAR); return y <= 0 ? 'this year' : y === 1 ? 'a year ago' : `${y} years ago`; };
const TRUST = new WeakMap<object, { by: Map<string, [string, { o: number; b: number }][]>; of: Map<string, [string, { o: number; b: number }][]> }>();
function trustIndex(w: NativeCivilization) { let t = TRUST.get(w); if (!t) { t = { by: new Map(), of: new Map() }; for (const [k, v] of Object.entries(w.trust ?? {})) { const [a, b] = k.split('>') as [string, string]; (t.by.get(a) ?? t.by.set(a, []).get(a)!).push([b, v]); (t.of.get(b) ?? t.of.set(b, []).get(b)!).push([a, v]); } TRUST.set(w, t); } return t; }
/** Whose word she no longer takes (claims of theirs that failed her), and whether others have stopped taking hers. */
export function trustPursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  const out: Pursuit[] = []; if (p.diedAt !== undefined) return out; const t = trustIndex(w);
  const wary = (t.by.get(p.id) ?? []).filter(([s, v]) => v.b > 0 && person(w, s)).sort((a, b) => b[1].b - a[1].b)[0];
  if (wary) { const [s, v] = wary, sp = person(w, s)!; out.push({ kind: 'trust', w: 0.35 + 0.18 * Math.min(4, v.b) + 0.3 * jit(w, p, 'wary'), say: `I do not take ${sp.name}'s word as I did: ${times(v.b)} what ${sp.diedAt === undefined ? 'they' : 'they'} told me came to nothing${v.o ? `, though ${v.o === 1 ? 'once' : `${v.o} times`} it held` : ''}.`, ask: `If ${sp.name} has told you true, tell me, and I will think again`, ids: [s], who: s }); }
  const doubted = (t.of.get(p.id) ?? []).filter(([a, v]) => v.b > 0 && person(w, a)?.diedAt === undefined);
  if (doubted.length >= 2) out.push({ kind: 'trust', w: 0.4 + 0.1 * Math.min(5, doubted.length) + 0.3 * jit(w, p, 'doubted'), say: `${doubted.length >= 4 ? 'Many here' : doubted.length === 2 ? 'Two of them' : 'Several of them'} no longer take my word, and I would have it back.`, ask: 'If you can tell me what would win it back, tell me', ids: doubted.slice(0, 3).map(([a]) => a) });
  return out;
}
/** What her days out have come to: how many went badly, what she first found, what made her ill, what failed her after it had not. */
export function dayPursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  if (p.diedAt !== undefined) return []; const es = (w.encounters ?? []).filter(e => e.who.includes(p.id)); if (es.length < 4) return [];
  const bad = es.filter(e => e.out < 0).length, sick = es.filter(e => e.why === 'sick' && e.ref).at(-1), dry = es.filter(e => e.why === 'dry' && e.ref).at(-1), first = es.filter(e => e.why === 'first' && e.ref).at(-1), hunts = es.filter(e => e.k === 'hunt').length, gathers = es.length - hunts;
  const bits: string[] = [`I have gone out ${es.length} times, ${hunts > gathers ? 'mostly to hunt' : 'mostly to gather'}, and ${bad ? `${times(bad)} it came to harm or nothing` : 'it has not gone wrong yet'}`];
  const ids: string[] = []; if (sick) { bits.push(`${thing(w, p, sick.ref!, true)} made me ill ${ago(w, sick.t)}, and I leave it alone now`); ids.push(sick.ref!); }
  if (dry) { bits.push(`${thing(w, p, dry.ref!, true)} failed me ${ago(w, dry.t)} after it had not before`); ids.push(dry.ref!); }
  if (first && !sick) { bits.push(`I first found ${thing(w, p, first.ref!, true)} ${ago(w, first.t)}`); ids.push(first.ref!); }
  return [{ kind: 'days', w: 0.25 + 0.2 * (sick ? 1 : 0) + 0.15 * (dry ? 1 : 0) + 0.15 * Math.min(1, bad / 4) + 0.35 * jit(w, p, 'days'), say: bits.join('; ') + '.', ask: 'If you have gone out where I have not, tell me what to watch for', ids }];
}
/** What she has made into tellings: the cause a fable of hers blames, how often she has told it and taught it. */
export function tellingPursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  if (p.diedAt !== undefined) return []; const mine = (w.codex ?? []).filter(x => x.author === p.id && x.kind === 'fable' && x.lines.length); if (!mine.length) return [];
  const x = mine.sort((a, b) => (b.performed ?? 0) + (b.taught ?? 0) - (a.performed ?? 0) - (a.taught ?? 0) || b.tick - a.tick)[0]!, harm = x.lines.map(l => l.fb).find(f => f?.k === 'harm') as { cause?: string } | undefined, wrong = x.lines.map(l => l.fb).find(f => f?.k === 'wrong') as { other?: string } | undefined;
  const lifeId = /^(?:food:)?(life:\d+)$/.exec(harm?.cause ?? '')?.[1], cause = harm?.cause?.startsWith('person:') ? person(w, harm.cause.slice(7))?.name : lifeId ? thing(w, p, lifeId, true) : harm?.cause, other = person(w, wrong?.other)?.name; if (!cause && !other) return [];
  const say = `I made a telling ${ago(w, x.tick)}${cause ? ` of how ${cause} brings harm` : ''}${other ? `${cause ? ', and of how' : ' of how'} ${other} did wrong` : ''}. I have told it ${times(x.performed ?? 0)}${x.taught ? ` and taught it ${times(x.taught)}` : ''}${mine.length > 1 ? `, and I have ${mine.length - 1} more` : ''}.`;
  return [{ kind: 'fable', w: 0.3 + 0.12 * Math.min(4, (x.performed ?? 0) + (x.taught ?? 0)) + 0.35 * jit(w, p, 'tell'), say, ask: 'Tell me if it was told to you differently', ids: [...(harm?.cause?.startsWith('person:') ? [harm.cause.slice(7)] : lifeId ? [lifeId] : []), ...(wrong?.other ? [wrong.other] : [])] }];
}
