// Pursuit: a resident who has named what they want keeps hold of it across turns. Pure and derived
// from the persona's want plus real neighbours, feuds and stores; it never moves items or grants
// authority — it only proposes concrete next steps and remembers where the talk stands.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { feudsOf } from './colloquy';
import { hash } from './library';
import { lifeOf } from './livelihood';
import { mindOf } from './mind';
import { personaOf } from './persona';
import { petitionOf } from './pastime';

export interface Goal { want: string; step: string; ask: string; why: string; recruit?: boolean }
const nameOf = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'a neighbour' : 'a neighbour';
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? '').toLowerCase();
const at = (xs: string[], seed: string) => xs[(hash(seed) >>> 0) % xs.length] ?? '';

/** What the resident wants, and the next concrete thing a willing stranger could do about it. */
export function goalOf(s: AmnesiacState, c: CharacterCard, src: 'w' | 'p' = 'w'): Goal {
  if (src === 'p') { const p = petitionOf(s, c), per = personaOf(s, c); return { want: p.concern.text, step: `It's ${p.concern.text} — it gnaws at me`, ask: `I need someone to ${p.task}. Do it, and ${p.offer}`, why: `Nobody else here will move on it, and I'm afraid of ${per.fear}` }; }
  const per = personaOf(s, c), m = mindOf(s, c), life = lifeOf(c), want = per.want;
  const kin = s.characters.filter(x => x.id !== c.id && x.communityId === c.communityId && !x.diedAt);
  const by = (re: RegExp) => kin.find(x => re.test(tradeOf(x)));
  const foe = feudsOf(s, c)[0], foeCard = foe && s.characters.find(x => x.id === foe.otherId);
  const why = `I'm afraid of ${per.fear}`;
  if (/eat|winter/.test(want)) return { want, step: `My stores are near empty and I've ${life.food} measure${life.food === 1 ? '' : 's'} left`, ask: `Bring me fish, grain or roots — any food at all — and I'll pay you back in ${m.trade}'s work`, why };
  if (/wronged|answer for/.test(want)) return { want, step: foeCard && foe ? `It's ${nameOf(foeCard)}. We've clashed ${foe.clashes} times; I don't think I've been heard fairly` : `I feel wronged, and I want the elders to hear my side`, ask: foeCard ? `Speak for me if it comes before the elders again — or find out what ${nameOf(foeCard)} says about me` : `Speak for me the next time the elders sit`, why: `It still eats at me — ${per.sore}` };
  if (/coin/.test(want)) return { want, step: `I've ${life.coins ?? 0} coin to my name, and that's not enough to refuse anyone`, ask: `Give me work, or buy something I make. Fair price, nothing more`, why };
  if (/household/.test(want)) {
    const wright = by(/carp|join|wood|mason|thatch|build/);
    return { want, step: `A roof first — that needs timber and somebody who knows walls`, ask: wright ? `Ask ${nameOf(wright)} the ${tradeOf(wright)} if they'd help me raise one. They won't listen to me, but a stranger might move them` : `Find me timber, or someone with the hands to raise a wall`, why: `I'm tired of sleeping under another's roof, and ${why.replace(/^I'm/, 'I\'m')}` };
  }
  if (/elders|respect/.test(want)) return { want, step: `The elders treat me as if I were still an apprentice`, ask: `When they sit in council next, say you heard sense from me. One voice from outside counts for more than ten from here`, why };
  if (/valley|further/.test(want)) return { want, step: `I've never been past the last field. I don't know the paths`, ask: `Take me with you when you go. I can carry, and I can work`, why: `I won't die here without having seen anything`, recruit: true };
  if (/best/.test(want)) { const rival = kin.find(x => tradeOf(x) === tradeOf(c)); return { want, step: rival ? `${nameOf(rival)} does the same work, and people go to them first` : `Good tools and better stock — I've neither`, ask: rival ? `Watch ${nameOf(rival)} work and tell me what they do that I don't` : `Bring me something worth working with`, why: `I'm proud of ${per.proud}, but pride isn't standing` }; }
  return { want, step: `It won't happen by itself, and nobody here thinks it can`, ask: `Help me put it to the others plainly. Stand beside me when I do`, why };
}

