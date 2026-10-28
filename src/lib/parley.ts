// Parley: a visit's working memory. Significant player declarations (recruitment, grand ambition,
// requests for help, threats, terms) are classified before ordinary speech acts, accumulate across
// turns, and are answered from the resident's lived situation. Repeated asks are answered as
// persistence, not re-rolled. Pure and deterministic; speech never moves items — only recruit() can
// change companionship, using the same rules as the button.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { PLAYER_ID } from './dispute';
import { recruit } from './encounter';
import { hash } from './library';
import { lifeOf } from './livelihood';
import { mindOf, type Temperament } from './mind';
import { capacitiesOf } from './niche';
import { receive } from './pragmatics';
import { colloquialReception } from './colloquy';
import { completedExchangeClaim, itemFollowup, purposeQuestion } from './conversation-actions';
import { moveOf } from './discourse';
import { presenceMove } from './situated-conversation';

export type Declaration = 'recruit' | 'ambition' | 'help' | 'threat' | 'terms' | 'recognition' | 'rebuke';
export type Frame = 'idle' | 'help' | 'recruitment' | 'hostile';
export interface PlayerClaim { kind: Declaration; text: string; turn: number }
export interface ParleyState {
  frame: Frame; claims: PlayerClaim[]; asks: Partial<Record<Declaration, number>>;
  turns: number; last?: string; answered?: 'joins' | 'demands' | 'refuses' | 'mocks' | 'acts'; patience: number;
  /** Replies already given this visit, so no line is said twice. */
  said?: string[];
}
export const freshParley = (): ParleyState => ({ frame: 'idle', claims: [], asks: {}, turns: 0, patience: 3, said: [] });

