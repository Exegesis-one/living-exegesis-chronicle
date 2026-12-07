// What a person is working at, read from her record: a thing she keeps seeing fail to appear, a craft she is mastering, a store she means to build, a child she is trying to keep from a harm,
// water she watches, a telling she has marked. Each is only said if the record holds it, with where it stands (counts from her own ledger and expectations), how she came to it
// (who showed her, who first found it, what hurt her first), and what she wants of the stranger. People differ because their records differ: nothing is picked from a list.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { lensOf } from './native-inner';
import { makeupOf, type Chapter } from './native-biography';
import { leadingAct } from './work-route';
import { juvenile } from './native-grammar';
import { hash } from './library';
import { thing, nameHistory } from './native-thing-names';
import { innerPursuits } from './native-inner-voice';
import { practicePursuits, gatheringPursuits } from './native-practice-voice';
import { veil } from './native-disclosure';
import { taleOf } from './native-tales';
import { storyOf, workStoryOf, lifeStoryOf } from './native-story';
import { trustPursuits, dayPursuits, tellingPursuits as codexTellings, counselPursuits, advantagePursuits, schemePursuits, reactionPursuits, knotPursuits, opinionPursuits, selfPursuits, wordPursuits } from './native-social-voice';
import { categoryOfWord, tongueHistory, troubleOf } from './native-tongue';
import { wordFor } from './native-thing-names';

export interface Pursuit { kind: 'puzzle' | 'craft' | 'fortune' | 'child' | 'water' | 'telling' | 'lead' | 'opinion' | 'dread' | 'hope' | 'rehearse' | 'lapsed' | 'brood' | 'tongue' | 'category' | 'practice' | 'edge' | 'gathering' | 'trust' | 'days' | 'fable' | 'counsel'; w: number; say: string; ask: string; lineage?: Chapter; ids: string[]; who?: string; /** how much saying it would expose her (0..1), and what she says in public instead; see native-disclosure.ts */ guard?: number; face?: string }
const YEAR = 960;
const by = (w: NativeCivilization, id: string) => w.people.find(q => q.id === id);
const site = (w: NativeCivilization, id: string) => w.sites.find(s => s.id === id)?.name ?? 'here';
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const times = (n: number) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const jit = (w: NativeCivilization, p: NativePerson, k: string) => (hash(`${w.descent.seed}:${p.id}:pursuit:${k}`) % 1000) / 1000;
const nameOf = (w: NativeCivilization, id?: string) => (id && by(w, id)?.name) || undefined;
const FOR: Record<string, string> = { pole: 'reaching and poling across water', vessel: 'carrying water and what I gather without losing it', venom: 'the hunt, so that less has to be run down', hide: 'keeping the cold and wet off', cord: 'binding what would otherwise come apart', dye: 'marking what is mine and what is told', cover: 'a roof that does not let the rain in', blade: 'cutting clean where I now tear' };
const DOING: Record<string, string> = { pole: 'a pole', vessel: 'vessels', venom: 'the poison', hide: 'hide', cord: 'cord', thread: 'thread', dye: 'dye', cover: 'covering', blade: 'blades' };

