// Intent scaffolding: the player names what they are doing ("hypothetical", "insult", "barter"),
// the game resolves it to a move it really has a function for, offers a sentence opening, and the
// player finishes the sentence. The act is then explicit, so free text never has to be guessed at.
import type { CharacterCard } from './amnesiac';
import { associations, lemma } from './lexicon';
import { workMethod } from './work-method';
import { parseSpeech, type SpeechAct } from './speech';

export type IntentId = 'hypothesize' | 'ask' | 'reason' | 'greet' | 'insult' | 'praise' | 'barter' | 'recruit' | 'promise' | 'offer' | 'contradict' | 'teach' | 'confess' | 'apologise' | 'thank' | 'past' | 'farewell';
export type IntentAction = 'barter' | 'recruit' | 'contradict' | 'teach';
export interface Intent { id: IntentId; label: string; words: string[]; stems: string[]; action?: IntentAction }

export const INTENTS: Intent[] = [
  { id: 'hypothesize', label: 'Ask a hypothetical', words: ['hypothetical', 'hypothesis', 'imagine', 'suppose', 'pretend', 'what if', 'if', 'speculate', 'fancy', 'wonder'], stems: ['What would you do if ', 'Suppose you were ', 'Imagine '] },
  { id: 'ask', label: 'Ask a question', words: ['ask', 'question', 'inquire', 'query', 'wonder', 'curious'], stems: ['What ', 'Where ', 'Who '] },
  { id: 'reason', label: 'Ask for reasons', words: ['why', 'reason', 'cause', 'explain', 'justify', 'proof', 'prove', 'evidence'], stems: ['Why do you ', 'How do you know ', 'What makes you think '] },
  { id: 'past', label: 'Ask about the past', words: ['past', 'history', 'remember', 'memory', 'childhood', 'story', 'tech', 'technology', 'invention'], stems: ['Tell me about your ', 'What happened when ', 'Do you remember '] },
  { id: 'greet', label: 'Greet', words: ['greet', 'greeting', 'hello', 'hi', 'welcome', 'salute'], stems: ['Hello, ', 'Good day, '] },
  { id: 'insult', label: 'Insult', words: ['insult', 'mock', 'offend', 'abuse', 'taunt', 'scorn', 'jeer', 'deride', 'rude', 'scold', 'rebuke', 'berate', 'curse', 'tell off'], stems: ["You're a ", 'You stink of '] },
  { id: 'praise', label: 'Praise', words: ['praise', 'compliment', 'flatter', 'admire', 'commend'], stems: ['You do fine work with ', 'I admire how you '] },
  { id: 'barter', label: 'Barter', words: ['barter', 'trade', 'buy', 'sell', 'swap', 'exchange', 'deal', 'bargain', 'price'], stems: ['Would you trade ', 'How much for '], action: 'barter' },
  { id: 'recruit', label: 'Recruit', words: ['recruit', 'join', 'enlist', 'follow', 'companion', 'party', 'band', 'come'], stems: ['Will you come with me '], action: 'recruit' },
  { id: 'promise', label: 'Promise', words: ['promise', 'swear', 'vow', 'pledge', 'oath', 'word'], stems: ['I promise to ', 'I swear I will '] },
  { id: 'offer', label: 'Offer help', words: ['offer', 'help', 'give', 'gift', 'lend', 'share', 'aid', 'assist'], stems: ['I can help you with ', 'I will bring you '] },
  { id: 'contradict', label: 'Contradict', words: ['contradict', 'disagree', 'argue', 'dispute', 'deny', 'refute', 'object', 'council', 'debate'], stems: ["That's not true, "], action: 'contradict' },
  { id: 'teach', label: 'Teach', words: ['teach', 'lesson', 'instruct', 'educate', 'tutor', 'socratic'], stems: ['Why '], action: 'teach' },
  { id: 'confess', label: 'Confide', words: ['confess', 'confide', 'admit', 'feel', 'feeling', 'afraid', 'lost'], stems: ['I am ', "I can't remember "] },
  { id: 'apologise', label: 'Apologise', words: ['apologise', 'apologize', 'sorry', 'forgive', 'regret'], stems: ["I'm sorry for "] },
  { id: 'thank', label: 'Thank', words: ['thank', 'thanks', 'grateful', 'gratitude'], stems: ['Thank you for '] },
  { id: 'farewell', label: 'Take leave', words: ['farewell', 'goodbye', 'bye', 'leave', 'depart'], stems: ['Goodbye, '] },
];

