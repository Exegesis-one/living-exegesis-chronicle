// Persisted, seeded semantic exchanges. No AI, wall-clock work or hidden count multipliers.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash, motifs } from './library';
import { THINKERS, thinkerOf, type Thinker } from './philosophy';
import { capacitiesOf } from './niche';
import { freshLearning, learnConversation, type ConversationLearning, type ConversationForm } from './conversation-learning';
import { buildMasterMyth, type MasterMyth, type MythEpisode } from './master-myth';
import type { WorldEvent } from './events';
import type { ConcernDomain } from './objections';

export const EXCHANGES_PER_CHARACTER = 10_000;
export const DISPUTE_INTERVAL = 100;
export const CIVIC_INTERVAL = 120;
export const LEGAL_THRESHOLDS = { precedent: 8, hearing: 24, court: 64 };
export type ReasonForm = 'ask' | 'evidence' | 'repair' | 'analogy' | 'deceive' | 'force';
const FORMS: ReasonForm[] = ['ask', 'evidence', 'repair', 'analogy', 'deceive', 'force'];
export interface HeldReading { episodeId: string; school: Thinker; claim: string; reason: string; confidence: number; fromId?: string }
export interface OtherMind { id: string; belief: string; aboutMe: string; confidence: number; trust: number; observed: number }
export interface CivicProfile {
  exchanges: number; heard: number; wins: number; reward: number; lies: number; exposed: number;
  forms: Record<ReasonForm, number>; schools: Record<Thinker, number>; readings: HeldReading[];
  minds: OtherMind[]; links: Record<string, number>; learning: ConversationLearning; teacherId?: string;
  /** Optional bounded history of changed readings; absent in old saves. */
  shifts?: PositionShift[];
}
export interface PositionShift { episodeId: string; from: string; to: string; byId: string; at: number }
export interface CivicExchange { speakerId: string; listenerId: string; form: ReasonForm; success: boolean; lie: boolean; exposed: boolean; lines: { by: string; text: string }[] }
export interface CivicState { version: 1; lastTick: number; profiles: Record<string, CivicProfile>; samples: CivicExchange[] }
const name = (c: CharacterCard) => c.entries.find(e => e.field === 'Name')?.value ?? c.id;
const clamp = (x: number) => Math.max(0.05, Math.min(0.95, x));
const schoolFor = (p: CivicProfile) => THINKERS.reduce((a, b) => p.schools[b] > p.schools[a] ? b : a, 'socrates');
export function interpretEpisode(e: MythEpisode, school: Thinker, c: CharacterCard): HeldReading {
  const subject = e.title.toLowerCase(), trade = c.entries.find(x => x.field === 'Occupation')?.value ?? 'household';
  const views: Record<Thinker, [string, string][]> = {
    spinoza: [[`${subject} follows from nature, not a punishment chosen for us`, 'each change follows earlier causes; understanding them gives us more power to act'],
      [`${subject} was the world working as it must, and no god sat in judgement`, 'whatever happens has its causes, and knowing them is the only freedom we get'],
      [`nobody willed ${subject}; it came about as weather comes`, 'once you trace the causes, fear gives way to use']],
    hume: [[`${subject} is an inherited account, not proof of its cause`, 'repeated tellings establish custom, but only repeated observations test an explanation'],
      [`${subject} is what our grandparents said, and saying is not seeing`, 'habit makes a story feel certain long before anyone has checked it'],
      [`we believe ${subject} because we were raised on it`, 'I trust what I have watched happen twice more than what I was told once']],
    kant: [[`${subject} asks for a rule that binds rulers and neighbours alike`, 'a duty cannot excuse my household while binding yours'],
      [`${subject} teaches that a law must hold for everyone or it is no law`, 'if I would not accept the rule turned on me, I have no right to press it'],
      [`the lesson of ${subject} is duty, owed the same by high and low`, 'what is right for one household must be right for all']],
    socrates: [[`${subject} leaves the first households with a question, not a final answer`, 'an account worth keeping must survive the questions we put to its teller'],
      [`${subject} is a riddle we keep misreading as an answer`, 'the honest thing is to keep asking until the story either holds or breaks'],
      [`no one who tells ${subject} has yet explained it to me`, 'if a teller cannot answer a plain question, the tale is not yet understood']],
    james: [[`${subject} matters through what acting on the story does for us`, 'a reading earns its place when it helps the households live and cooperate'],
      [`what counts in ${subject} is whether it helps us get on`, 'a belief is good for what it does at the table and in the field'],
      [`${subject} is worth keeping exactly as long as it keeps us working together`, 'I judge a story by the harvest it brings, not by its pedigree']],
    leibniz: [[`${subject} belongs to an order no household sees in full`, 'we should compare accounts and retain the one that explains more without cancelling the rest'],
      [`${subject} fits a larger pattern, even where it looks like misfortune`, 'every account sees one side; set them together and the whole shows through'],
      [`there is a reason in ${subject} that none of us can see from where we stand`, 'the best reading is the one that reconciles the most of the others']],
  };
  const choices = views[school];
  const [claim, ground] = choices[(hash(`${c.id}:${e.id}:${school}`) >>> 0) % choices.length]!;
  return { episodeId: e.id, school, claim, reason: `${ground}; ${[`I test that against the ${trade.toLowerCase()}'s obligations`, `that is how it looks from the ${trade.toLowerCase()}'s bench`, `my work as a ${trade.toLowerCase()} bears it out`][(hash(`${c.id}:${e.id}:trade`) >>> 0) % 3]}`, confidence: 0.55 };
}
export function freshCivicProfile(c: CharacterCard, myth: MasterMyth): CivicProfile {
  const school = thinkerOf(c);
  return { exchanges: 0, heard: 0, wins: 0, reward: 0, lies: 0, exposed: 0, forms: { ask: 2, evidence: 2, repair: 2, analogy: 1, deceive: 1, force: 1 }, schools: Object.fromEntries(THINKERS.map(t => [t, t === school ? 4 : 1])) as Record<Thinker, number>, readings: myth.episodes.map(e => interpretEpisode(e, school, c)), minds: [], links: {}, learning: freshLearning() };
}
export function chooseReasonForm(p: CivicProfile, seed: number): ReasonForm {
  if (seed % 7 === 0) return FORMS[(seed >>> 8) % FORMS.length] ?? 'ask';
  let n = ((seed >>> 0) / 4294967296) * FORMS.reduce((sum, f) => sum + p.forms[f], 0);
  for (const f of FORMS) { n -= p.forms[f]; if (n <= 0) return f; }
  return 'evidence';
}
export function reasoningReward(success: boolean, aptitude: number, exposed = false) {
  return exposed ? -12 : success ? 4 * (1 + Math.max(0, aptitude) * 3) : -2;
}
/** Every attempt includes an assertion, a request for grounds, a defence and an appraisal. */
export function reasonExchange(a: CharacterCard, b: CharacterCard, p: CivicProfile, q: CivicProfile, episode: MythEpisode, seed: number, forced?: ReasonForm, arbiter?: CharacterCard): CivicExchange {
  const form = forced ?? chooseReasonForm(p, seed), ka = capacitiesOf(a), kb = capacitiesOf(b);
  const own = p.readings.find(r => r.episodeId === episode.id) ?? interpretEpisode(episode, schoolFor(p), a);
  const other = q.readings.find(r => r.episodeId === episode.id) ?? interpretEpisode(episode, schoolFor(q), b);
  const lie = form === 'deceive' && ka.scruple <= 0;
  const judge = arbiter ? capacitiesOf(arbiter) : kb;
  const checking = Math.max(0.12, Math.min(0.9, 0.4 + judge.cunning * 0.12 + judge.scruple * 0.08 + q.exposed / Math.max(1, q.heard) * 0.2));
  const exposed = lie && ((seed >>> 9) % 100) / 100 < checking;
  const rich = ['ask', 'evidence', 'repair'].includes(form);
  const compatible = own.school === other.school;
  const success = exposed ? false : form === 'force' ? ka.brawn > kb.brawn && judge.scruple <= 0 : lie ? true : rich ? ((seed >>> 16) % 100) < 70 + judge.scruple * 5 + kb.plasticity * 5 : compatible || (seed >>> 16) % 100 < 35;
  const defence = lie ? `I saw the first households prove this myself.` : form === 'force' ? 'My household can enforce it. That is my reason.' : form === 'repair' ? [`We may mean different things. My reason is ${own.reason}. What would count against your reading?`, `Perhaps we use the same words for different things. I say so because ${own.reason}. Where do you think I go wrong?`][(seed >>> 3) % 2]! : form === 'analogy' ? `Think of it as a ${(a.entries.find(x => x.field === 'Occupation')?.value ?? 'household').toLowerCase()} would: ${own.reason}.` : [`Because ${own.reason}. The tale is an interpretation, not an eyewitness account.`, `My grounds are these: ${own.reason}. None of us saw the founding, so I hold it as a reading.`, `Consider: ${own.reason}. That is why I read it so.`][(seed >>> 3) % 3]!;
  const reply = exposed ? 'You could not have witnessed the founding. Your claimed evidence is false; I will remember that.' : success ? `That gives me a reason to reconsider ${episode.title.toLowerCase()}. I can use your account without pretending it is certain.` : `I still hold that ${other.claim}, because ${other.reason}. Your answer does not settle my objection.`;
  const reward = reasoningReward(success, ka.cunning + ka.plasticity + 1, exposed);
  p.exchanges++; q.heard++; p.reward += reward; if (success) p.wins++; if (lie) p.lies++; if (exposed) p.exposed++;
  p.forms[form] = Math.max(0.2, Math.min(100, p.forms[form] + reward * 0.04));
  const cf: ConversationForm = form === 'ask' ? 'inquire' : form === 'repair' ? 'repair' : form === 'force' ? 'boundary' : 'explain';
  const outcome = { turns: 4, grounded: lie || form === 'force' ? 0 : 2, reciprocal: rich ? 2 : 0, repairs: form === 'repair' ? 1 : 0, repetition: 0, hostile: exposed || !success };
  p.learning = learnConversation(p.learning, cf, outcome, Math.max(0, ka.cunning + ka.plasticity + 1)).learning;
  // Observed usefulness encourages imitation, not omniscient access to private beliefs.
  if (success && kb.plasticity >= -1 && (form !== 'deceive' || kb.scruple <= 0) && (seed >>> 4) % 5 === 0) {
    q.forms[form] = Math.min(100, q.forms[form] + 0.8 + Math.max(0, kb.plasticity)); q.teacherId = a.id;
    q.schools[own.school] = Math.min(12, q.schools[own.school] + 0.03);
    const before = q.readings.find(r => r.episodeId === episode.id);
    q.readings = q.readings.map(r => r.episodeId === episode.id ? { ...interpretEpisode(episode, own.school, b), confidence: clamp(r.confidence + 0.01), fromId: a.id } : r);
    const after = q.readings.find(r => r.episodeId === episode.id);
    if (before && after && before.school !== after.school) q.shifts = [...(q.shifts ?? []), { episodeId: episode.id, from: before.claim, to: after.claim, byId: a.id, at: q.heard }].slice(-6);
  }
  const memory: OtherMind = { id: a.id, belief: own.claim, aboutMe: success ? 'expects me to consider their reasons' : 'expects resistance from me', confidence: clamp(0.35 + (q.minds.find(m => m.id === a.id)?.observed ?? 0) * 0.015), trust: exposed ? -1 : success ? 1 : 0, observed: (q.minds.find(m => m.id === a.id)?.observed ?? 0) + 1 };
  q.minds = [...q.minds.filter(m => m.id !== a.id), memory].slice(-12);
  const terms = `${episode.title} ${own.reason}`.toLowerCase().match(/[a-z]{5,}/g) ?? [];
  for (let i = 0; i < Math.min(3, terms.length - 1); i++) { const edge = `${terms[i]}|${terms[i + 1]}`; p.links[edge] = Math.max(-3, Math.min(8, (p.links[edge] ?? 0) + (success ? 0.02 : -0.01))); }
  if (Object.keys(p.links).length > LINK_CAP * 1.5) p.links = pruneLinks(p.links);
  return { speakerId: a.id, listenerId: b.id, form, success, lie, exposed, lines: [{ by: a.id, text: `I hold that ${own.claim}.` }, { by: b.id, text: compatible ? `We share that reading, but why should it guide a ruling? What grounds do you have?` : `Why? I read it differently: ${other.claim}. What grounds do you have?` }, { by: a.id, text: defence }, { by: b.id, text: reply }] };
}
/** Each resident keeps only their strongest word links, so saves stay small and fast. */
export const LINK_CAP = 64;
export function pruneLinks(links: Record<string, number>, cap = LINK_CAP): Record<string, number> {
  return Object.fromEntries(Object.entries(links).filter(([, w]) => Math.abs(w) >= 0.005).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]) || (x[0] < y[0] ? -1 : 1)).slice(0, cap));
}
export type LegalStage = 'custom' | 'precedent' | 'hearings' | 'court';
export function legalStage(count: number, years: number): LegalStage {
  return count >= LEGAL_THRESHOLDS.court && years >= 20 ? 'court' : count >= LEGAL_THRESHOLDS.hearing && years >= 8 ? 'hearings' : count >= LEGAL_THRESHOLDS.precedent && years >= 2 ? 'precedent' : 'custom';
}
export function legalSystem(s: AmnesiacState, communityId: string) {
  const rulings = (s.world?.events ?? []).filter(e => e.settlementId === communityId && e.kind === 'ruling' && e.arbitration && e.arbitration.outcome !== 'appointment');
  const years = rulings.length ? Math.max(...rulings.map(e => e.year)) - Math.min(...rulings.map(e => e.year)) : 0;
  const stage = legalStage(rulings.length, years);
  return { stage, count: rulings.length, years, rules: stage === 'court' ? ['Both parties must be heard', 'Grounds must be stated and preserved', 'Witness claims may be challenged', 'Earlier rulings may be distinguished on appeal'] : stage === 'hearings' ? ['Both parties must be heard', 'Witness claims may be challenged'] : stage === 'precedent' ? ['Earlier rulings must be considered'] : [] };
}
function rulingEvent(s: AmnesiacState, a: CharacterCard, b: CharacterCard, arbiter: CharacterCard, x: CivicExchange, episode: MythEpisode, round: number, p: CivicProfile): WorldEvent {
  const domain: ConcernDomain = (['authority', 'land', 'water', 'inheritance', 'records'] as const)[Math.floor(p.exchanges / DISPUTE_INTERVAL) % 5] ?? 'authority';
  const year = Math.max(1, Math.floor((s.world?.ticks ?? 0) / 12) + 1 - 40 + Math.floor(round / EXCHANGES_PER_CHARACTER * 40));
  const winnerId = x.success ? a.id : b.id, evidence = x.exposed ? 'the claimed eyewitness ground was exposed as false' : x.lie ? 'an unverified witness claim persuaded the arbiter' : x.success ? 'the answer supplied responsive grounds' : 'the defence failed to answer the objection';
  const text = `${name(arbiter)} heard ${name(a)} and ${name(b)} on ${episode.title.toLowerCase()} and ${domain}; found for ${name(x.success ? a : b)} because ${evidence}`;
  const citation = episode.passes[0]?.lens ?? a.entries[0]?.citation ?? { text: episode.text, cite: 'Derived founding myth', note: '' };
  return { id: `civic-ruling:${a.id}:${p.exchanges}`, kind: 'ruling', year, tick: s.world?.ticks ?? 0, text, motifs: motifs(text), citation: { ...citation, note: 'Source of interpretation; verdict records a simulated proceeding' }, settlementId: a.communityId, witnesses: [a.id, b.id, arbiter.id], arbitration: { domain, pair: [a.id, b.id].sort(), outcome: 'formal', arbiterId: arbiter.id, winnerId, questionId: `civic:${a.id}:${p.exchanges}`, reasons: [evidence], proceedings: x.lines, deceptive: x.lie, exposed: x.exposed } };
}
/** Batched full exchanges; each resident initiates the target count (listening never inflates it). */
export function* trainCivic(s: AmnesiacState, target = EXCHANGES_PER_CHARACTER, live = false): Generator<{ completed: number; total: number }, AmnesiacState> {
  if (!s.world) return s;
  const myth = s.world.masterMyth ?? buildMasterMyth(s);
  const people = s.characters.filter(c => c.communityId && c.diedAt === undefined);
  const profiles: Record<string, CivicProfile> = JSON.parse(JSON.stringify(s.world.civic?.profiles ?? {}));
  for (const c of people) profiles[c.id] ??= freshCivicProfile(c, myth);
  const targets = new Map(people.map(c => [c.id, live ? (profiles[c.id]?.exchanges ?? 0) + 1 : target]));
  const events = [...(s.world.events ?? [])], samples = [...(s.world.civic?.samples ?? [])];
  const total = people.reduce((n, c) => n + Math.max(0, (targets.get(c.id) ?? 0) - (profiles[c.id]?.exchanges ?? 0)), 0);
  let completed = 0;
  for (let round = 0; round < (live ? 1 : target); round++) {
    for (const a of people) {
      const p = profiles[a.id]; if (!p || p.exchanges >= (targets.get(a.id) ?? 0)) continue;
      const neighbours = people.filter(c => c.id !== a.id && c.communityId === a.communityId);
      const pool = neighbours.length ? neighbours : people.filter(c => c.id !== a.id);
      const seed = hash(`${s.worldSeed ?? 0}:reason:${a.id}:${p.exchanges}`), b = pool[seed % pool.length];
      const episode = myth.episodes[(p.exchanges + Math.floor(p.exchanges / DISPUTE_INTERVAL)) % myth.episodes.length];
      if (!b || !episode) continue;
      const q = profiles[b.id]; if (!q) continue;
      const isDispute = (p.exchanges + 1) % DISPUTE_INTERVAL === 0 || live;
      const judge = isDispute ? neighbours.filter(c => c.id !== b.id).sort((c, d) => (profiles[d.id]?.reward ?? 0) - (profiles[c.id]?.reward ?? 0))[0] : undefined;
      const x = reasonExchange(a, b, p, q, episode, seed, undefined, judge); completed++;
      if (p.exchanges % DISPUTE_INTERVAL === 0 || live) {
        if (judge) {
          const event = rulingEvent(s, a, b, judge, x, episode, round, p);
          if (live) event.year = Math.floor(s.world.ticks / 12) + 1;
          const previous = events.filter(e => e.settlementId === a.communityId && e.arbitration?.domain === event.arbitration?.domain && e.kind === 'ruling').slice(-3);
          if (event.arbitration) event.arbitration.precedentIds = previous.map(e => e.id);
          events.push(event);
          const local = events.filter(e => e.settlementId === a.communityId && e.kind === 'ruling' && e.arbitration);
          const age = Math.max(...local.map(e => e.year)) - Math.min(...local.map(e => e.year));
          const stage = legalStage(local.length, age);
          const id = `legal:${a.communityId}:${stage}`;
          if (stage !== 'custom' && !events.some(e => e.id === id)) events.push({ ...event, id, kind: 'custom', text: `${name(judge)} and the households establish ${stage === 'court' ? 'a standing court with preserved grounds and a right to challenge earlier rulings' : stage === 'hearings' ? 'formal hearings in which both parties speak and witness claims may be challenged' : 'a practice of comparing earlier verdicts before deciding new disputes'}` });
        }
      }
      if (p.exchanges % 1000 === 0) { samples.push(x); if (samples.length > 36) samples.shift(); }
      if (completed % 256 === 0) yield { completed, total };
    }
  }
  const civic: CivicState = { version: 1, lastTick: s.world.ticks, profiles, samples };
  return { ...s, world: { ...s.world, masterMyth: myth, civic, events } };
}
export function growCivic(s: AmnesiacState): AmnesiacState {
  if (!s.world?.civic || s.world.ticks % CIVIC_INTERVAL || s.world.civic.lastTick === s.world.ticks) return s;
  // Increment, never replay prehistory or overwrite the reader's pending passage.
  const steps = trainCivic(s, 1, true); for (;;) { const n = steps.next(); if (n.done) return n.value; }
}