// Socratic instruction: the player teaches a resident by typed questioning for as many turns as the
// student will tolerate. Pure and deterministic; lesson state lives with the visit, learned skills on the card.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { capacitiesOf } from './niche';
import { hash } from './library';
import { nicheOf } from './niche';
import { tradeKit } from './resident-items';
import { workMethod } from './work-method';
import { bodilyReply } from './bodily-beliefs';
import { contextualAnswer, type ConversationContext } from './conversation-context';

export interface TaughtSkill { name: string; domain: string; depth: number; fromId: string; tick: number; socratic: boolean }
export interface Lesson { active: boolean; domain?: string; turns: number; insight: number; patience: number; studentWords: string[]; depth: number; asked?: string[]; said?: string[]; demonstrations?: number; incidentId?: string | undefined; attention?: ConversationContext | undefined }
export const freshLesson = (): Lesson => ({ active: false, turns: 0, insight: 0, patience: 0, studentWords: [], depth: 0 });

interface Domain { id: string; words: RegExp; skill: [string, string, string]; naive: string[]; doubt: string[]; practice: string; theory: string }
export const DOMAINS: Domain[] = [
  { id: 'building', words: /\b(arch|stone|wall|beam|timber|roof|wedge|keystone|foundation|weight|load|build|bridge)\w*/i, skill: ['Rough Building', 'Load and Thrust', 'Keystone Geometry'],
    naive: ['Weight holds a thing up. Heavy enough, and it stays.', 'You pile it straight and hope. That is building.'], doubt: ['If weight held it up, a heavy wall would never fall… yet they do.', 'Then it is the leaning, not the heaping, that matters?'], practice: 'sets beams so they bear each other', theory: 'asks what each part pushes against' },
  { id: 'water', words: /\b(water|river|fish|weir|drain|flood|silt|well|pond|stream|rain)\w*/i, skill: ['Water Sense', 'Drainage and Flow', 'Watershed Reckoning'],
    naive: ['Fish come and go as they please. Nothing to be done.', 'Water finds its way. A body only gets wet.'], doubt: ['If the weir stops the silt, then upstream choices starve us downstream…', 'So the flow answers to what is done above it?'], practice: 'cuts ditches where water wants to run', theory: 'traces every shortage back upstream' },
  { id: 'soil', words: /\b(soil|seed|crop|plant|grow|field|harvest|blight|manure|root|grain|flower)\w*/i, skill: ['Field Lore', 'Rotation and Rest', 'Husbandry of Ground'],
    naive: ['Good seed makes good crops. The rest is luck.', 'The ground gives what it gives.'], doubt: ['But the same seed fails in the tired field… so the ground keeps a memory?', 'Then resting a field is a kind of sowing.'], practice: 'rests and rotates the tired ground', theory: 'reads a harvest as a record of past seasons' },
  { id: 'justice', words: /\b(law|fair|just|judge|arbiter|crime|thief|punish|rule|right|wrong|precedent|dispute)\w*/i, skill: ['Rough Fairness', 'Reasons Before Rulings', 'Consensual Jurisprudence'],
    naive: ['The strong decide and the rest obey.', 'A thief should lose a hand. That is fair.'], doubt: ['If the strong decide, then right changes whenever strength does…', 'So a rule must hold even when it costs the one who made it?'], practice: 'asks both sides for reasons before judging', theory: 'tests a ruling against the next like case' },
  { id: 'trade', words: /\b(coin|price|trade|barter|market|profit|debt|rich|silver|worth|value|buy|sell)\w*/i, skill: ['Haggling', 'Worth and Want', 'Merchant Reckoning'],
    naive: ['A thing is worth what it cost me.', 'Get rich by keeping more than you give.'], doubt: ['But my mantle is worth more in winter than in summer… so worth is in the wanting?', 'Then giving well can make a better bargain later.'], practice: 'prices by season and need', theory: 'sees worth as what others will want' },
  { id: 'body', words: /\b(heal|wound|sick|herb|fever|blood|bone|body|medicine|pain|health)\w*/i, skill: ['Folk Remedy', 'Signs and Causes', 'Physick'],
    naive: ['Sickness is bad luck, or a curse.', 'Bleed it and pray.'], doubt: ['If it were luck, why does the whole street sicken after the flood?', 'So there are causes we can follow, like tracks?'], practice: 'boils water and cleans wounds', theory: 'looks for the cause behind a sickness' },
  { id: 'craft', words: /\b(work|craft|tool|skill|vital|important|matter|needed|useful|salt|boil|fire|forge|kiln|loom|net|hammer|labou?r|trade'?s?)\w*/i, skill: ['Knowing the Work', 'Why the Steps Matter', 'Mastery of Craft'],
    naive: ['You do it the way it was shown you. The hands remember.', 'I am needed because the work gets done. That is all there is to it.'], doubt: ['But if I only copy the steps, I could never mend a batch that goes wrong…', 'So each step is there for a reason, and I could find it?'], practice: 'knows why each step of the work is done', theory: 'can change a method when the conditions change' },
  { id: 'reason', words: /\b(why|reason|true|truth|believe|know|contradict|prove|argument|think|mean|logic|cause)\w*/i, skill: ['Asking Why', 'Testing Claims', 'The Socratic Art'],
    naive: ['What my mother told me is true. That is enough.', 'I know what I know.'], doubt: ['But my mother and my uncle told me opposite things… both cannot be so.', 'Then I should ask for the reason before I believe it.'], practice: 'asks for reasons before agreeing', theory: 'refuses to hold a thing and its opposite' },
];

/** Concrete facts about a trade, from its niche: what ground, what tools, what comes of it. */
export function craftFacts(trade: string) {
  const t = trade.replace(/^(a|an|the) /, '').trim() || 'neighbour', n = nicheOf(t);
  const method = workMethod(t), ground = method.ground;
  const kit = n?.kit ?? tradeKit(t), gathers = method.product ?? (n?.gathers.length ? n.gathers.join(' and ') : 'finished work');
  return { trade: t, ground, kit, tool: kit.split(' and ')[0] ?? kit, gathers, building: n?.building ?? 'yard', method };
}
export function craftAnswer(trade: string, q: string): string {
  const f = craftFacts(trade), t = q.toLowerCase();
  if (/\b(best|good at|proud)\b/.test(t)) return `I know how to ${f.method.action}. The part that takes judgement is ${f.method.condition}.`;
  if (/\b(vital|important|matter|need|essential)\w*/.test(t)) return `I depend on ${f.method.condition}. Without it, ${f.method.failure}. My tools are ${f.kit}, but tools alone do not make the work good.`;
  if (/\b(why|fail|wrong|change|reason)\w*/.test(t)) return `Because ${f.method.failure}. I would ${f.method.test} before deciding what to change.`;
  if (/\b(tool|use|kit|carry)\w*/.test(t)) return `My ${f.kit}. Everything else is patience.`;
  if (/\b(learn|taught|teach)\w*/.test(t)) return `Watching, mostly. You copy the hands until your own hands know it.`;
  return `I ${f.method.action}. I use ${f.kit} at the ${f.building}; the work yields ${f.gathers}.`;
}
const craftDoubts = (trade: string) => { const f = craftFacts(trade); return [
  `That would matter in my work: ${f.method.failure}. How would you tell that cause from a fault in the tools?`,
  `I could ${f.method.test}. What result would show that your explanation was wrong?`]; };

const nameOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'The resident';
const pick = <T,>(xs: readonly T[], seed: string) => xs[(hash(seed) >>> 0) % xs.length];
const words = (t: string) => (t.toLowerCase().match(/[a-z]{4,}/g) ?? []);
export const taughtOf = (c: CharacterCard) => c.taught ?? [];
export const DEPTH_AT = [4, 9, 15];

export function domainOf(text: string): Domain | undefined { return DOMAINS.find(d => d.words.test(text)); }

/** How much a student will bear: open, careful minds and trust in you last longer. */
export function patienceOf(c: CharacterCard): number {
  const cap = capacitiesOf(c), trust = c.bonds?.['player'] ?? 0;
  return Math.max(2, Math.round(4 + cap.plasticity + cap.scruple / 2 + cap.cunning / 2 + trust / 2));
}

export function startLesson(c: CharacterCard): { lesson: Lesson; reply: string } {
  const p = patienceOf(c), n = nameOf(c);
  const reply = p >= 6 ? `${n} sets aside what they were doing. "Teach me, then. Ask your questions — I will answer honestly."`
    : p >= 4 ? `${n} folds their arms. "Go on. I'll listen while it is worth listening."` : `${n} squints. "Teach me? Be quick about it, and don't twist my words."`;
  return { lesson: { ...freshLesson(), active: true, patience: p }, reply };
}

/** Score a single teaching move: questions, counter-examples and building on the student's own words count most. */
export function socraticScore(input: string, lesson: Lesson): { score: number; kinds: string[] } {
  const t = input.toLowerCase(), kinds: string[] = []; let score = 0;
  if (/\?\s*$|^(why|how|what|does|do|is|are|can|could|would|should|if)\b/.test(t)) { score += 2; kinds.push('question'); }
  if (/\b(what if|suppose|but|yet|then why|and if|imagine)\b/.test(t)) { score += 2; kinds.push('counter-example'); }
  if (/\b(what do you mean|define|what is a|what makes)\b/.test(t)) { score += 1; kinds.push('definition'); }
  if (/\b(earlier|you said|before you)\b/.test(t)) { score += 1; kinds.push('recall'); }
  if (words(t).some(w => lesson.studentWords.includes(w))) { score += 2; kinds.push('builds on their words'); }
  if (/\b(you must|just do|obey|stupid|idiot|fool|shut up)\b/.test(t)) { score -= 3; kinds.push('badgering'); }
  if (!kinds.length) score += 1;
  return { score, kinds };
}

export interface LessonResult { state: AmnesiacState; lesson: Lesson; reply: string; learned?: TaughtSkill | undefined }

export function lessonTurn(s: AmnesiacState, residentId: string, input: string, lesson: Lesson): LessonResult {
  const c = s.characters.find(x => x.id === residentId);
  if (!c || !lesson.active) return { state: s, lesson, reply: '' };
  const n = nameOf(c), seed = `${c.id}:${lesson.turns}:${input}`;
  const raw = input.trim();
  if (/^(that is all|enough|we are done|lesson over|stop|end lesson|never ?mind|forget it|let'?s talk about something else)\b/i.test(raw)) return endLesson(s, c, lesson, `"Then I'll chew on it," ${n} says.`);
  // Filler ("hmm", "ok") teaches nothing: the student prompts you instead of reciting.
  if (/^(h+m+|um+|uh+|ok(ay)?|yes|no|right|i see|go on|\.+)[.!?]*$/i.test(raw)) {
    const next = { ...lesson, turns: lesson.turns + 1, patience: lesson.patience - 0.5 };
    const line = lesson.domain ? `${n} waits. "Well? You were asking me about ${lesson.domain}. Ask the next thing."` : `${n} waits. "You said you'd teach me. Teach me what?"`;
    return next.patience <= 0 ? endLesson(s, c, next, `${line}\n${n} shrugs. "Another day, then."`) : { state: s, lesson: next, reply: line };
  }
  // The student asks what you mean to teach — answer with what they could use.
  const trade = ([...c.entries].reverse().find(e => /occupation|trade|livelihood/i.test(e.field))?.value ?? '').toLowerCase();
  const offered = domainOf(input), switched = !!(offered && lesson.domain && offered.id !== lesson.domain);
  if (/\b(learn a (trade|skill|craft)|teach you (something|a skill)|what (do you|would you) want to (know|learn))\b/i.test(raw) && !offered) {
    const fit = domainOf(trade) ?? DOMAINS.find(x => x.id === 'craft');
    if (!fit) return { state: s, lesson, reply: `${n}: "What would you teach me?"` };
    return { state: s, lesson: { ...lesson, turns: lesson.turns + 1, patience: lesson.patience - 0.5 }, reply: `${n} considers. "${trade ? `I'm a ${trade}. ` : ''}Something I could use — one who ${fit.practice}, say. Ask me about ${fit.id === 'building' ? 'walls and arches' : fit.id === 'water' ? 'water and fish' : fit.id === 'soil' ? 'fields and seed' : fit.id === 'justice' ? 'fairness and rules' : fit.id === 'body' ? 'sickness and healing' : fit.id === 'trade' ? 'prices and worth' : 'why things are true'}."` };
  }
  const asked = lesson.asked ?? [], said = lesson.said ?? [];
  const tick = (reply: string, extra: Partial<Lesson> = {}): LessonResult => {
    const next = { ...lesson, incidentId: undefined, turns: lesson.turns + 1, patience: lesson.patience - 0.5, asked: [...asked, raw].slice(-8), said: [...said, reply].slice(-8), ...extra };
    return next.patience <= 0 ? endLesson(s, c, next, `${reply}\n${n} rubs their eyes. "Enough for today."`) : { state: s, lesson: next, reply };
  };
  const bodily = bodilyReply(s, c, raw, { id: lesson.incidentId, reply: said.at(-1) });
  if (bodily) return tick(`${n}: "${bodily.body}"`, { incidentId: bodily.node.id });
  const attended = contextualAnswer(s, c, raw, { asked: asked.at(-1) ?? '', reply: said.at(-1) ?? '', turns: lesson.turns, recent: said, attention: lesson.attention });
  if (attended) return tick(`${n}: "${attended.body}"`, { attention: attended.context, domain: attended.context.domain === 'work' ? 'craft' : lesson.domain });
  if (/^(no[,.]? )?(that'?s )?not what i (asked|meant)|^you (didn'?t|did not|haven'?t) answer|^answer (the|my) question|^that'?s not (it|an answer)|^i asked\b/i.test(raw)) {
    const last = [...asked].reverse().find(q => /\?|^(what|how|why|where|who|which|do|does|is|are|can)\b/i.test(q));
    return tick(last ? `${n} reddens. "Sorry — you asked ${last.replace(/[?.!]+$/, '').toLowerCase()}. Plainly: ${craftAnswer(trade, last)}"` : `${n} frowns. "Then ask it again, plainer, and I'll answer it straight."`);
  }
  if (/\b(read back|make[s]? sense|sum (it )?up|recap|what have we (said|covered)|so far)\b/i.test(raw)) {
    const qs = asked.filter(q => /\?|^(what|how|why|where|who|do|does|is|are)\b/i.test(q)).slice(-3);
    const lastAnswer = said.at(-1);
    return tick(qs.length ? `${n} thinks back. "You asked ${qs.map(q => `\u201c${q.replace(/[?.!]+$/, '')}\u201d`).join(', then ')}." ${lastAnswer ? `My last answer was: ${lastAnswer}` : ''} ${lesson.depth ? 'We have a method to test, not proof that it always works.' : 'We have not tested an explanation yet.'}` : `${n}: "We've hardly begun. Ask me something first."`);
  }
  const factual = /^(what|how|where|which|who|tell me)\b/i.test(raw) && !/\b(why|what if|suppose|but|imagine|what makes)\b/i.test(raw) && (!offered || offered.id === 'craft' || (domainOf(trade)?.id === offered.id)) && (/\b(you|your|do|does|work)\b/i.test(raw) || (!!trade && raw.toLowerCase().includes((trade.split(' ').pop() ?? trade).slice(0, 6))));
  if (factual && trade) return tick(`${n}: "${craftAnswer(trade, raw)}"`, { domain: lesson.domain ?? 'craft', studentWords: [...new Set([...lesson.studentWords, ...words(raw)])].slice(-40) });
  // A bare request for a reason continues the current subject; it does not start a logic lesson.
  const followReason = /^(why|why is that|why do you say that|how so|what do you mean)[?.!]*$/i.test(raw);
  if (followReason && lesson.domain === 'craft' && trade) return tick(`${n}: "${craftAnswer(trade, 'why does the work fail?')}"`);
  const d = (!followReason && switched ? offered : undefined) || (lesson.domain && DOMAINS.find(x => x.id === lesson.domain)) || offered || domainOf(trade) || DOMAINS.find(x => x.id === 'craft');
  if (!d) return tick(`${n}: "What would you like us to examine?"`);
  const changed = !followReason && switched;
  const carry = changed ? 0 : lesson.insight;
  const { score, kinds } = socraticScore(input, lesson);
  const brawny = capacitiesOf(c).brawn > capacitiesOf(c).cunning + 1;
  const f = craftFacts(trade), concrete = new RegExp(`\\b(${[f.ground, ...f.gathers.split(' and '), f.tool.split(' ').pop(), 'tide|shore|weather|season|rain|wind'].filter(Boolean).join('|')})`, 'i').test(input);
  const abstract = !d.words.test(input) && !concrete && kinds.includes('question');
  const repeated = asked.some(q => q.toLowerCase().replace(/[^a-z0-9 ]/g, '') === raw.toLowerCase().replace(/[^a-z0-9 ]/g, ''));
  const connected = d.words.test(input) && !followReason || concrete || kinds.includes('recall');
  const substantive = !repeated && connected && (kinds.includes('counter-example') || /\b(because|therefore|so that|depends on|caused by)\b/i.test(raw));
  const demonstrations = (changed ? 0 : lesson.demonstrations ?? 0) + (substantive ? 1 : 0);
  const gain = substantive ? Math.min(3.5, Math.max(-2, score - (brawny && abstract ? 1 : 0)) * (1 + Math.max(0, capacitiesOf(c).plasticity) * 0.25)) : score < 0 ? -2 : 0;
  const insight = Math.max(0, carry + gain), patience = lesson.patience - 1 + (score >= 4 ? 0.5 : 0) - (score < 0 ? 1 : 0);
  const priorDepth = changed ? 0 : lesson.depth, reached = Math.max(priorDepth, Math.min(priorDepth + 1, DEPTH_AT.filter(x => insight >= x).length, Math.max(0, demonstrations - 1)));
  const lead = changed ? `${n} turns to the new subject. ` : '';
  const fresh = (xs: string[]) => xs.find(x => !said.some(line => line.includes(x))) ?? pick(xs, seed) ?? '';
  let reply: string;
  if (score < 0) reply = `${n} bristles. "Stop barking at me. Ask, if you'd have me learn."`;
  else if (brawny && abstract) reply = `${lead}${n} frowns. "Riddles. Give me something I can hold in my hands."`;
  else if (repeated) reply = `${n}: "We have already put that question. Give me a different case, or explain what you think causes it."`;
  else if (insight < (DEPTH_AT[0] ?? 4)) reply = `${lead}${n}: "${d.id === 'craft' && trade ? craftAnswer(trade, input) : fresh(d.naive)}"`;
  else reply = `${lead}${n} pauses. "${fresh(d.id === 'craft' && trade ? craftDoubts(trade) : d.doubt)}"`;
  let state = s, learned: TaughtSkill | undefined;
  if (reached > priorDepth) {
    learned = { name: d.skill[reached - 1] ?? d.skill[0], domain: d.id, depth: reached, fromId: 'player', tick: s.world?.ticks ?? 0, socratic: reached >= 2 || d.id === 'reason' };
    state = inscribe(s, c.id, learned, 2);
    reply += ` "I can try that next time; I won't call it settled until I have."`;
  }
  const words2 = [...new Set([...lesson.studentWords, ...words(reply), ...words(input)])].slice(-40);
  const next: Lesson = { ...lesson, incidentId: undefined, asked: [...asked, raw].slice(-8), said: [...said, reply].slice(-8), domain: d.id, turns: lesson.turns + 1, insight, patience, studentWords: words2, demonstrations, depth: changed ? reached : Math.max(lesson.depth, reached) };
  if (patience <= 0) return endLesson(state, c, next, `${reply}\n${n} rubs their eyes. "Enough for today. My head is full."`, learned);
  return { state, lesson: next, reply, learned };
}

function endLesson(s: AmnesiacState, c: CharacterCard, lesson: Lesson, reply: string, learned?: TaughtSkill): LessonResult {
  return { state: s, lesson: { ...lesson, active: false }, reply, learned };
}

/** Keep the deepest version of each domain; bond the student to the teacher. */
export function inscribe(s: AmnesiacState, studentId: string, skill: TaughtSkill, bond: number): AmnesiacState {
  return { ...s, characters: s.characters.map(x => {
    if (x.id !== studentId) return x;
    const prior = taughtOf(x).find(t => t.domain === skill.domain);
    if (prior && prior.depth >= skill.depth) return x;
    const taught = [...taughtOf(x).filter(t => t.domain !== skill.domain), skill];
    return { ...x, taught, bonds: { ...(x.bonds ?? {}), [skill.fromId]: (x.bonds?.[skill.fromId] ?? 0) + bond * skill.depth } };
  }) };
}

/** How a learned skill shows in a person's life, practically and in argument. */
export function applicationOf(t: TaughtSkill): string {
  const d = DOMAINS.find(x => x.id === t.domain);
  return d ? `${d.practice}; ${d.theory}` : '';
}

export const SOCRATIC_EVERY = 40;
/** Background diffusion: socratic students question one neighbour each cadence, passing a shallower version on. */
export function growSocratic(s: AmnesiacState): AmnesiacState {
  const tick = s.world?.ticks ?? 0;
  if (tick % SOCRATIC_EVERY !== 0) return s;
  let next = s;
  for (const t of s.characters.filter(c => c.communityId && !c.diedAt && taughtOf(c).some(k => k.socratic))) {
    const peers = next.characters.filter(p => p.communityId === t.communityId && p.id !== t.id && !p.diedAt);
    if (!peers.length) continue;
    const peer = pick(peers, `${t.id}:${tick}`);
    if (!peer) continue;
    const skill = pick(taughtOf(t).filter(k => k.socratic), `${peer.id}:${tick}`);
    if (!skill) continue;
    const depth = Math.max(1, skill.depth - 1), d = DOMAINS.find(x => x.id === skill.domain);
    if (!d) continue;
    if (patienceOf(peer) < 3) continue;
    next = inscribe(next, peer.id, { name: d.skill[depth - 1] ?? d.skill[0], domain: d.id, depth, fromId: t.id, tick, socratic: depth >= 2 || d.id === 'reason' }, 1);
  }
  return next;
}
