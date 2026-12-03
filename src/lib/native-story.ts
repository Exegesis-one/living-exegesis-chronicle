// People tell what happened, they do not recite what they hold. A story here is composed at read time from the dated things in her own records, and told in the order they came (Labov: orientation, a run of
// complicating events, an evaluation, and where it stands now). The subject is the one she has most to tell of: the person she has felt most about, with the events she can recall of them (what she saw,
// what she was told and by whom, what they talked of, what she asked of them and how it went, what she did about it); or, failing that, the trouble she took to someone about her work. Nothing is
// written beforehand: the events, the order, who was told by whom, what she added to make it better than it was, how she bore it, are hers and the world's. What she tells depends on who asks: each clause
// carries the guard of what it exposes, and passes only for one she trusts (native-disclosure.ts), so a stranger hears what happened and a friend hears how it was for her.
// Scholarship (from memory): Labov & Waletzky (narrative structure), Bruner (narrative construction of reality), McAdams (life stories), Bartlett (reconstruction in recall), Goffman (what is shown and what is kept back).
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Pursuit } from './native-pursuit';
import { counselOf } from './native-counsel';
import { relOf } from './native-situations';
import { veil, openTo } from './native-disclosure';
import { WAYS, ADJ, CAUSE_GLOSS } from './native-social-voice';
import { hash } from './library';

