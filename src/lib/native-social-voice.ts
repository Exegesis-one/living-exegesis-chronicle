// What people say of whom they believe, what their days out have cost them, and what they have made into tellings: trust (w.trust), everyday encounters (w.encounters), the codex (w.codex).
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Pursuit } from './native-pursuit';
import { thing, show as showForm } from './native-thing-names';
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
const TROUBLE: Record<string, string> = { wet: 'the wet', cold: 'the cold', wind: 'the wind', flood: 'the flooding', mud: 'the mud', smoke: 'the smoke', fuel: 'the fuel', gap: 'the gap in the way', steep: 'the steepness', load: 'the loads', water: 'the water', haul: 'the hauling', rub: 'the rubbing', rough: 'the rough going', heat: 'the heat' };
export const WAYS: Record<string, string> = { hearth: 'keeping fire', dwell: 'building my house', road: 'the road', span: 'crossing the water', boat: 'the boat', tack: 'carrying', hunt: 'the hunt', gather: 'gathering', fish: 'fishing' };
/** What she asked of whom, whether she took it, how it served her; and what she was asked and how the ones she advised fared. Read from w.counsel. */
export function counselPursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  if (p.diedAt !== undefined) return []; const all = (w.counsel ?? []).filter(c => c.asker === p.id || c.advisor === p.id); if (!all.length) return [];
  const out: Pursuit[] = [], asked = all.filter(c => c.asker === p.id), given = all.filter(c => c.advisor === p.id), tr = (c: { problem: string }) => TROUBLE[c.problem] ?? `the ${c.problem}`;
  const notable = asked.filter(c => c.outcome === 'refused' || c.result === 'worse' || c.result === 'misread').at(-1) ?? asked.filter(c => c.outcome === 'joined').at(-1) ?? asked.at(-1);
  if (notable) { const a = person(w, notable.advisor); if (a) { const way = WAYS[notable.domain] ?? 'it', nm = notable.name;
    const say = notable.outcome === 'refused' ? `I went to ${a.name} ${ago(w, notable.t)} about ${tr(notable)} in ${way}. Theirs answered better than mine, and I would not take it from them${notable.trust < 0.45 ? '; I do not trust their word' : ''}.`
      : notable.outcome === 'joined' ? `${ago(w, notable.t)} I put ${a.name}'s way of ${way} together with my own, for ${tr(notable)}, and made the ${nm}.`
      : notable.result === 'better' ? `${tr(notable)} was on me ${ago(w, notable.t)}, and I asked ${a.name}. I took the ${nm} from them, and it held.`
      : notable.result === 'same' ? `I asked ${a.name} about ${tr(notable)} ${ago(w, notable.t)}, and took the ${nm}. It did no better than what I had.`
      : `I took the ${nm} from ${a.name} ${ago(w, notable.t)} for ${tr(notable)}, and it did worse than mine${notable.result === 'misread' ? '; I think I misread how it was made' : ''}. I ask them less now.`;
    out.push({ kind: 'counsel', w: 0.55 * (0.35 + (notable.outcome === 'refused' ? 0.3 : 0) + (notable.result === 'worse' || notable.result === 'misread' ? 0.35 : 0) + (notable.outcome === 'joined' ? 0.2 : 0) + 0.1 * Math.min(4, asked.length) + 0.3 * jit(w, p, 'cs')), say, ask: `If you know a better answer to ${tr(notable)}, tell me`, ids: [a.id], who: a.id }); } }
  if (given.length) { const took = given.filter(c => c.outcome === 'took' || c.outcome === 'joined'), refused = given.filter(c => c.outcome === 'refused'), held = took.filter(c => c.result === 'better').length, failed = took.filter(c => c.result === 'worse' || c.result === 'misread').length, last = given.at(-1)!, who = person(w, last.asker);
    const say = `${given.length === 1 ? 'Someone has' : `${given.length} have`} come to me about ${tr(last)}${who && given.length === 1 ? `: ${who.name}` : ''}. ${took.length ? `${times(took.length)} they took what I showed them${held ? `, and it held ${times(held)}` : ''}${failed ? `, and it failed them ${times(failed)}` : ''}.` : ''}${refused.length ? ` ${refused.length === 1 ? 'One' : times(refused.length)} would not take it from me.` : ''}`.replace(/\s+/g, ' ').trim();
    out.push({ kind: 'counsel', w: 0.55 * (0.3 + 0.1 * Math.min(4, given.length) + (failed ? 0.25 : 0) + (refused.length ? 0.2 : 0) + 0.3 * jit(w, p, 'cg')), say, ask: 'If it failed those I advised, tell me what I got wrong', ids: given.slice(-3).map(c => c.asker) }); }
  return out;
}
/** Where she stands against the others and what she has done about it: raising a house, bettering a way she copied, keeping a way back, giving it wrong; and what was done to her. Read from w.advantage. */
export function advantagePursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  if (p.diedAt !== undefined) return []; const all = (w.advantage ?? []).filter(m => m.who === p.id || m.vs === p.id); if (!all.length) return [];
  const m = all.filter(x => x.kind !== 'display' || x.who === p.id).at(-1) ?? all.at(-1)!, mine = m.who === p.id, other = person(w, mine ? m.vs : m.who), way = WAYS[m.domain ?? ''] ?? 'it', nm = other?.name ?? 'a neighbour', when = ago(w, m.t);
  const say = m.kind === 'display' ? (mine ? `${when} I put more into my house than the weather asks${other ? `, to stand above ${nm}'s` : ''}${(m.level ?? 0) > 0.5 ? '. It is colder for it' : ''}.` : `${nm} raised their house against mine ${when}.`)
    : m.kind === 'exceed' ? (mine ? `I took ${nm}'s way of ${way} ${when} and made it better than theirs.` : `${nm} took my way of ${way} ${when} and bettered it.`)
    : m.kind === 'withheld' ? (mine ? `${nm} asked me about ${way} ${when}, and I did not show them.` : `I asked ${nm} about ${way} ${when} and was turned away.`)
    : mine ? `${nm} asked me about ${way} ${when}, and I showed them it wrong.` : '';
  if (!say) return [];
  return [{ kind: 'edge', w: 0.55 * (0.35 + (m.kind === 'withheld' || m.kind === 'misled' ? 0.3 : 0) + 0.1 * Math.min(4, all.length) + 0.3 * jit(w, p, 'adv')), say, ask: m.kind === 'display' ? 'If you have seen their house, tell me how it stands against mine' : `If you know ${nm}, tell me what you make of them`, ids: other ? [other.id] : [] }];
}
/** Her own long plans and what was done to her by another's: a way she keeps back, a pool laid by with another, and the turning of it; a store that runs low. Read from w.schemes. */
export function schemePursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  if (p.diedAt !== undefined) return []; const all = (w.schemes ?? []).filter(s => s.by === p.id || s.vs === p.id && s.kind !== 'secret'); if (!all.length) return [];
  const out: Pursuit[] = [], yrs = (s: { t0: number; end?: number }) => Math.max(1, Math.round(((s.end ?? w.ticks) - s.t0) / YEAR));
  for (const s of all.slice(-4)) { const mine = s.by === p.id, o = person(w, mine ? s.vs : s.by), nm = o?.name ?? 'another'; let say = '', weight = 0.4, ask = '';
    if (s.kind === 'secret' && mine) { if (s.stage === 'working') { say = `There is a way of ${WAYS[s.domain ?? ''] ?? 'working'} that I hold and no one near me does. I teach it to no one.`; ask = 'What would you give me for it?'; weight = 0.45; } else if (s.stage === 'lost') { say = `I held a way of ${WAYS[s.domain ?? ''] ?? 'working'} alone, and now others have it as well as I.`; ask = 'Who showed them?'; weight = 0.4; } }
    else if (s.kind === 'ally') { const t = s.stage;
      if (t === 'working') { say = `I have put in with ${nm} for ${times(yrs(s))} years now, and what we hold together grows.`.replace('for once years', 'a year'); ask = `What do you make of ${nm}?`; weight = 0.4; }
      else if (t === 'turned') { say = mine ? `I put in with ${nm} ${ago(w, s.t0)}, and when there was enough I kept it. I would not say so to them.` : `I put in with ${nm} ${ago(w, s.t0)}, and ${nm} kept all of it. I will not work beside them again.`; ask = mine ? 'Would you have done differently?' : `If you see ${nm}, you will know what I think`; weight = mine ? 0.8 : 1.1; }
      else if (t === 'shared') { say = `${nm} and I put in together ${ago(w, s.t0)} and shared what came of it. I would do it again.`; ask = 'Is there anyone you would trust so?'; weight = 0.5; } }
    else if (s.kind === 'ward') { if (!mine && s.stage === 'working' && (s.taken ?? 0) > 0) { say = 'My store runs lower than it should, and I do not know who takes from it.'; ask = 'Have you lost as well?'; weight = 0.9; }
      else if (s.stage === 'exposed') { say = mine ? `They found out about ${nm} and me. They look at me differently now.` : `I found that ${nm} had been taking from my store.`; ask = mine ? 'What have you heard?' : `What do you know of ${nm}?`; weight = mine ? 0.7 : 1.1; } }
    const sly = mine && (s.kind === 'ally' && s.stage === 'turned' || s.kind === 'ward' && s.stage === 'exposed'); if (say) out.push({ kind: 'edge', w: 0.55 * (weight + 0.3 * jit(w, p, s.id)), say, ask, ids: o ? [o.id] : [], ...(sly ? { guard: 0.9 } : {}) }); }
  return out.sort((a, b) => b.w - a.w).slice(0, 2);
}
/** What was done to her or by her that left its mark, and what she did with the feeling: in her own words, never named. Read from w.reactions. */
export function reactionPursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  if (p.diedAt !== undefined) return []; const mine = (w.reactions ?? []).filter(r => r.who === p.id && r.cause !== 'gain'); if (!mine.length) return [];
  const r = [...mine].sort((a, b) => b.felt - a.felt || b.t - a.t)[0]!, o = person(w, r.ref), nm = o?.name ?? 'someone', onto = person(w, r.onto)?.name, when = ago(w, r.t);
  const what = ({ loss: `${nm} died ${when}`, betrayal: `${nm} turned on me ${when}`, shame: `${nm} found me out ${when}`, rejection: `${nm} would not show me ${when}`, rivalry: `${nm} set themselves above me ${when}`, failure: `${nm}'s way failed me ${when}`, birth: `${nm} was born to me ${when}`, mastery: `I worked out a better way ${when}`, hardship: `the lean days came on me ${when}`, levy: `${nm} took their share from me ${when}`, kindness: `${nm} and I did well by each other ${when}`, gain: '' } as Record<string, string>)[r.cause];
  if (!what) return [];
  const how = r.channel === 'discharge' ? 'I went over it until it was done.' : r.channel === 'form' ? 'I put it into my work.' : r.channel === 'displace' ? `I took it out on ${onto ?? 'those near me'}, and I am not proud of it.` : (p.tol ?? 0) > 0.25 ? 'I turned from it to what eases me, and it takes more of that now than it did.' : 'I turned from it to what eases me.';
  const heavy = (p.load ?? 0) > 0.8 ? ' It sits heavy on me, more than it should.' : '';
  return [{ kind: 'edge', w: 0.55 * (0.3 + 0.8 * Math.min(1, r.felt) + (r.channel === 'defer' || r.channel === 'displace' ? 0.2 : 0) + (heavy ? 0.2 : 0) + 0.3 * jit(w, p, 'rx')), guard: /not proud|eases me|took it out/.test(how) ? 0.9 : r.cause === 'shame' ? 0.85 : heavy ? 0.6 : 0.3, face: `${what[0]!.toUpperCase()}${what.slice(1)}.`, say: `${what[0]!.toUpperCase()}${what.slice(1)}. ${how}${heavy}`, ask: r.cause === 'loss' ? 'Did you know them?' : r.cause === 'kindness' ? 'Is there anyone you deal with so?' : `What do you know of ${nm}?`, ids: o ? [o.id] : [] }];
}
/** What a thing she meets every day has come to mean to her: the river, the trees, the fire, her own door, a neighbour. Read from p.knots. */
export function knotPursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  if (p.diedAt !== undefined || !p.knots) return []; const THING: Record<string, string> = { canopy: 'the trees', water: 'the water', fire: 'the fire', home: 'my own door' };
  const top = Object.entries(p.knots).filter(([, k]) => Math.abs(k.v) > 0.18 && k.by).sort((a, b) => Math.abs(b[1].v) * (1 - b[1].h * 0.5) - Math.abs(a[1].v) * (1 - a[1].h * 0.5))[0]; if (!top) return [];
  const [id, k] = top, kind = id.split(':')[0]!, o = person(w, k.by), who = kind === 'who' ? person(w, id.slice(4)) : undefined; if (!o && !who) return [];
  const thing = kind === 'who' ? who!.name : THING[kind]; if (!thing) return []; const nm = o?.name ?? 'someone';
  const say = kind === 'who' ? (k.v < 0 ? `I cannot see ${thing} without ${k.by === who!.id ? 'remembering what they did' : `thinking of ${nm}`}.` : `${thing} is a comfort to me whenever I see them.`) : (k.v < 0 ? `I cannot look at ${thing} without thinking of ${nm}.` : `${thing[0]!.toUpperCase()}${thing.slice(1)} ${kind === 'canopy' ? 'are' : 'is'} easier to bear for ${nm}.`);
  return [{ kind: 'edge', w: 0.55 * (0.3 + Math.min(0.8, Math.abs(k.v)) + 0.3 * jit(w, p, 'kn')), say, ask: k.v < 0 ? `Do you know what happened with ${nm}?` : `What is ${nm} to you?`, ids: o ? [o.id] : [], ...(kind === 'who' ? { guard: k.v < 0 ? 0.55 : 0.3, ...(k.v < 0 ? { face: `I do not say much to ${thing}.` } : {}) } : {}) }];
}
export const ADJ: Record<string, [string, string]> = { smart: ['quick', 'slow'], caring: ['kind', 'cold'], honest: ['straight', 'crooked'], weak: ['easily led', 'hard to turn'], helpful: ['would help me', 'would not lift a hand for me'], look: ['easy on the eye', 'hard to look at'], smell: ['clean to be near', 'unpleasant to be near'] };
export const WHYK: Record<string, string> = { betrayal: 'they turned on me', shame: 'of how it came out between us', rejection: 'they turned me away', rivalry: 'they set themselves over me', failure: 'what they showed me failed', loss: 'we lost someone', kindness: 'we did well by each other', gain: 'it went well between us' };
/** What she thinks of one person she knows, and a time she remembers with them: what they spoke of, what she recalls them doing (which may be more than happened), and what she makes of it. Read from p.regard. It may be wrong; it is hers. */
export function opinionPursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  if (p.diedAt !== undefined || !p.regard) return []; const pick = Object.entries(p.regard).filter(([id, r]) => r.n >= 3 && person(w, id)?.diedAt === undefined).sort((a, b) => Math.abs(b[1].felt) + 0.02 * b[1].n - Math.abs(a[1].felt) - 0.02 * a[1].n)[0]; if (!pick) return [];
  const [id, R] = pick, o = person(w, id); if (!o) return []; const tr = Object.entries(R.est).filter(([, v]) => Math.abs(v) > 0.3).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(([k, v]) => ADJ[k]![v > 0 ? 0 : 1]); if (tr.length < 1 && Math.abs(R.felt) < 0.25) return [];
  const e = [...R.why].sort((a, b) => b.s * (1 + 0.3 * (b.add?.length ?? 0)) - a.s * (1 + 0.3 * (a.add?.length ?? 0)))[0], third = person(w, e?.with), when = e ? ago(w, e.t) : '';
  const what = !e ? '' : e.kind === 'told' ? `${third?.name ?? 'someone'} told me about them ${when}, and I have watched for it since.` : e.kind === 'talk' || e.kind === 'recalled' ? `${when[0]!.toUpperCase()}${when.slice(1)} we were ${e.topic === 'gossip' ? `talking about ${third?.name ?? 'another'}` : e.topic === 'craft' ? `talking over ${WAYS[e.dom ?? ''] ?? 'the work'}` : 'passing the day'}.` : `${WHYK[e.kind] ? `It began when ${WHYK[e.kind]}.` : ''}`;
  const add = e?.add?.length ? ` They ${e.add.join(' and ')}.` : '', twist = e?.twist === 'sour' ? ' I think they only did it to be seen.' : e?.twist === 'kind' ? ' They meant well, even then.' : '';
  const head = R.felt > 0.25 ? `I think well of ${o.name}` : R.felt < -0.25 ? `I do not like ${o.name}` : `I have a view of ${o.name}`;
  return [{ kind: 'edge', w: 0.55 * (0.3 + Math.min(0.9, Math.abs(R.felt)) + (e?.add?.length ? 0.15 : 0) + 0.3 * jit(w, p, `op:${id}`)), say: `${head}${tr.length ? `: ${tr.join(', ')}` : ''}. ${what}${add}${twist}`.replace(/\s+/g, ' ').trim(), ask: `Is that how ${o.name} seems to you?`, ids: [o.id, ...(third ? [third.id] : [])], ...(R.felt < -0.25 ? { guard: 0.35 } : {}) }];
}