const FORCE = '(army|host|militia|warband|war band|force|band|company|crew|fighters|soldiers|rebellion|uprising)';
const RULES: [Declaration, RegExp][] = [
  ['threat', /\b(you'?ll regret|or else|i('ll| will) (hurt|kill|burn|break)|do as i say|i could make (things|it) (hard|difficult))\b/],
  ['recruit', new RegExp(`\\b(recruit|join (me|my|us)|come with me|follow me|walk with me|my ${FORCE}|my (quest|cause)|fight (for|with) me|need (fighters|soldiers|men|hands)|enlist|ride with me|(form|raise|build|gather|muster|start|lead|need|want|make) (an? |the |my |some )?${FORCE})\\b`)],
  ['ambition', /\b(take over|rule (the|this)|conquer|overthrow|seize|be king|crown|the (whole )?world|empire)\b/],
  ['recognition', /\b(do you know (me|who i am)|know who i am|who am i|have you seen me|seen me before|recogni[sz]e me|remember me|heard of me|know my (name|face))\b/],
  ['rebuke', /\b(you should know|you ought to know|you must know|you don'?t know (much|anything)|you know nothing|think harder|use your head|you should (understand|see))\b/],
  ['help', /\b(lend (me )?a hand|help me|your help|need help|assist|aid me|help)\b/],
  ['terms', /\b(just your time|only your time|i('ll| will| can) pay|coin|payment|reward|share of|i('ll| will) give|food for|feed (you|your)|what do you want|your price|in return)\b/],
];
const RANK: Declaration[] = ['threat', 'recruit', 'ambition', 'recognition', 'rebuke', 'terms', 'help'];

/** Every clause is examined so "sorry. Can you lend me a hand" is heard as a request, not only an apology. */
export function classifyDeclaration(input: string): Declaration | undefined {
  const text = input.toLowerCase().replace(/[’‘]/g, "'");
  if (purposeQuestion(text) || completedExchangeClaim(text)) return undefined;
  const found = text.split(/[.!?;]+/).flatMap(clause => RULES.filter(([, re]) => re.test(clause)).map(([k]) => k));
  return RANK.find(k => found.includes(k));
}

/** How a trade's daily knowledge reaches a large or foreign undertaking; never claims expertise it lacks. */
const BRIDGES: [RegExp, string][] = [
  [/horse|groom|stable|drover|herd|shep|graz/, `Breaking a horse to the saddle is not so different from breaking a man to orders. You learn which ones will hold and which will bolt at the first noise`],
  [/lime|kiln|charcoal|burn|potter/, `A kiln teaches you that nothing changes quickly. Raw stone sits in the fire three days before it is worth anything. Men are slower`],
  [/fish|net|boat|sail/, `A boat crew pulls together or drowns together. One man rowing against the rest is worse than no man at all`],
  [/smith|forge|iron/, `I know what a blade needs and what it costs. Iron is the cheap part; the hand holding it is dear`],
  [/hunt|trap|fowl|warren/, `I know how to wait and how to come at a thing from downwind. Most fights are won before anyone sees the hunter`],
  [/farm|plough|till|reap/, `Every man you take is a field nobody reaps. Armies eat the harvest before they win anything`],
  [/mason|stone|quarr|build|carp|wood|join/, `I know walls. Whoever holds the wall can make the other side starve and wait`],
  [/scrib|copy|clerk|priest|preach|teach/, `I know words move more men than swords. Someone must write down why they fight, or they forget by winter`],
  [/bak|mill|brew|cook/, `I know what a crowd eats in a day, and it is more than you think`],
  [/gambl|thief|smuggl|fence|cutpurse/, `I know men who would fight for coin and run for more coin. That kind is easy to find and hard to keep`],
];
function bridgeOf(trade: string): string {
  return BRIDGES.find(([re]) => re.test(trade))?.[1] ?? `I'm a ${trade}; I think in the ${trade}'s work. But any work with many hands needs someone who knows who will hold`;
}

const nameOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'The neighbour';
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const WORK: [RegExp, string, string][] = [
  [/lime|kiln|burn/, 'the kilns', 'quicklime and a shovel'], [/fish|net|boat/, 'the nets', 'a gutting knife and a wet boat'],
  [/smith|forge|iron/, 'the forge', 'a hammer and a cold anvil'], [/weav|spin|loom/, 'the loom', 'a shuttle and half a bolt of cloth'],
  [/farm|plough|herd|shep|graz/, 'the fields', 'a hoe and a lame ox'], [/hunt|trap|fowl/, 'the traps', 'snares and a stringy hare'],
  [/mason|stone|quarr/, 'the quarry', 'a chisel and a cracked block'], [/wood|carp|join|cooper/, 'the bench', 'an adze and green timber'],
  [/scrib|copy|clerk/, 'the records', 'ink and a quill'], [/bak|mill|brew/, 'the ovens', 'flour and a rolling pin'],
];
function workOf(c: CharacterCard) {
  const t = tradeOf(c), w = WORK.find(([re]) => re.test(t));
  return { trade: t, place: w?.[1] ?? `the ${t}'s work`, tools: w?.[2] ?? `my ${t}'s tools` };
}
function situation(s: AmnesiacState, c: CharacterCard) {
  const kids = c.kin?.children?.length ?? 0, spouse = !!c.kin?.spouseId, life = lifeOf(c), cap = capacitiesOf(c);
  const ties = kids ? `${kids === 1 ? 'a child' : `${['', '', 'two', 'three', 'four', 'five', 'six'][kids] ?? 'many'} children`}${spouse ? ' and a spouse' : ''}` : spouse ? 'a spouse' : '';
  return { ties, hungry: life.food <= 1, cap, mind: mindOf(s, c), bond: c.bonds?.[PLAYER_ID] ?? 0 };
}
const pick = (xs: string[], seed: string) => xs[(hash(seed) >>> 0) % xs.length]!;

const PERSIST: Record<Temperament, string[]> = {
  patient: ['I heard you the first time, and my answer has not changed.', 'Asking again will not change what I said. Give me a new reason instead.'],
  irritable: ['I gave you my answer. Are you hard of hearing, or do you think asking twice makes {place} tend themselves?', 'Again? You ask like a gull begs.'],
  wary: ['Twice now. People who will not take an answer usually want something they have not said.', 'You keep asking. That makes me less willing, not more.'],
  warm: ['Friend, I said it as kindly as I could. Asking again just makes us both sad.', 'You do not give up, I will grant you that. Still no — unless something changes.'],
  curious: ['You asked that already. What did you think I would say differently?', 'Same question, same answer — unless you tell me something new.'],
  stoic: ['My answer stands.', 'Asked and answered.'],
};

export interface ParleyResult { state: AmnesiacState; reply: string; parley: ParleyState; handled: boolean; joined?: boolean }

function note(s: AmnesiacState, c: CharacterCard, heading: string, reply: string, bond: number, recollection: string): AmnesiacState {
  const tick = s.world?.ticks ?? 0, cite = c.entries[0]?.citation;
  const characters = s.characters.map(x => x.id === c.id ? { ...x, bonds: { ...(x.bonds ?? {}), [PLAYER_ID]: (x.bonds?.[PLAYER_ID] ?? 0) + bond },
    recollections: [...(x.recollections ?? []), { withId: PLAYER_ID, tick, cite: cite?.cite ?? '', stance: 'asked' as const, text: recollection }].slice(-6) } : x);
  return { ...s, characters, journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading, text: reply, citation: cite ? { ...cite, note: reply } : null, tick }] };
}

