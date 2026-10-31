// Follows what the interlocutor is *doing* this turn: small talk, story requests, corrections,
// challenges, flirting, everyday offers. Answers in the resident's persona from their repertoire.
import { secretOf, SECRET_TRUST } from './rapport-gated-secrets';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { ConversationMemory } from './dialogue';
import { hash } from './library';
import { personaOf, voiced, type Persona } from './persona';
import { newsOf, opinionOf, tellStory, workLife } from './repertoire';
import { lifeOf, moodOf } from './livelihood';
import { purposeQuestion } from './conversation-actions';

export type Move = 'correction' | 'story' | 'opinion' | 'news' | 'worklife' | 'apology' | 'howareyou' | 'remark' | 'challenge' | 'flirt' | 'joke' | 'everyday-offer' | 'secret' | 'wants';
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const at = <T,>(xs: readonly T[], seed: string) => xs[(hash(seed) >>> 0) % xs.length]!;

/** Everyday things people offer or invite each other to; never sent to the dictionary. */
export const EVERYDAY: { re: RegExp; what: string; kind: 'touch' | 'drink' | 'food' | 'company' | 'help' | 'song' }[] = [
  { re: /\b(back ?rub|massage|rub your (back|shoulders|feet)|foot rub)\b/, what: 'a back rub', kind: 'touch' },
  { re: /\b(drink|ale|beer|wine|mead|cider|cup of)\b/, what: 'a drink', kind: 'drink' },
  { re: /\b(meal|supper|dinner|bite to eat|bread|food)\b/, what: 'a meal', kind: 'food' },
  { re: /\b(a walk|walk with|stroll|company|sit with|keep you company)\b/, what: 'company', kind: 'company' },
  { re: /\b(a hand|help you|help with|carry|lend a hand)\b/, what: 'a hand', kind: 'help' },
  { re: /\b(song|sing|dance|music|tune)\b/, what: 'a song', kind: 'song' },
];