export function pursuitsOf(w: NativeCivilization, p: NativePerson, listener?: string): Pursuit[] {
  const out: Pursuit[] = [], lens = lensOf(w, p), mk = makeupOf(w, p), act = leadingAct(p.work, p.id);
  const live = w.people.filter(q => q.diedAt === undefined);
  // 1. A puzzle: something she has gone to see many times and which has failed to be there.
  const share = (k: string) => live.filter(q => (q.expect?.[k]?.miss ?? 0) >= 3).length / Math.max(1, live.length);
  const misses = Object.entries(p.expect ?? {}).map(([k, e]) => ({ k, e, m: /^at:(site:\d+)>see:(life:\d+)$/.exec(k) })).filter(x => x.m && x.e.miss >= 3 && x.e.n >= 8 && x.e.miss / x.e.n >= 0.08);
  for (const { k, e, m } of misses.sort((a, b) => b.e.miss / b.e.n - a.e.miss / a.e.n).slice(0, 4)) {
    const [, s, l] = m!, name = thing(w, p, l!, true), led = p.ledger?.[l!], mine = (led?.work ?? 0) + (led?.fed ?? 0), cause = p.etiologies?.find(x => x.causeId === l || x.causeId?.includes(l!)), wherever = site(w, s!);
    // Salient to her only if it touches her living, and rarer in the settlement, the likelier it is her own preoccupation.
    out.push({ kind: 'puzzle', w: (0.35 + 0.15 * Math.min(6, mine)) * (0.5 + lens.openness) * (1 - 0.8 * share(k)) + 0.5 * lens.skepticism + 0.3 * jit(w, p, `puzzle:${k}`), ids: [l!, s!],
      say: `I have gone to ${wherever} ${e.n} times to see ${name}, and ${e.miss === 1 ? 'once' : `${e.miss} of those times`} it was not there${e.last > w.ticks - YEAR ? ', and this year most of all' : ''}. ${cause ? `The most I have of it is that I first came to it by ${cause.causeKind === 'organism' ? 'the creature itself' : 'a use someone found'}, and that does not explain it` : `I have no account of it, and I do not like having none`}`,
      ask: 'If you have seen it elsewhere, or know what draws it off, tell me', ...(act ? { lineage: { text: `I watch for it because the ${({ hunt: 'hunting', gather: 'gathering', forage: 'gathering', fish: 'fishing', boat: 'boating', make: 'making', build: 'building', keep: 'keeping', serve: 'serving', lead: 'leading', trade: 'trading' } as Record<string, string>)[act] ?? act} I do ${mine ? 'has fed on it' : 'goes by it'}, and I began watching closely ${e.n > 40 ? 'long ago' : 'not long ago'}.`, ids: [l!] } } : {}) });
    const nh = nameHistory(w, p, l!), th = tongueHistory(w, p, l!); if ((nh || th) && out.at(-1)) { const o = out.at(-1)!; o.lineage = { text: `${o.lineage?.text ?? ''} ${nh?.text ?? ''} ${th?.text ?? ''}`.replace(/\s+/g, ' ').trim(), ids: [...(o.lineage?.ids ?? []), ...(nh?.ids ?? []), ...(th?.ids ?? [])] }; }
  }
  // 2. A craft: the use of some living thing she has been shown and is working to master.
  const crafts = Object.entries(p.learnt ?? {}).map(([k, v]) => ({ k, v, m: /^use:(life:\d+):([a-z]+):(site:\d+)$/.exec(k) })).filter(x => x.m);
  for (const learnt of crafts.slice(-6)) {
    const [, l, kind, s] = learnt.m!, v = learnt.v, from = nameOf(w, (v as { from?: string }).from), use = w.uses?.find(u => u.id === learnt.k), finder = nameOf(w, use?.by), n = p.ledger?.[l!]?.work ?? 0;
    out.push({ kind: 'craft', w: (0.45 + 0.12 * Math.min(6, n)) * (0.4 + lens.dexterity) + 0.5 * jit(w, p, `craft:${learnt.k}`), ids: [l!, s!], ...(from ? { who: (v as { from?: string }).from! } : {}),
      say: `${cap(yearsAgo(w, v.tick).replace(/^(\d+) years ago$/, (_m, y) => `${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][+y] ?? y} years ago`))}, ${(v as { how?: string }).how === 'shown' ? `${from ?? 'someone'} showed me the way of ${DOING[kind!] ?? `the ${kind}`} from ${thing(w, p, l!, true)}` : `${from ?? 'Someone'} told me the way of ${DOING[kind!] ?? `the ${kind}`} from ${thing(w, p, l!, true)}`}. I took it up at ${site(w, s!)}${FOR[kind!] ? `, for ${FOR[kind!]}` : ''}. ${n ? `Since then I have worked it ${times(n)}, ${n > 3 ? 'and I think I can do it better than I was shown' : 'and I do not yet do it as I was shown'}` : 'I have only begun'}`,
      ask: 'If you know a better way of working it, show me', lineage: { text: `${from ? `${from} gave me this` : 'This came to me'}${(v as { how?: string }).how === 'shown' ? ' by showing' : ' by telling'}, ${yearsAgo(w, v.tick)}.${finder && finder !== from ? ` ${finder} was the first to find that it could be used so.` : use?.by && use.by.startsWith('proto') ? ' It was found by one of the first of us, and has come down by hand to hand.' : ''}`, ids: [use?.id ?? learnt.k] } });
  }
  // 3. A fortune: what she means to build, against what she has and what she lost.
  const stores = live.map(q => q.store ?? 0).sort((a, b) => a - b), mine = p.store ?? 0, rank = stores.filter(x => x <= mine).length / Math.max(1, stores.length);
  const est = (w.property?.estates ?? []).filter(e => (p.parentIds ?? []).includes(e.from)), got = est.some(e => e.heirs.some(h => h.id === p.id));
  if ((p.pent?.['goods'] ?? 0) > 0.2 || (mk.hungerScar && rank > 0.55)) out.push({ kind: 'fortune', w: 0.5 + 1.4 * (p.pent?.['goods'] ?? 0) + (mk.hungerScar ? 0.5 : 0) + 0.3 * jit(w, p, 'fort'), ids: est.map(e => e.id),
    say: `${rank > 0.7 ? `I have laid by more than most here, and it is still not enough` : rank < 0.3 ? 'I have almost nothing laid by, and I mean not to stay so' : 'I am laying by what I can'}${est.length ? `, since ${got ? 'what came to me from' : 'what went elsewhere when'} ${nameOf(w, est[0]!.from) ?? 'my own'} ${got ? 'was small' : 'died'}` : ''}${mk.hungerScar ? '; I went short once while I was small and I will not again' : ''}`,
    ask: 'If you know where more can be had, or who will deal fairly, I will remember it', lineage: { text: `${mk.hungerScar ? 'It began when I was small and we ran short.' : 'It began slowly.'}${est[0] ? ` ${nameOf(w, est[0].from) ?? 'My forebear'} left ${est[0].store < 0.8 ? 'little' : 'something'}${got ? ' to me' : ' to others'}, and I took the measure of that.` : ''}`, ids: [p.id] } });
  // 4. A child: the thing that made one of her small children ill, and what she is trying to learn to keep them safe.
  const kid = w.people.find(q => q.diedAt === undefined && q.parentIds?.includes(p.id) && juvenile(q, w.ticks));
  if (kid) { const hurt = (w.lifeEvents ?? []).filter(e => e.personId === kid.id && e.kind === 'wound' && e.ref?.startsWith('cause:')).at(-1), cause = hurt?.ref?.replace(/^cause:(food:)?/, '');
    out.push({ kind: 'child', w: 0.9 + (hurt ? 0.5 : 0) + 0.3 * jit(w, p, 'child'), ids: [kid.id, ...(hurt ? [hurt.id] : [])], who: kid.id,
      say: hurt && cause?.startsWith('life:') ? `${kid.name} was made ill by ${thing(w, p, cause)}, and I am trying to learn what is safe for them` : hurt && cause === 'foul water' ? `The water went bad on ${kid.name}, and I mean to find them clean water` : `${kid.name} is small, and everything I do is to see ${kid.name} grown`, ask: 'If you know what is safe for a child here, tell me', lineage: { text: `${kid.name} is mine${hurt ? `, and was hurt ${yearsAgo(w, hurt.tick)}` : ''}. ${mk.orphaned ? `I lost ${mk.orphaned.name} young, and I know what that is.` : ''}`.trim(), ids: [kid.id] } }); }
  // 5. Water: she has been hurt by it more than once.
  const foul = (w.lifeEvents ?? []).filter(e => e.personId === p.id && e.kind === 'wound' && e.ref === 'cause:foul water');
  if (foul.length >= 2) { const d = (w.mores?.deeds ?? []).find(x => x.kind === 'befoul' && x.victims.includes(p.id));
    out.push({ kind: 'water', w: 0.7 + 0.15 * Math.min(foul.length, 5) + 0.3 * jit(w, p, 'water'), ids: [...foul.slice(0, 3).map(e => e.id), ...(d ? [d.id] : [])], ...(d && d.actor !== p.id ? { who: d.actor } : {}),
      say: `The water has gone bad on me ${times(foul.length)}, and I watch it now before anyone drinks${d ? `; ${nameOf(w, d.actor) ?? 'someone'} fouled it at ${site(w, d.siteId)}` : ''}`, ask: 'If you have seen water kept clean anywhere, tell me how', lineage: { text: `The first time was ${yearsAgo(w, foul[0]!.tick)}, and I have not trusted still water since.`, ids: [foul[0]!.id] } }); }
  // 6. A telling she has marked and wants read.
  const kept = (w.keeps ?? []).filter(k => k.by === p.id).at(-1);
  if (kept) out.push({ kind: 'telling', w: 0.8 + 0.4 * lens.reflexivity + 0.3 * jit(w, p, 'tell'), ids: [kept.id, kept.siteId],
    say: `I have marked a ${kept.content} in ${kept.medium} at ${site(w, kept.siteId)}, and ${Object.keys(kept.readers ?? {}).length - 1} others have read it; I want it read by more, and read right`, ask: 'Will you read it, and say it as you took it?', lineage: { text: `I marked it ${yearsAgo(w, kept.tick)}, because what is only told changes in the telling.`, ids: [kept.id] } });
  // 7. She leads others.
  const lead = (w.followings ?? []).find(f => f.leader === p.id);
  if (lead) out.push({ kind: 'lead', w: 0.9 + 0.3 * jit(w, p, 'lead'), ids: [lead.id], say: `${Object.keys(lead.followers).length} follow me in ${lead.call} at ${site(w, lead.siteId)}, and I do not want to lead them wrong`, ask: 'If you have seen it done better, tell me', lineage: { text: `They began to follow ${yearsAgo(w, lead.since)}, and I have not put it down.`, ids: [lead.id] } });
  // 8. Being misunderstood: she has said one thing and had another come back, and what she has made of it.
  const tr = troubleOf(w, p), who = tr ? by(w, tr.with) : undefined;
  if (tr) out.push({ kind: 'tongue', w: 0.5 + 0.1 * Math.min(6, tr.n) + 0.4 * lens.reflexivity + 0.3 * jit(w, p, 'tongue'), ids: [tr.id, tr.evId], ...(who ? { who: who.id } : {}),
    say: `I have been misheard ${times(tr.n)} over ${thing(w, p, tr.id)}; I said ${tr.said} and ${tr.heard} came back${who ? ` from ${who.name}` : ''}, and I do not mean to be misheard again`, ask: 'What do you call it, where you come from? I would rather learn your word than have mine mistaken',
    ...(tongueHistory(w, p, tr.id) ? { lineage: { ...tongueHistory(w, p, tr.id)! } } : {}) });
  // 9. A word that covers many kinds: what the people never troubled to tell apart.
  const wide = Object.keys(p.known ?? {}).map(id => ({ id, f: wordFor(w, p, id), raw: p.known[id]?.form?.join(' ') })).map(x => ({ ...x, c: x.raw ? categoryOfWord(w, x.raw) : undefined })).filter(x => x.c && x.f?.own).sort((a, b) => b.c!.n - a.c!.n)[0];
  if (wide?.c && wide.f) { const raw = p.known[wide.id]!.form.join(' '), mine = Object.entries(p.known).filter(([, k]) => k.form.join(' ') === raw).sort((x, y) => (y[1].uses ?? 0) - (x[1].uses ?? 0) || x[0].localeCompare(y[0])), top = mine[0]!, second = mine.find(([id]) => id !== top[0]), word = wide.f.word, nm = (id: string) => { const t = thing(w, p, id, true); return t.startsWith(`${word}, `) ? t.slice(word.length + 2) : t; }, doubt = lens.skepticism > 0.1;
    const first = `${top[1].heard ? `I had the word ${word} from others, for ${nm(top[0])}` : `By what I saw, I named ${nm(top[0])}, and called it ${word}`}`, then = second ? `${mine.length > 2 ? `Then ${nm(second[0])}, and ${mine.length - 2} more, came` : `Then ${nm(second[0])} came`} to be called ${word} as well` : '', tail = doubt ? 'Lately I wonder whether they are one thing, or only look near to one another' : second && (second[1].uses ?? 0) > 0 ? `I have never had cause to tell ${nm(top[0])} from ${nm(second[0])}, and it has not cost me yet` : 'It has served me well enough';
    out.push({ kind: 'category', w: 0.3 + 0.01 * Math.min(15, wide.c.n) + 0.8 * lens.skepticism + 0.2 * jit(w, p, 'cat'), ids: [wide.id, ...wide.c.ids], say: `${[first, then, tail].filter(Boolean).join('. ')}.`, ask: second ? `Is ${nm(second[0])} the same as ${nm(top[0])}, where you come from?` : 'Do you have one word for it, where you come from?', lineage: { text: `It began as the word for one thing, and was used for the next that looked near enough, and the next. Nobody decided it. The whole people use it for ${wide.c.n} things now.`, ids: [wide.id] } }); }
  out.push(...innerPursuits(w, p), ...practicePursuits(w, p), ...gatheringPursuits(w, p), ...trustPursuits(w, p), ...dayPursuits(w, p), ...codexTellings(w, p), ...counselPursuits(w, p), ...advantagePursuits(w, p), ...schemePursuits(w, p), ...reactionPursuits(w, p), ...knotPursuits(w, p), ...opinionPursuits(w, p), ...selfPursuits(w, p), ...wordPursuits(w, p));
  // One of each kind, the strongest; craft is common to all of them, so it counts for less against what is rare in a life.
  const best = new Map<string, Pursuit>(); for (const y of out) { const x = veil(w, p, y, listener); if (!x) continue; const v = { ...x, w: x.kind === 'craft' ? x.w * 0.7 : x.kind === 'puzzle' ? x.w * 0.8 : x.kind === 'category' ? x.w * 0.5 : x.kind === 'practice' ? x.w * 0.8 : x.kind === 'edge' ? x.w * 1.45 : x.w }; if (!best.has(x.kind) || best.get(x.kind)!.w < v.w) best.set(x.kind, v); }
  return [...best.values()].sort((a, b) => b.w - a.w);
}
const yearsAgo = (w: NativeCivilization, t: number) => { const y = Math.round((w.ticks - t) / YEAR); return y <= 0 ? 'this year' : y === 1 ? 'a year ago' : `${y} years ago`; };