/**
 * Answer one player line inside a visit. Returns handled=false when the line carries no declaration
 * and no open frame applies, so ordinary conversation can answer it.
 */
export function parley(s: AmnesiacState, residentId: string, asked: string, prior: ParleyState = freshParley()): ParleyResult {
  const c = s.characters.find(x => x.id === residentId);
  const text = asked.trim(), low = text.toLowerCase();
  if (!c || !text) return { state: s, reply: '', parley: prior, handled: false };
  const conversation = [...(c.recollections ?? [])].reverse().find(r => r.withId === PLAYER_ID && r.conversation)?.conversation;
  if (presenceMove(text, conversation?.presence)) return { state: s, reply: '', parley: { ...prior, frame: 'idle' }, handled: false };
  // New personal topics and observed actions belong to shared dialogue, not an old price negotiation.
  if (purposeQuestion(text) || completedExchangeClaim(text) || itemFollowup(text) || moveOf(text)) {
    return { state: s, reply: '', parley: { ...prior, frame: 'idle' }, handled: false };
  }
  let kind = classifyDeclaration(text);
  // When the resident has just named their own aim, offers of help answer that aim in shared dialogue.
  const open = [...(c.recollections ?? [])].reverse().find(r => r.withId === PLAYER_ID && r.conversation)?.conversation;
  if (open?.thread?.kind === 'agenda' && (!kind || kind === 'help' || kind === 'terms')) return { state: s, reply: '', parley: { ...prior, frame: 'idle' }, handled: false };
  // Any remark inside an open frame answers what was just asked, whatever its length, unless it is a fresh question.
  const anchored = !kind && prior.frame !== 'idle' && prior.frame !== 'hostile' && /^(?:to |with |for |just |only |a |an |the |my |our )/.test(low) && !/\?$/.test(low);
  if (anchored) kind = prior.frame === 'recruitment' ? 'terms' : 'help';
  if (!kind) return { state: s, reply: '', parley: prior, handled: false };

  const who = nameOf(c), w = workOf(c), sit = situation(s, c), t = sit.mind.temperament;
  const claims = [...prior.claims, { kind, text, turn: prior.turns }];
  const has = (k: Declaration) => claims.some(x => x.kind === k);
  const armyWord = claims.map(x => x.text.toLowerCase().match(/\b(army|host|militia|warband|band|company|crew|quest|cause|rebellion|uprising|fighters|soldiers)\b/)?.[1]).find(Boolean);
  const lastBig = [...prior.claims].reverse().find(x => ['recruit', 'ambition', 'help', 'terms'].includes(x.kind));
  const repeat = (prior.asks[kind] ?? 0) + (prior.last === low ? 1 : 0);
  const asks = { ...prior.asks, [kind]: (prior.asks[kind] ?? 0) + 1 };
  const seed = `${c.id}:${kind}:${prior.turns}`;
  let next: ParleyState = { ...prior, claims: claims.slice(-12), asks, turns: prior.turns + 1, last: low };
  const say = (line: string) => `${who} “${line.replace('{place}', w.place)}”`;
  // The way it was said matters too: local speaking habits, learned in practice, colour the reception.
  let heard = receive(s, c, text);
  // What the listener has learned from real conversations with neighbours also shapes reception.
  const learned = colloquialReception(s, c, text);
  if (learned) heard = { ...heard, delta: Math.max(-1, Math.min(1, heard.delta + learned)) };
  const said = prior.said ?? [];
  const done = (state: AmnesiacState, reply: string, extra: Partial<ParleyState> = {}, joined = false): ParleyResult => {
    const p = { ...next, ...extra };
    const patience = Math.max(0, Math.min(5, (p.patience ?? prior.patience) + heard.delta));
    // Never say the same line twice in one visit: a repeated answer is acknowledged as repeated.
    const fresh = said.includes(reply) ? reply.replace(/“/, '“As I said — ') : reply;
    return { state, reply: heard.remark && p.frame !== 'hostile' ? `${fresh} ${heard.remark}` : fresh, parley: { ...p, patience, said: [...said, reply].slice(-24) }, handled: true, joined };
  };

  // Persistence: a request already answered is answered as persistence; patience runs out.
  if ((kind === 'recruit' && prior.answered && prior.answered !== 'joins' && (prior.asks.recruit ?? 0) >= 1) || (repeat >= 1 && prior.last === low)) {
    heard = { register: heard.register, delta: 0 }; // asking again is never charming
    const patience = prior.patience - 1;
    if (patience <= 0) {
      const reply = `${who} turns back to ${w.place} and does not look up again. “Go on. You've had your answers.”`;
      return done(note(s, c, `${who} is done with you`, reply, -1, 'The stranger would not stop asking the same thing.'), reply, { patience: 0, frame: 'hostile' });
    }
    return done(s, say(pick(PERSIST[t], seed)), { patience });
  }

  if (kind === 'recognition') {
    const met = (c.recollections ?? []).filter(r => r.withId === PLAYER_ID);
    const lastMet = met.at(-1)?.text;
    const line = met.length > 1 && lastMet
      ? `I know you. You're the stranger. ${/^The stranger/.test(lastMet) ? `${lastMet.replace(/^The stranger/, 'You')}` : `Last time: ${lastMet.replace(/[.]$/, '')}.`} ${sit.bond > 0 ? 'I have not forgotten it kindly.' : sit.bond < 0 ? 'I have not forgotten it, either.' : ''}`
      : sit.mind.temperament === 'wary' ? `No. I know every face that comes up this lane, and yours isn't one. Who are you, and where did you come from?`
      : sit.mind.temperament === 'warm' ? `I don't know your face, friend. You have the look of someone who woke up somewhere strange. Are you new to these parts?`
      : `I don't know your face. There's talk of a stranger who woke on the stones without a name. Is that you?`;
    return done(s, say(line.trim()), { frame: prior.frame });
  }

  if (kind === 'rebuke') {
    const topic = armyWord ? `you want ${/^(a|e|i|o|u)/.test(armyWord) ? 'an' : 'a'} ${armyWord}` : lastBig ? `you want "${lastBig.text.replace(/[.?!]+$/, '')}"` : '';
    const proud = sit.mind.temperament === 'irritable' || sit.cap.scruple < 0;
    const line = topic
      ? `I know what I know. ${topic.replace(/^./, x => x.toUpperCase())}. Tell me what you are marching toward, and I'll tell you whether a ${w.trade}'s knowledge is any use to you.`
      : proud ? `Should I? I know ${w.place} better than anyone living. What do you know, that you'd lecture me?` : `Maybe I should. Then teach me — what is it I'm missing?`;
    return done(s, say(line), { frame: prior.frame === 'idle' ? 'help' : prior.frame });
  }

  if (kind === 'threat') {
    const strong = sit.cap.brawn > 0;
    const reply = strong ? `${who} straightens up from ${w.place}, and you notice the arms first. “Say that again, slower, and see where it gets you.”`
      : `${who} goes quiet and very still. “I will remember you said that. So will the lane.”`;
    return done(note(s, c, `You threaten ${who}`, reply, -2, 'The stranger threatened me.'), reply, { frame: 'hostile', patience: prior.patience - 1 });
  }

  if (kind === 'ambition') {
    const line = sit.cap.scruple > 0 ? `Take ${/world/.test(low) ? 'the world' : 'it'}? That is how men talk before the gallows. I'll have no part in it unless you tell me who gets hurt.`
      : t === 'curious' || sit.cap.plasticity > 0 ? `The whole world? With what — ${w.tools}? You make me laugh, and I don't laugh much. Go on, then: what is the first step?`
      : `Take over the world? With ${w.tools}? Speak of things that fit in a person's hands.`;
    return done(s, say(`${line}${has('recruit') || armyWord ? ` And that is what your ${armyWord ?? 'company'} is for, is it?` : ''}`), { frame: 'recruitment' });
  }

  if (kind === 'help' && anchored) {
    // The player is answering "help with what?" — take their words as the answer, not as a new ask.
    const what = text.replace(/[.!]+$/, '');
    const line = t === 'warm' ? `"${what}" — all right, I hear you. What part of that could a ${w.trade} carry?`
      : t === 'irritable' ? `"${what}." That's still not something I can lift with ${w.tools}. What do you want my hands for?`
      : `"${what}." I can turn that over. But what would you have a ${w.trade} do about it, today?`;
    return done(s, say(line), { frame: 'help' });
  }

  if (kind === 'help') {
    const ambitious = has('ambition') || has('recruit');
    const line = ambitious ? `You keep circling it. You want help with ${armyWord ? `your ${armyWord}` : 'something big'}. Say what the help is and what it costs me.`
      : t === 'warm' ? `If I can, I will. Is it something a ${w.trade} can do, or do you need another pair of hands at ${w.place}?`
      : `Help with what? If it is ${w.place}, there's always work. If it's something else, name it plainly.`;
    return done(s, say(line), { frame: ambitious ? 'recruitment' : 'help' });
  }

  if (kind === 'terms') {
    if (/coin|pay|give|food|feed|reward|share|return/.test(low)) {
      const ask = sit.hungry ? 'food for my household' : sit.cap.brawn > 0 ? 'a weapon of my own' : 'a good tool';
      return done(s, say(`Words are cheap. Put it on the table — open the barter and show me. ${sit.hungry ? 'I would want' : 'I would start at'} ${ask}.`), { frame: 'recruitment' });
    }
    const line = /time/.test(low) ? `Just my time? Time is the one thing a ${w.trade} cannot spare. ${w.place.replace(/^./, x => x.toUpperCase())} do not wait${sit.ties ? `, and ${sit.ties} eat whether I work or not` : ''}. Time for what, and paid how?`
      : prior.frame === 'recruitment' ? `That is not an answer. Where are you going, and what are you offering?` : `Say plainly what you need from me.`;
    return done(s, say(line + (has('ambition') ? ' A small price for the whole world, you would have me believe.' : '')), { frame: prior.frame === 'idle' ? 'help' : prior.frame });
  }

  // A declared plan ("I need to form an army") is not yet an ask: engage it through the resident's own trade.
  const directAsk = /\b(recruit|join|come with|follow me|walk with|fight (for|with) me|enlist|ride with|will you|would you|can you)\b/.test(low);
  if (!directAsk && !prior.asks.recruit) {
    const force = armyWord ?? 'company';
    const open = t === 'wary' ? `${force.replace(/^./, x => x.toUpperCase())}. People don't say that word to a stranger by accident.`
      : t === 'irritable' ? `${force.replace(/^./, x => x.toUpperCase())}? Everyone wants one; nobody wants to feed one.`
      : `${/^(a|e|i|o|u)/.test(force) ? 'An' : 'A'} ${force}. I know something of that — not the fighting, but the making of it.`;
    const ask = sit.cap.cunning > 0 ? ' Who are you gathering, and do you know the difference between the ones who hold and the ones who bolt?' : ' What are you marching toward, and who goes hungry while you do?';
    return done(s, say(`${open} ${bridgeOf(w.trade)}.${ask}`), { frame: 'recruitment' });
  }
  // Already a companion: answer as a companion, never re-run the recruitment gamble.
  if (c.companion) return done(s, say(pick([`I'm already walking with you. Where to next?`, `I came, didn't I? Lead on.`, `Still here beside you. Say where we go.`], seed)), { frame: 'idle' });
  // Recruitment: the lived preface first, then the same mechanical outcome as the recruit button.
  const preface = armyWord === 'army' ? `An army. And what does your army eat?` : armyWord ? `Your ${armyWord}. Where does it go, and who feeds it?` : `Come with you?`;
  const stake = sit.ties ? ` I have ${sit.ties}, and ${w.place} that feed them.` : ` ${w.place.replace(/^./, x => x.toUpperCase())} won't tend themselves.`;
  const scale = has('ambition') ? ' And you said you mean to take the world — that is not a walk to the next village.' : '';
  const r = recruit(s, c.id);
  // A yes must not open with a refusal: hesitation only precedes a refusal or a demand.
  const reply = r.outcome === 'joins' ? `${say(`${preface} ${pick(['All right.', 'Then I will.', 'Why not, then.'], seed)}`)} ${r.reply}` : `${say(preface + stake + scale)} ${r.reply}`;
  return done(r.state, reply, { frame: r.outcome === 'joins' ? 'idle' : 'recruitment', answered: r.outcome }, r.outcome === 'joins');
}