const YEAR = 960;
interface Beat { t: number; text: string; v: number; guard?: number; face?: string; kind: string }
const person = (w: NativeCivilization, id?: string) => id ? w.people.find(q => q.id === id) : undefined;
const sent = (s: string) => /^(we|they|i|the|it|after|then|not|soon|within|last|this)\b/i.test(s) ? cap(s) : s;
const cap = (s: string) => s ? s[0]!.toUpperCase() + s.slice(1) : s;
const when = (w: NativeCivilization, t: number) => { const y = Math.round((w.ticks - t) / YEAR); return y <= 0 ? 'this year' : y === 1 ? 'last year' : `${y} years back`; };
const pick = <T,>(w: NativeCivilization, p: NativePerson, k: string, xs: T[]) => xs[hash(`${w.descent.seed}:${p.id}:story:${k}`) % xs.length]!;
const T3: Record<string, [string, string]> = { smart: ['quick', 'slow'], caring: ['kind', 'cold'], honest: ['straight', 'crooked'], weak: ['easily led', 'hard to turn'], helpful: ['ready to help', 'slow to help'], look: ['good to look at', 'hard to look at'], smell: ['clean to be near', 'foul to be near'] };
const BEAR: Record<string, string> = { discharge: 'I went over it until it was done', defer: 'I turned from it to what eases me', displace: 'I took it out on one weaker than me', form: 'I put it into my work' };
const SAW: Record<string, string> = { betrayal: 'turned on me', shame: 'shamed me', rejection: 'turned me away', rivalry: 'set themselves over me', failure: 'let me down', loss: 'was with me when we lost someone', kindness: 'did well by me', gain: 'did well by me', birth: 'was there when the child came', mastery: 'showed me what they could do' };
const VAL: Record<string, number> = { betrayal: -1, shame: -0.6, rejection: -0.8, rivalry: -0.6, failure: -0.6, loss: -0.4, kindness: 1, gain: 0.6, birth: 0.5, mastery: 0.4 };
function beatsAbout(w: NativeCivilization, p: NativePerson, id: string): Beat[] {
  const o = person(w, id)!, R = p.regard![id]!, out: Beat[] = [];
  const told: { who: string; t: number; add?: string[]; tw?: string; s: number }[] = [], talks: Map<string, { t: number; n: number; e: typeof R.why[number] }> = new Map(), tail = (e: typeof R.why[number]) => `${e.add?.length ? `; they ${e.add.join(' and ')}` : ''}${e.twist === 'sour' ? ', and I think they only did it to be seen' : e.twist === 'kind' ? ', and they meant well, even then' : ''}`;
  for (const e of R.why) { const third = person(w, e.with);
    if (e.kind === 'told') told.push({ who: third?.name ?? 'somebody', t: e.t, s: e.s, ...(e.add ? { add: e.add } : {}), ...(e.twist ? { tw: e.twist } : {}) });
    else if (e.kind === 'talk' || e.kind === 'recalled') { const k = `${e.topic}:${e.dom ?? ''}:${e.with ?? ''}`, c = talks.get(k); talks.set(k, { t: c ? Math.min(c.t, e.t) : e.t, n: (c?.n ?? 0) + 1, e }); }
    else if (SAW[e.kind]) out.push({ t: e.t, kind: e.kind, v: VAL[e.kind] ?? 0, text: `${o.name} ${SAW[e.kind]}${tail(e)}`, ...(e.kind === 'shame' ? { guard: 0.6 } : {}) }); }
  if (told.length) { const sx = R.why.find(e => e.kind === 'told' && e.said), said0 = sx?.said?.kind === 'trait' ? `${person(w, sx.with)?.name ?? 'somebody'} told me ${o.name} was ${T3[sx.said.trait!]?.[(sx.said.v ?? 0) > 0 ? 0 : 1]}${sx.said.reply === 'agreed' ? ', and I had thought so too' : sx.said.reply === 'doubted' ? ', though I doubted it' : ''}` : undefined, names = [...new Set(told.map(x => x.who))].slice(0, 3), list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]!, st = told.sort((x, y) => Math.abs(y.s) - Math.abs(x.s))[0]!; out.push({ t: Math.min(...told.map(x => x.t)), kind: 'told', v: st.s, text: said0 && told.length === 1 ? said0 : `${list} told me about ${o.name}${st.add?.length ? `; they said ${o.name} ${st.add.join(' and ')}` : ''}${st.tw === 'sour' ? ', and I think they only did it to be seen' : ''}` }); }
  const said = (e: typeof R.why[number]): string | undefined => { const x = e.said; if (!x) return undefined; const mine = x.by === p.id, third = person(w, x.of ?? e.with), adj = x.trait ? T3[x.trait]?.[(x.v ?? 0) > 0 ? 0 : 1] : '';
    if (x.kind === 'trait') return mine ? `I told ${o.name} that ${third?.name ?? 'another'} was ${adj}${x.reply === 'agreed' ? ', and they agreed' : x.reply === 'doubted' ? ', and they would not have it' : ''}` : `${o.name} told me that ${third?.name ?? 'another'} was ${adj}${x.reply === 'agreed' ? ', and I agreed' : x.reply === 'doubted' ? ', and I doubted it' : ''}`;
    if (x.kind === 'own') { const g = CAUSE_GLOSS[x.cause ?? ''] ?? x.cause, who = person(w, x.ref), bk = x.back ? CAUSE_GLOSS[x.back.cause] ?? x.back.cause : ''; return mine ? `I told ${o.name} of ${g}${who && x.ref !== o.id ? ` with ${who.name}` : ''}${bk ? `, and they told me of ${bk}` : ''}` : `${o.name} told me of ${g}${bk ? `, and I told them of ${bk}` : ''}`; }
    if (x.kind === 'way') return `we set our ways of ${WAYS[x.way ?? ''] ?? 'the work'} side by side, and ${(x.better === 'told') === mine ? 'mine was the better' : 'theirs was the better'}`; return undefined; };
  for (const { t, n, e } of [...talks.values()].sort((x, y) => y.n - x.n).slice(0, 2)) { const third = person(w, e.with); out.push({ t, kind: 'talk', v: 0.1 * e.s, text: said(e) ?? `${o.name} and I talked ${e.topic === 'gossip' ? `about ${third?.name ?? 'someone else'}` : e.topic === 'craft' ? `over ${WAYS[e.dom ?? ''] ?? 'the work'}` : 'of nothing much'}${n > 1 ? ', more than once' : ''}${tail(e)}` }); }
  for (const r of w.reactions ?? []) if (r.who === p.id && r.ref === id && SAW[r.cause] && !out.some(b => Math.abs(b.t - r.t) < 40 && b.kind === r.cause)) out.push({ t: r.t, kind: r.cause, v: VAL[r.cause] ?? 0, text: `${o.name} ${SAW[r.cause]}`, ...(r.channel === 'displace' || r.channel === 'defer' ? {} : {}) });
  for (const c of counselOf(w, p.id).filter(c => c.asker === p.id && c.advisor === id || c.advisor === p.id && c.asker === id)) { const mine = c.asker === p.id, dom = WAYS[c.domain] ?? 'the work'; out.push({ t: c.t, kind: 'counsel', v: c.result === 'better' ? 0.5 : c.result === 'worse' || c.result === 'misread' ? -0.5 : c.outcome === 'withheld' || c.outcome === 'misled' ? -0.7 : 0.1,
    text: mine ? (c.outcome === 'withheld' ? `I went to ${o.name} about ${dom}, and they kept it back from me` : c.outcome === 'misled' ? `I went to ${o.name} about ${dom}, and what they gave me was wrong` : c.outcome === 'refused' ? `I went to ${o.name} about ${dom}, and would not take what they offered` : `I asked ${o.name} about ${dom}${c.result === 'better' ? ', and it went better for me' : c.result === 'worse' ? ', and it went worse for me' : ''}`) : `${o.name} came to me about ${dom}` }); }
  return out.sort((a, b) => a.t - b.t);
}
/** The story she would tell of the one she has most to tell of, as much of it as this listener has earned. */
export function storyOf(w: NativeCivilization, p: NativePerson, listener?: string): Pursuit | undefined {
  if (p.diedAt !== undefined || !p.regard) return undefined; const cands = Object.entries(p.regard).filter(([id, r]) => r.n >= 3 && person(w, id)?.diedAt === undefined && person(w, id)).map(([id, r]) => ({ id, r, score: Math.abs(r.felt) * (1 + 0.15 * r.why.length) + 0.1 * Math.min(1, r.why.length / 5) })).sort((a, b) => b.score - a.score).slice(0, 8).map(c => ({ ...c, score: c.score + 0.25 * Math.min(3, beatsAbout(w, p, c.id).filter(b => b.kind !== 'talk').length) })).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)), top = cands[0]; if (!top || top.score < 0.12) return undefined;
  const pickIdx = ((hash(`${w.descent.seed}:subj:${p.id}:${listener ?? ''}:${Math.floor(w.ticks / 240)}`) % 100) < 55 || cands.length < 2) ? 0 : ((hash(`${w.descent.seed}:subj2:${p.id}:${Math.floor(w.ticks / 240)}`) % 100) < 70 || cands.length < 3 ? 1 : 2), pk = cands[pickIdx]!.score >= 0.12 ? cands[pickIdx]! : top;
  const id = pk.id, o = person(w, id)!, R = pk.r, all = beatsAbout(w, p, id); if (all.length < 2) return undefined;
  // the few she would tell: the strongest, kept in the order they came
  const keep = [...all].sort((a, b) => Math.abs(b.v) + (b.kind === 'told' ? 0.2 : b.kind === 'talk' ? -0.4 : 0) - Math.abs(a.v) - (a.kind === 'told' ? 0.2 : a.kind === 'talk' ? -0.4 : 0) || a.t - b.t).slice(0, 2 + Math.round(2 * openTo(w, p, listener) / 0.6)).sort((a, b) => a.t - b.t);
  const rel = relOf(p, o), orient = rel === 'kin' ? `${o.name} is of my own blood` : rel === 'housemate' ? `${o.name} lives under my roof` : rel === 'neighbour' ? `${o.name} lives near me` : `I know ${o.name} from farther off`, first = keep[0]!;
  const parts: string[] = [`${orient}, and ${first.kind === 'told' ? 'I heard of them' : 'it began'} ${when(w, first.t)}.`]; let prev = first, used = 0; parts.push(`${sent(first.text)}.`);
  const LEADS = ['After that', 'Then', 'Not long after', 'The next year', 'Soon after', 'Within the season'];
  for (const b of keep.slice(1)) { const gap = b.t - prev.t, flip = Math.abs(b.v) > 0.4 && Math.abs(prev.v) > 0.4 && Math.sign(b.v) !== Math.sign(prev.v), lead = gap > YEAR * 1.5 ? cap(when(w, b.t)) : gap < YEAR * 0.25 ? LEADS[(2 + used++) % LEADS.length]! : LEADS[(used++) % LEADS.length]!; const v = veil(w, p, { say: b.text, ...(b.guard ? { guard: b.guard } : {}) }, listener); prev = b; if (!v) continue;
    parts.push(flip ? `${lead} it went the other way: ${v.say}.` : `${lead}, ${v.say}.`); }
  // how she bore it: only to one she trusts
  const rx = (w.reactions ?? []).filter(r => r.who === p.id && r.ref === id && BEAR[r.channel]).sort((a, b) => b.t - a.t)[0]; if (rx && (rx.channel === 'displace' || rx.channel === 'defer')) { const v = veil(w, p, { say: `${BEAR[rx.channel]}.`, guard: 0.85 }, listener); if (v) parts.push(v.say); } else if (rx) parts.push(`${cap(BEAR[rx.channel]!)}.`);
  const tr = Object.entries(R.est).filter(([, v]) => Math.abs(v) > 0.3).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2).map(([k, v]) => ADJ[k]![v > 0 ? 0 : 1]);
  const ev = R.felt > 0.25 ? `I think well of them${tr.length ? `: ${tr.join(' and ')}` : ''}.` : R.felt < -0.25 ? `I do not trust them${tr.length ? `; ${tr.join(' and ')}` : ''}.` : tr.length ? `${cap(tr.join(' and '))}, I would say.` : ''; const evv = ev && veil(w, p, { say: ev, ...(R.felt < -0.25 ? { guard: 0.35 } : {}) }, listener); if (evv) parts.push(evv.say);
  const k = p.knots?.[`who:${id}`]; if (k && k.v < -0.2) parts.push(pick(w, p, 'c-', ['I keep my distance now.', 'I do not go to them if I can help it.'])); else if (k && k.v > 0.2) parts.push(pick(w, p, 'c+', ['I go to them when it gets hard.', 'I am glad of them.']));
  return { kind: 'edge', w: 0.55 * (0.9 + pk.score), say: parts.join(' ').replace(/\s+/g, ' ').replace(/ ,/g, ','), ask: `Is that how ${o.name} seems to you?`, ids: [o.id, ...keep.map(b => person(w, undefined)?.id).filter(Boolean) as string[]] };
}