/** What she says to this one now: drawn from her few strongest, weighted by how strong, and changing with the season and with who asks, so the same person does not give the same testimony to everyone every time. */
export function voiceOf(w: NativeCivilization, p: NativePerson, listener?: string): Pursuit | undefined {
  const tales = [storyOf(w, p, listener), workStoryOf(w, p, listener), lifeStoryOf(w, p, listener), taleOf(w, p, listener)].filter(Boolean) as Pursuit[];
  if (tales.length) { const wt = tales.map(x => x.w * x.w), tot = wt.reduce((u, v) => u + v, 0); let r = ((hash(`${w.descent.seed}:tale:${p.id}:${listener ?? ''}:${Math.floor(w.ticks / 240)}`) % 10000) / 10000) * tot; for (let i = 0; i < tales.length; i++) { r -= wt[i]!; if (r <= 0) return tales[i]; } return tales[0]; }
  const top = pursuitsOf(w, p, listener).slice(0, 4); if (!top.length) return undefined; const wt = top.map(x => x.w * x.w), tot = wt.reduce((a, b) => a + b, 0);
  let r = ((hash(`${w.descent.seed}:voice:${p.id}:${listener ?? ''}:${Math.floor(w.ticks / 240)}`) % 10000) / 10000) * tot; for (let i = 0; i < top.length; i++) { r -= wt[i]!; if (r <= 0) return top[i]; } return top[0];
}