const ACCEPT = /^(yes|yeah|aye|sure|of course|certainly|alright|all right|i (think i )?(can|could|will|shall)|i('ll| will) (help|try|do it)|i'?d be glad|happy to|count me in)\b/;
const HOW = /\b(how (can|could|do|would|might) i|what (do|would|can) (you need|i do|it take)|what can i do|what should i do|how can i help|tell me (more|how)|what would help|where do i start|like what|such as)\b/;
const REFUSE = /^(no|nope|nah|i can'?t|i cannot|i won'?t|not (me|now|really)|sorry,? (no|i can'?t))\b/;
const WHY = /^(why|why is that|how come|what for)[.!?]*$|^why (do you want|do you need|are you asking)\b/;
const LATER = /^(done|i did it|i('ve| have) done (it|what you asked)|i finished (it|the task))[.!]*$/;

export type PursuitMove = 'accept' | 'how' | 'refuse' | 'why' | 'report';
export function pursuitMove(text: string): PursuitMove | undefined {
  const t = text.toLowerCase().replace(/[’‘]/g, "'").trim();
  if (HOW.test(t)) return 'how';
  if (REFUSE.test(t)) return 'refuse';
  if (WHY.test(t)) return 'why';
  if (LATER.test(t)) return 'report';
  // A question or a qualified assent is not a commitment to the pending aim.
  if (/\?|\b(but|except|maybe|perhaps|what|why|where|who|how)\b/.test(t)) return undefined;
  if (ACCEPT.test(t)) return 'accept';
  return undefined;
}

/** Answer a player line about the resident's own stated aim; stage 0 = named, 1 = asked, 2 = promised. */
export function pursuitReply(s: AmnesiacState, c: CharacterCard, text: string, stage: number, src: 'w' | 'p' = 'w'): { body: string; stage: number | undefined; recruit?: boolean } | undefined {
  const move = pursuitMove(text); if (!move) return undefined;
  const g = goalOf(s, c, src), m = mindOf(s, c), seed = `${c.id}:${stage}:${text}`;
  const warm = m.temperament === 'warm' || m.temperament === 'patient';
  if (move === 'refuse') return { body: at([`Then I'll manage it myself, as I always have.`, `Fair enough. I didn't expect a stranger to carry it.`, `So. Nobody ever can, when it comes to it.`], seed), stage: undefined };
  if (move === 'why') return { body: `${g.why}. ${stage ? `So will you do it — ${g.ask.replace(/^./, x => x.toLowerCase())}?` : `That's why I said it to you.`}`, stage: Math.max(stage, 0) };
  if (move === 'report') return { body: stage >= 2 ? `You say it's done. Tell me what happened — I need to check before I call us settled.` : `Done what? We haven't agreed on a task yet.`, stage };
  if (stage <= 0) {
    const lead = move === 'accept' ? at([warm ? `Would you? Good.` : `Can you, now.`, `Then listen.`, `Words are cheap — but all right.`], seed) : at([`Here's how it stands.`, `I'll tell you plainly.`], seed);
    return { body: `${lead} ${g.step}. ${g.ask}.`, stage: 1 };
  }
  if (stage === 1) {
    if (move === 'how') return { body: at([`${g.ask}. That's the whole of it — the rest I can do myself.`, `I told you: ${g.ask.replace(/^./, x => x.toLowerCase())}. Will you, or won't you?`], `${seed}:how`), stage: 1 };
    return { body: `${at([`Then I'll hold you to it.`, `Good. I'll be here.`, `I'll believe it when it's done — but thank you.`], seed)} ${g.recruit ? 'Say the word when you set out, and I\'ll come.' : 'Come back and tell me how it went.'}`, stage: 2, ...(g.recruit ? { recruit: true } : {}) };
  }
  return { body: at([`You said you would. I'm waiting to hear it's done.`, `We've agreed already. ${g.ask}.`], seed), stage: 2 };
}

/** One brief steer back to the resident's own aim when the stranger drifts off it. */
export function pursuitRedirect(s: AmnesiacState, c: CharacterCard, src: 'w' | 'p' = 'w'): string {
  const g = goalOf(s, c, src);
  return at([`But you didn't answer me — will you help with it?`, `Still — will you help me with what I asked, or not?`], `${c.id}:${g.want}:steer`);
}
