// Her inner life as things she has on her mind (native-inner.ts records them): whom she has watched fail or succeed, whom she dreads or hopes to deal with again,
// a telling she keeps going back over so as not to lose it, a craft she has let slip, a wound she turns over. Each reads counts and outcomes from the record and is said only if there.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { lensOf } from './native-inner';
import { hash } from './library';
import { thing, nameHistory } from './native-thing-names';
import type { Pursuit } from './native-pursuit';

const by = (w: NativeCivilization, id?: string) => id ? w.people.find(q => q.id === id) : undefined;
const jit = (w: NativeCivilization, p: NativePerson, k: string) => (hash(`${w.descent.seed}:${p.id}:inner:${k}`) % 1000) / 1000;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const times = (n: number) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const ago = (w: NativeCivilization, t: number) => { const y = Math.round((w.ticks - t) / 960); return y <= 0 ? 'this year' : y === 1 ? 'a year ago' : `${y} years ago`; };
const USE: Record<string, string> = { pole: 'the pole', vessel: 'the vessel', venom: 'the poison', hide: 'the hide', cord: 'the cord', dye: 'the dye', cover: 'the covering', blade: 'the blade' };

export function innerPursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  const out: Pursuit[] = [], lens = lensOf(w, p), ev = (w.lifeEvents ?? []).filter(e => e.personId === p.id), ep = new Map(w.episodes.map(e => [e.id, e] as const));
  // 1. Whom she has watched: the one she has seen most, and how it went each time.
  const seen = new Map<string, { n: number; fail: number; ok: number; last: number; ids: string[] }>();
  for (const e of ev) if (e.kind === 'witness' && e.ref && e.other) { const c = ep.get(e.ref); if (!c) continue; const s = seen.get(e.other) ?? { n: 0, fail: 0, ok: 0, last: 0, ids: [] }; s.n++; c.success ? s.ok++ : s.fail++; s.last = Math.max(s.last, e.tick); if (s.ids.length < 3) s.ids.push(c.id); seen.set(e.other, s); }
  const top = [...seen].filter(([id]) => by(w, id)?.diedAt === undefined && id !== p.id).sort((a, b) => b[1].n - a[1].n)[0];
  if (top && top[1].n >= 3) { const [id, s] = top, o = by(w, id)!, bad = s.fail / s.n >= 0.5;
    out.push({ kind: 'opinion', w: 0.45 + 0.08 * Math.min(8, s.n) + 0.5 * lens.skepticism + 0.3 * jit(w, p, 'op'), ids: [id, ...s.ids], who: id,
      say: `I have watched ${o.name} deal with others ${times(s.n)}, and ${bad ? `${s.fail} of those came to nothing, so I do not rely on ${o.name}` : `${s.ok} of those held, so I would trust ${o.name} with something that mattered`}`,
      ask: bad ? `If ${o.name} has served you well, tell me, and I will think again` : `If you deal with ${o.name}, say that I spoke for them`, lineage: { text: `I was there for it each time; I was not a party to it. The last was ${ago(w, s.last)}.`, ids: s.ids, who: id } }); }
  // 2. Whom she dreads or hopes to deal with next: the latest expectation of a partner, set by how the last contact went.
  const ant = ev.filter(e => e.kind === 'anticipate' && e.other && by(w, e.other)?.diedAt === undefined).at(-1);
  if (ant) { const o = by(w, ant.other)!, dread = ant.value < 0;
    out.push({ kind: dread ? 'dread' : 'hope', w: 0.5 + 0.4 * lens.anticipation + 0.3 * jit(w, p, 'ant'), ids: [ant.id, ...(ant.ref ? [ant.ref] : [])], who: o.id,
      say: dread ? `${cap(ago(w, ant.tick))} I dealt with ${o.name} and it went badly. I have gone over it since, and I expect the next to go the same, so I put it off` : `${cap(ago(w, ant.tick))} I dealt with ${o.name} and it went well. I have thought of it since, and I look for the next`,
      ask: dread ? `If you are going to ${o.name}, would you go first and tell me how it is` : `If you see ${o.name}, tell them I am willing`, lineage: { text: `It was ${ago(w, ant.tick)} that I last dealt with ${o.name}, and I have gone over it since.`, ids: [ant.id], who: o.id } }); }
  // 3. A telling she keeps going over so as not to lose it.
  const rec = new Map<string, number>(); for (const e of ev) if (e.kind === 'recall' && e.ref?.startsWith('telling:')) rec.set(e.ref, (rec.get(e.ref) ?? 0) + 1);
  const rr = [...rec].sort((a, b) => b[1] - a[1])[0];
  if (rr && rr[1] >= 2) { const m = /telling:contact:\d+:(contact:\d+):(.+)$/.exec(rr[0]), c = m ? ep.get(m[1]!) : undefined, teller = by(w, m?.[2]);
    out.push({ kind: 'rehearse', w: 0.45 + 0.1 * Math.min(6, rr[1]) + 0.5 * lens.retention + 0.3 * jit(w, p, 'rec'), ids: [rr[0], ...(c ? [c.id] : [])], ...(teller ? { who: teller.id } : {}),
      say: `I keep going back over ${teller ? `what ${teller.name} told me` : 'a telling I was given'}${c ? ` of ${thing(w, p, c.referent)}` : ''}, ${times(rr[1])} now, because what is not gone over is lost or comes back wrong`, ask: 'Tell it to me as you have it, so I can see whether mine has changed', lineage: { text: `${teller ? `${teller.name} gave it to me` : 'It was given to me'}${c ? `, and it was about ${thing(w, p, c.referent)}` : ''}. Each time I go over it I am afraid I will lose the reason it was told.`, ids: [rr[0]] } }); }
  // 4. A craft she has let go.
  const lap = ev.filter(e => e.kind === 'lapse' && e.ref?.startsWith('skill:')).at(-1);
  if (lap) { const m = /^skill:use:(life:\d+):([a-z]+):(site:\d+)/.exec(lap.ref!);
    if (m) out.push({ kind: 'lapsed', w: 0.5 + 0.4 * lens.reflexivity + 0.3 * jit(w, p, 'lap'), ids: [lap.id, m[1]!], say: `I used to have ${USE[m[2]!] ?? `the ${m[2]}`} of ${thing(w, p, m[1]!)}, and I let it go unused until I lost the hand for it, and I mean to get it back`, ask: 'If you have the way of it, show me again', lineage: { text: `I lost it ${ago(w, lap.tick)}, and I have not been easy since.`, ids: [lap.id] } }); }
  // 5. A wound she turns over.
  const br = ev.filter(e => e.kind === 'brood').at(-1);
  if (br) out.push({ kind: 'brood', w: 0.6 + 0.3 * jit(w, p, 'brood'), ids: [br.id, ...(br.ref ? [br.ref] : [])], say: 'There is a hurt I turn over when I am alone, and the less safe I feel the more I do', ask: 'Stay a while, and speak of anything else', lineage: { text: `It was ${ago(w, br.tick)} that I last went back over it.`, ids: [br.id] } });
  return out;
}