/** Resolve whatever the player typed in the intent box: direct names first, then one dictionary step. */
export function resolveIntents(typed: string): Intent[] {
  const raw = typed.toLowerCase().replace(/[^a-z\s,']/g, ' ');
  const found: Intent[] = [];
  const push = (i: Intent | undefined) => { if (i && !found.includes(i)) found.push(i); };
  for (const part of raw.split(/[,;]|\band\b/).map(x => x.trim()).filter(Boolean)) {
    const words = part.split(/\s+/);
    push(INTENTS.find(i => i.words.includes(part) || i.label.toLowerCase() === part));
    for (const w of words) {
      const base = lemma(w) ?? w;
      push(INTENTS.find(i => i.words.includes(w) || i.words.includes(base) || i.id === base));
      if (found.length) continue;
      // Unknown name for a move: let the dictionary and the books translate it to one we have.
      let best: [Intent, number] | undefined;
      for (const a of associations(base)) {
        const hit = INTENTS.find(i => i.words.includes(a.word));
        if (hit && (!best || a.weight > best[1])) best = [hit, a.weight];
      }
      push(best?.[0]);
    }
  }
  if (!found.length) push(INTENTS.find(i => i.id === closestAct(typed)));
  return found;
}

/** Anything typed maps to the nearest move we have: its own speech act, else a plain question. */
const ACT_TO_INTENT: Partial<Record<SpeechAct, IntentId>> = {
  proof: 'reason', cause: 'reason', evidence: 'reason', challenge: 'contradict', contradict: 'contradict',
  insult: 'insult', threat: 'insult', greeting: 'greet', farewell: 'farewell', thanks: 'thank', apology: 'apologise',
  offer: 'offer', promise: 'promise', declaration: 'promise', trade: 'barter', confession: 'confess', joke: 'praise', agreement: 'praise',
};
export function closestAct(typed: string): IntentId {
  const p = parseSpeech(typed);
  if (/(if|suppose|imagine)/.test(p.text)) return 'hypothesize';
  if (/(when|ago|used to|remember|before)/.test(p.text)) return 'past';
  return ACT_TO_INTENT[p.act] ?? 'ask';
}

const trade = (c: CharacterCard) => ([...c.entries].reverse().find(e => /occupation|trade|livelihood/i.test(e.field))?.value ?? '').toLowerCase();

/** Answer an explicit hypothetical by reasoning from the resident's own work, never by a lexicon walk. */
export function hypotheticalReply(c: CharacterCard, said: string): string {
  const t = trade(c) || 'my work', m = workMethod(t);
  const premise = said.replace(/^(what would you do |suppose |imagine |what if )/i, '').replace(/[?.!]+$/, '').replace(/\byou were\b/i, 'I were').replace(/\byou\b/gi, 'I').replace(/\byour\b/gi, 'my').trim();
  const bird = /\b(bird|animal|beast|fish|horse|dog|cat|wolf)\b/i.test(premise);
  const elsewhere = /\b(born|elsewhere|somewhere else|another (place|land|village)|city)\b/i.test(premise);
  const rich = /\b(rich|king|lord|master|power|wealth)\b/i.test(premise);
  const lead = premise ? `${premise[0]?.toUpperCase()}${premise.slice(1)}? ` : '';
  if (bird) return `${lead}Then I would have no hands for the ${t}'s work. But I'd still need ${m.condition}, as any creature does — I'd go where that is found.`;
  if (elsewhere) return `${lead}Then I'd have learned whatever that ground asked. Here it is ${m.ground}; somewhere else I would still have to ${m.action.split(' and ')[0]}, or something like it, to eat.`;
  if (rich) return `${lead}I'd want to believe I'd stay honest. But power that never has to ${m.action.split(' and ')[0]} forgets that ${m.failure}.`;
  return `${lead}I can only reason from what I know. If that held, I would ${m.action.split(' and ')[0]} first and see whether ${m.condition} still holds — and if not, ${m.failure}.`;
}
