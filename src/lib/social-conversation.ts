// Social planning is shared by visits and councils; words never transfer goods or establish facts.
import type { ConversationMemory, ConversationFact } from './dialogue';
import { appraiseSpeech, type Mind, type ReactiveAttitude } from './mind';
import type { Speech, SpeechAct } from './speech';

export interface SocialMove {
  act: SpeechAct; topic: string; target: string; proposition: string;
  status: 'offered' | 'promised' | 'unverified' | 'contested' | 'disclosed' | 'withdrawn';
  awaiting: 'terms' | 'reason' | 'source' | 'repair' | 'authority';
  condition?: string | undefined;
  account?: string | undefined; terms?: string | undefined;
}
export interface SocialContext { move?: SocialMove | undefined; attitude: ReactiveAttitude; reason: string }

export function planSocial(speech: Speech, m: Mind, prior?: ConversationMemory): { options: string[]; social: SocialContext; fact?: ConversationFact | undefined } | undefined {
  const old = prior?.social, pending = old?.move;
  const appraisal = appraiseSpeech(m, speech, old?.attitude);
  const social: SocialContext = { attitude: appraisal.attitude, reason: appraisal.reason };
  const start = (status: SocialMove['status'], awaiting: SocialMove['awaiting']) => {
    social.move = { act: speech.act, topic: speech.topic, target: speech.target, proposition: speech.proposition, condition: speech.condition, status, awaiting };
  };
  const sources = ['What did you actually see, and when?', 'Did you see it yourself, or did someone tell you?'];
  const teaching = /\b(learn|teach|lessons?|show you how|instruct)\w*/;
  if (speech.act === 'offer' || teaching.test(speech.text) && /\b(would|do) you (like|want) to (learn|be taught)|\bi (can|could|will|'ll) teach\b/.test(speech.text)) {
    if (teaching.test(speech.text)) {
      start('offered', 'terms'); social.move!.topic = 'lesson';
      return { social, options: [appraisal.attitude === 'suspicion' ? 'Learn something from you? What would it be, and what would you want for it?' : 'Learn something? I might. What would you teach me — and is it a gift, or do you want something for it?'] };
    }
    start('offered', appraisal.attitude === 'suspicion' ? 'reason' : 'terms');
    const opening = appraisal.stake === 'urgent' ? 'I could use that.' : appraisal.attitude === 'gratitude' ? 'That is kind of you.' : 'You would do that for me?';
    return { social, options: appraisal.attitude === 'suspicion'
      ? [speech.condition ? `You want ${speech.condition} in return? What exactly would I owe you?` : 'What would you want in return?', 'Why offer it to me? Would this leave me owing you?']
      : [`${opening} What exactly are you offering?`, `${opening} Is this a gift, or would you want something in return?`, 'Before I agree, tell me what you have and what you would expect of me.'] };
  }
  if (speech.act === 'promise') {
    start('promised', 'terms');
    return { social, options: ['I will remember that promise. When will you do it, and what would stop you?', 'Before I rely on your word, tell me when you mean to carry it out.'] };
  }
  if (speech.act === 'evidence' && pending?.status === 'unverified' && /^i (saw|witnessed)\b/.test(speech.text)) {
    social.move = { ...pending, account: speech.proposition }; social.attitude = 'curiosity';
    return { social, options: ['That is a first-hand account, if accurate. Who else can confirm it, or what can we inspect?', 'What you saw matters. How does that observation support your earlier claim?'] };
  }
  if (speech.act === 'evidence') {
    start('unverified', 'source');
    return { social, options: ['That could change things. How did you find out?', ...sources] };
  }
  if (speech.act === 'challenge' || speech.act === 'contradict') {
    start('contested', 'reason');
    return { social, fact: prior?.fact, options: [prior?.fact ? `You disagree with my account. What supports yours? I have only ${prior.fact.source === 'heard' ? 'a telling, not a direct observation' : 'the grounds I have given you'}.` : 'Which part do you disagree with, and what makes you think it is wrong?', 'Show me where my reasoning fails. What should I accept instead, and why?'] };
  }
  if (speech.act === 'confession') {
    start('disclosed', 'repair');
    return { social, options: /\b(stole|took|lied|broke|killed|hurt)\b/.test(speech.text)
      ? ['You are telling me you did this? Who was affected, and what are you going to do to put it right?', 'Why tell me now? Are you asking for help repairing what happened?']
      : ['Thank you for telling me. Do you want help, or someone to listen?', 'What happened? Tell me what you need from me.'] };
  }
  if (speech.act === 'threat') {
    start('contested', 'repair');
    return { social, options: ['Do not threaten me. Step back. What are you trying to make me do?', 'I will not agree under a threat. Leave me space, or this conversation ends.'] };
  }
  if (speech.act === 'insult') return { social: { ...social, move: pending }, options: ['That was unkind. Are you trying to disagree with me, or just wound me?', 'You can question what I think without treating me like that. What is your actual objection?'] };
  if (speech.act === 'apology') return { social: { ...social, move: pending ? { ...pending, awaiting: 'repair' } : undefined }, options: old?.attitude === 'resentment'
    ? ['I hear the apology. What will you do differently?', 'We can try again, if you mean to stop treating me that way.'] : ['Thank you for saying so. What do you want to set right?'] };
  if (speech.act === 'declaration') {
    start('contested', 'authority');
    return { social, options: ['You say it is so, but who gave you authority to decide for the others?', 'A declaration binds nobody by itself. Who agreed to this?'] };
  }
  if (!pending) return undefined;
  if (speech.act === 'greeting' && pending.status !== 'withdrawn') return { social: { ...social, move: pending }, options: ['Hello again. Did you want to carry on where we left off, or ask something else?'] };
  const withdrawal = /\b(never mind|forget it|changed my mind|no longer|not offering|can't give|cannot give|won't give|have no)\b/.test(speech.text);
  const continuation = withdrawal || ['cause', 'detail', 'repeat', 'acknowledge', 'agreement', 'comment', 'nonsense'].includes(speech.act)
    || /^(it|that|because|no|nothing|some|a gift|for free|from|at|yesterday)\b/.test(speech.text);
  if (!continuation) return undefined;
  social.move = { ...pending }; social.attitude = old?.attitude ?? 'reserve'; social.reason = old?.reason ?? appraisal.reason;
  if (withdrawal) { social.move.status = 'withdrawn'; return { social, options: ['All right. I will not count on it. What changed?'] }; }
  if (pending.status === 'withdrawn') return undefined;
  if (speech.act === 'repeat') return { social, options: [`I am waiting for ${pending.awaiting === 'source' ? 'how you know it' : pending.awaiting === 'reason' ? 'your reason' : 'the details'}, not another claim. Tell me that part.`, 'Let me ask it differently: what would happen next if I took you at your word?'] };
  if (speech.act === 'cause') return { social, options: [pending.status === 'unverified' || pending.status === 'contested'
    ? 'Because your claim could change what I believe. I need to know what supports it before I rely on it.'
    : appraisal.stake === 'urgent' || pending.topic === 'food' && m.needs.hunger > 0
      ? 'Because I need food, but accepting help can leave a debt. I want to know the terms before I rely on you.'
      : 'Because accepting your word involves trust. I need to know what you expect of me.'] };
  if (pending.status === 'unverified' || pending.status === 'contested') {
    if (/\b(saw|witness|there|found|record|letter|told|heard)\b/.test(speech.text)) social.move.account = speech.proposition;
    return { social, options: /\b(saw|witness|there|found|record|letter|told|heard)\b/.test(speech.text)
      ? ['That gives me an account to examine, not certainty. Who else can confirm it, or what can we inspect?', 'Let us separate what you observed from what you concluded. Which part could another person check?']
      : ['What supports that? Give me an observation, a witness, or something we can examine.', ...sources] };
  }
  if (pending.status === 'disclosed' || pending.awaiting === 'repair') return { social, options: ['Who needs to hear this, and what help are you asking of me?', 'What would putting it right involve? I cannot promise before I know.'] };
  if (pending.topic === 'lesson') {
    social.move.awaiting = 'terms'; social.move.terms = speech.proposition;
    if (/\b(gift|free|nothing|no charge|no payment)\b/.test(speech.text)) { social.attitude = 'gratitude'; return { social, options: ['Free? Then I will take it gladly. Begin when you like — ask me something and I will answer honestly.'] }; }
    return { social, options: [/\blessons?\b/.test(speech.text) ? 'Lessons in what, though? And would you want something for them, or is it freely given?' : 'Teach me that, then — but tell me first whether I would owe you for it.'] };
  }
  if (/\b(gift|free|nothing|no catch|no payment|no debt|because)\b/.test(speech.text)) {
    social.move.awaiting = 'terms';
    social.move.terms = speech.proposition;
    social.attitude = m.trust < 0 ? 'suspicion' : 'gratitude';
    return { social, options: m.trust < 0 ? ['A gift, you say. What made you choose me, after what passed between us?', 'I heard the terms. I would like to see what you are offering before I rely on it.']
      : ['Then thank you. Where is it, and how much can you spare?', 'No debt attached? That matters to me. What happens next?'] };
  }
  social.move.awaiting = 'terms';
  social.move.terms = speech.proposition;
  return { social, options: ['Is that the full offer? What would you want in return?', 'Tell me the amount, the terms, and when. I have not agreed to a bargain yet.', 'Are we talking about a gift, a loan, or an exchange?'] };
}