/** What she turns over, and the self she measures against: the picture she goes back to, and the one she holds up. */
export function selfPursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  const M = p.mind; if (p.diedAt !== undefined || !M) return []; const out: Pursuit[] = [], F = M.fant, S = M.self, o = F?.ref ? person(w, F.ref) : undefined;
  if (F && F.heat > 0.2) { const say = F.kind === 'avenge' && o ? `I have thought a good deal about ${o.name}, and how it might be put right.` : F.kind === 'rise' ? 'I keep seeing myself higher than this. I think about it more than I should.' : F.kind === 'flee' ? 'Some nights I think of simply walking out and not coming back.' : o ? `I go back over what ${o.name} did, again and again.` : '';
    const face = F.kind === 'rise' ? 'I mean to do better by my house than this.' : F.kind === 'grievance' && o ? `I have nothing to say against ${o.name}.` : undefined;
    if (say) out.push({ kind: 'edge', w: 0.55 * (0.3 + Math.min(0.9, F.heat)), say, ask: o ? `Do you think about ${o.name} too?` : 'Do you ever think of leaving?', ids: o ? [o.id] : [], guard: F.kind === 'avenge' ? 0.95 : F.kind === 'flee' ? 0.9 : 0.8, ...(face ? { face } : {}) }); }
  const mo = S?.model ? person(w, S.model) : undefined; if (S && mo && S.ideal - S.actual > 0.1) out.push({ kind: 'edge', w: 0.55 * (0.3 + Math.min(0.8, S.ideal - S.actual)), say: `I would be glad to be what ${mo.name} is.`, ask: `How did ${mo.name} come to it?`, ids: [mo.id], guard: 0.75, face: `${mo.name} has done well, and there is a good deal to learn from them.` });
  return out;
}
export const CAUSE_GLOSS: Record<string, string> = { betrayal: 'one I trusted turning on me', shame: 'being found out', rejection: 'being turned away', rivalry: 'another setting themselves over me', failure: 'a way failing me when I leaned on it', loss: 'a death among us', kindness: 'a kindness given and returned', gain: 'things going well', birth: 'a child coming', mastery: 'working a thing out at last', hardship: 'a hard season', levy: 'what is taken from me' };
const BORE_GLOSS: Record<string, string> = { discharge: 'going over a hurt until it is done', defer: 'turning from a hurt to what eases it', displace: 'putting a hurt onto someone weaker', form: 'putting a hurt into the work' };
const REL_GLOSS: Record<string, string> = { kin: ' from one of my own blood', housemate: ' from one under my roof', neighbour: ' from a neighbour', far: ' from one far off', none: '' };
/** A word she has coined or been given for a kind of trouble, and what it is for: said as hers, with how often she has needed it. */
export function wordPursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  if (p.diedAt !== undefined || !p.sitWords || !p.lived) return []; const out: Pursuit[] = [];
  for (const [k, sw] of Object.entries(p.sitWords)) { const n = p.lived[k] ?? 0; if (n < 3) continue; const f = Object.fromEntries(k.split('|').map(x => x.split('=') as [string, string])); let gloss = '', guard = 0;
    if (f.felt && f.by) gloss = `${CAUSE_GLOSS[f.felt] ?? f.felt}${REL_GLOSS[f.by] ?? ''}`; else if (f.bore) { gloss = BORE_GLOSS[f.bore] ?? ''; guard = f.bore === 'displace' || f.bore === 'defer' ? 0.85 : 0; }
    else if (f.cannot) gloss = f.cannot === 'bear' ? `not being able to bear the sight of ${REL_GLOSS[f.with ?? 'none']?.replace(' from ', '') || 'someone'}` : `being eased by the sight of ${REL_GLOSS[f.with ?? 'none']?.replace(' from ', '') || 'someone'}`;
    else if (f.scheme) { gloss = f.scheme === 'ally' ? (f.stage === 'turned' ? 'putting in with another and having them keep it all' : 'putting in with another') : f.scheme === 'ward' ? 'having your store taken from by one close' : 'holding a way no one else has'; guard = f.stage === 'turned' && f.mine === 'yes' ? 0.9 : 0; }
    if (!gloss) continue; const by = person(w, sw.from ?? '');
    out.push({ kind: 'edge', w: 0.55 * (0.3 + Math.min(0.9, n / 12) + 0.3 * jit(w, p, `sw:${k}`)), say: `${sw.from && by ? `${by.name} gave me the word` : 'We have a word'} ${showForm(w, sw.form)} for ${gloss}. I have needed it ${n > 12 ? "more times than I can count" : `${n} times`}.`, ask: 'Do you have a word for that, where you come from?', ids: by ? [by.id] : [], ...(guard ? { guard } : {}) }); }
  return out.sort((a, b) => b.w - a.w).slice(0, 1);
}