export function moveOf(text: string): Move | undefined {
  const t = text.toLowerCase().replace(/[“”"]/g, '').trim();
  if (purposeQuestion(t)) return 'wants';
  if (/^(no,? )?(i (didn'?t|did not|never) (ask|say|mean)|that'?s not what i (asked|said|meant)|i (asked|was asking) (about|for)|i meant\b|not what i asked)/.test(t) || /\bi (asked|was asking) (about|for)\b|\bthat'?s not what i\b/.test(t)) return 'correction';
  if (/\b(do you have a problem|what'?s your problem|got a problem|you got a problem|what are you looking at|something to say)\b/.test(t)) return 'challenge';
  if (/\b(story|stories|tale|tales|legend|myth)\b/.test(t) && !/\b(why|wrong|false|lie|lies|think|believe|true)\b/.test(t)) return 'story';
  if (/\b(secret|never told|tell me something true)\b/.test(t)) return 'secret';
  if (/\b(what do you (want|wish for|hope for)|what are you after|what do you fear|what scares you|afraid of)\b/.test(t)) return 'wants';
  if (/\b(what do you (think|make) of|how do you feel about|your opinion of)\b/.test(t)) return 'opinion';
  if (/\b(any news|what'?s new|anything (new|happen)|heard anything|what happened lately)\b/.test(t)) return 'news';
  if (/\b(what'?s it like (being|to be)|do you (like|enjoy|love|hate) (your|the) (work|job|trade)|how'?s (work|the work))\b/.test(t)) return 'worklife';
  if (/^(sorry|i'?m sorry|my apologies|apologies|forgive me|pardon)\W*$/.test(t)) return 'apology';
  if (/^(how are you|how'?s it going|how do you do|how have you been|are you well|how'?s life)\b/.test(t)) return 'howareyou';
  if (/\b(kiss|darling|sweetheart|lovely eyes|fancy you|marry me)\b/.test(t) || /\byou(?:'re| are| look)\b.*\b(beautiful|handsome|pretty|gorgeous|lovely)\b/.test(t)) return 'flirt';
  if (/\b(haha|lol|joke|kidding|only joking)\b/.test(t)) return 'joke';
  if (/\b(how about|want|would you like|can i (give|get|offer)|let me|i('ll| will| can) (give|get|buy|offer)|fancy)\b/.test(t) && EVERYDAY.some(e => e.re.test(t)) && !/\b(gift|in return|for nothing|trade|swap|for your|coin|pay)\b/.test(t)) return 'everyday-offer';
  if (/^(life|the world|people|everyone|nobody|work|time|it)('?s| is| are)? .{3,}/.test(t) && !/\?$/.test(t)) return 'remark';
  return undefined;
}

export interface DiscourseReply { body: string; intent: string; mood: number; dropTopic: boolean; culturalNodeId?: string | undefined }
/** Answers the move, or undefined so the ordinary engine takes over. Mood runs -3..3 across the conversation. */
export function answerMove(s: AmnesiacState, c: CharacterCard, asked: string, prior: ConversationMemory | undefined): DiscourseReply | undefined {
  const move = moveOf(asked); if (!move) return undefined;
  // A pending offer or claim owns plain remarks: "it is a gift" answers the offer, not the weather.
  if (move === 'remark' && prior?.social) return undefined;
  const p = personaOf(s, c), mood0 = prior?.mood ?? 0, seed = `${c.id}:${asked}:${prior?.turns ?? 0}`;
  const recent = prior?.recent ?? [], trust = (c.bonds?.['player'] ?? 0) + mood0;
  const say = (text: string, intent: string, dm = 0, dropTopic = false): DiscourseReply => ({ body: voiced(p, text, seed, intent === 'story'), intent, mood: Math.max(-3, Math.min(3, mood0 + dm)), dropTopic });
  const t = asked.toLowerCase();
  switch (move) {
    case 'correction': {
      const meant = t.match(/(?:about|for|meant) (?:a |an |the )?([a-z ]{3,30})/)?.[1]?.trim();
      const own = p.warmth > 0.5 ? 'You\'re right, I got ahead of you.' : p.touchy > 0.6 ? 'Then say what you mean the first time.' : 'Fair enough — I misheard you.';
      if (meant && /story|tale|legend|myth/.test(meant)) { const st = tellStory(s, c, recent, seed); if (st) return say(`${own} A story, then. ${st.text}`, 'story', 0, true); }
      if (meant) return say(`${own} ${meant.replace(/^./, x => x.toUpperCase())}, you said. What about it?`, 'acknowledge', 0, true);
      return say(`${own} Go on, then — what did you want?`, 'acknowledge', 0, true);
    }
    case 'story': {
      const st = tellStory(s, c, recent, seed);
      if (!st) return say('I was never one for stories. Ask the old ones.', 'story', 0, true);
      const lead = p.terse ? '' : at(['Sit, then.', 'All right. ', 'There\'s one I like.', 'Here\'s one.'], seed) + ' ';
      return { ...say(`${lead}${st.text}`, 'story', 1, true), culturalNodeId: st.culturalNodeId };
    }
    case 'secret': {
      const sec = secretOf(s, c);
      if (trust >= sec.threshold) return say(`Between us? ${sec.text.replace(/^./, x => x.toUpperCase())}. Don't let it go further.`, 'confession', 1);
      if (trust >= SECRET_TRUST) return say(at(['There is something. Not yet — ask me another day.', 'Some things I carry alone a while longer.'], seed), 'reserve');
      return say(at(['Secrets are for people I know. I don\'t know you yet.', 'Ha. Buy me a drink first, at least.', 'Everyone has one. Mine stays mine.'], seed), 'reserve');
    }
    case 'wants':
      return /fear|scare|afraid/.test(t) ? say(trust >= 1 || p.candour > 0.6 ? `Honestly? ${p.fear.replace(/^./, x => x.toUpperCase())}.` : 'Nothing I\'d tell a stranger.', 'self')
        : say(`What I want is ${p.want}. ${p.candour > 0.6 ? 'There. Now you know.' : 'Not that it\'s your business.'}`, 'self');
    case 'opinion': {
      const words = t.replace(/.*\b(of|about)\b/, '').match(/[a-z]{3,}/g) ?? [];
      const other = s.characters.find(x => x.id !== c.id && words.some(w => x.entries.some(e => e.field === 'Name' && e.value.toLowerCase().split(/\s+/).includes(w))));
      if (other) return say(opinionOf(s, c, other), 'opinion', 0, true);
      if (/\b(me|stranger|you)\b/.test(words.join(' '))) return say(trust > 1 ? 'I like you well enough, stranger. Better than I expected.' : trust < 0 ? 'I think you talk more than you listen.' : 'I haven\'t made up my mind about you yet.', 'opinion');
      return undefined;
    }
    case 'news': { const n = newsOf(s, c); return n ? say(n.text, 'lore', 0, true) : say('Nothing worth the breath. Same weather, same work.', 'lore'); }
    case 'worklife': return say(workLife(s, c), 'self', 0, true);
    case 'apology':
      return prior?.turns ? say(p.warmth > 0.5 ? 'No harm done.' : 'Hm. Apology taken. Mind it doesn\'t happen again.', 'thanks', 1)
        : say(at(p.warmth > 0.5 ? ['Sorry? Whatever for? You\'ve only just got here.', 'No need to be sorry. Sit, if you like.'] : ['Sorry for what? You\'ve not done anything yet.', 'Sorry for interrupting? You are, a bit.'], seed), 'greeting');
    case 'howareyou': {
      const m = moodOf(c), food = lifeOf(c).food;
      const state = m.morale === 'distressed' ? 'Poorly, if you want the truth.' : m.morale === 'weary' ? 'Tired. Bone tired.' : 'Well enough, thank you for asking.';
      return say(`${state} ${food <= 1 ? 'The store\'s near empty, and that sits on a person.' : `What weighs on me most is ${p.fear}.`} ${p.warmth > 0.5 ? 'And you?' : ''}`.trim(), 'self', 1);
    }
    case 'remark': {
      const agree = /not all|n'?t all|more to life|enjoy/.test(t);
      return say(agree ? (p.warmth > 0.5 ? `True enough. Though try telling that to a ${tradeOf(c)} at harvest. What do you do when you're not working?` : `Easy to say for someone who isn't a ${tradeOf(c)}.`) : (p.humour !== 'none' ? 'Hm. Somebody\'s been sitting too long by the fire.' : 'Maybe so.'), 'comment');
    }
    case 'challenge':
      return p.touchy > 0.6 || p.pride > 0.6 ? say(at(['My problem is a stranger planted in front of me asking riddles. What\'s yours?', 'I\'ve no problem. You\'re the one with the tone.', 'Keep that up and I will have.'], seed), 'challenge', -1, true)
        : say(`No problem. ${p.candour > 0.5 ? `If I seem short, it's that ${p.fear} is on my mind.` : 'Just busy.'}`, 'challenge', 0, true);
    case 'flirt':
      return trust >= 1 && p.warmth > 0.5 ? say(p.humour === 'bawdy' ? 'Ha! Careful, or I\'ll take you up on it.' : 'Oh, stop. Though I won\'t pretend I mind.', 'flirt', 1)
        : say(p.humour === 'bawdy' ? 'You\'ve a nerve. I\'ll give you that much.' : 'You don\'t even know my second name.', 'flirt', p.touchy > 0.6 ? -1 : 0);
    case 'joke':
      return say(p.humour === 'none' ? 'I don\'t follow the joke.' : p.humour === 'bawdy' ? 'Ha! Filthy, and I like it.' : 'Ha. That\'s a good one.', 'jest', p.humour === 'none' ? 0 : 1);
    case 'everyday-offer': {
      const e = EVERYDAY.find(x => x.re.test(t))!;
      const warm = trust >= 1 || p.warmth > 0.6;
      const lines: Record<typeof e.kind, [string, string]> = {
        touch: [p.humour === 'bawdy' ? 'A back rub! From a stranger. Well — my shoulders are knotted from the work, I won\'t lie.' : 'That\'s kind, and my back does ache. Maybe when I know you better.', 'Keep your hands to yourself, stranger. We\'ve only just met.'],
        drink: ['I\'d not say no to a drink. Work\'s thirsty.', 'I drink with people I know.'],
        food: [lifeOf(c).food <= 1 ? 'Food? You don\'t know what that means to me this month. Yes.' : 'Kind of you. I\'ll eat, if you\'re offering.', 'I\'ve food of my own, thank you.'],
        company: ['Company I could use. Walk with me while I work.', 'I prefer my own company, mostly.'],
        help: [`A hand with the ${tradeOf(c)}'s work? I won't refuse it.`, 'I manage. I\'ve always managed.'],
        song: ['A song! It\'s been too long since anyone sang round here.', 'Sing if you like. I\'ll keep working.'],
      };
      return say(lines[e.kind][warm ? 0 : 1], 'offer', warm ? 1 : 0, true);
    }
  }
}

/** A follow-up question only when the person is curious and the moment invites one. */
export function invitesQuestion(p: Persona, intent: string, seed: string): boolean {
  return ['story', 'self', 'lore'].includes(intent) && p.curiosity >= 0.6 && (hash(seed) >>> 0) % 3 === 0;
}
