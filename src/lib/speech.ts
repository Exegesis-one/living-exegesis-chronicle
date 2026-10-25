// Browser-safe illocution parser: the act is independent of the subject matter.
export type SpeechAct = 'proof' | 'evidence' | 'cause' | 'detail' | 'repeat' | 'acknowledge' | 'agreement' | 'insult' | 'challenge' | 'threat' | 'farewell' | 'greeting' | 'thanks' | 'apology' | 'offer' | 'promise' | 'declaration' | 'trade' | 'request' | 'curiosity' | 'confession' | 'joke' | 'contradict' | 'followup' | 'question' | 'comment' | 'nonsense';
export type SpeechCategory = 'assertive' | 'directive' | 'commissive' | 'expressive' | 'declarative';
export interface Speech {
  text: string; act: SpeechAct; category: SpeechCategory; topic: string;
  target: string; proposition: string; direction: 'player-to-resident' | 'resident-to-player' | 'none';
  condition?: string | undefined; negated: boolean;
}
const FIX: Record<string, string> = { u: 'you', ur: 'your', im: "i'm", dont: "don't", cant: "can't", sandwitch: 'sandwich', sammich: 'sandwich', samwich: 'sandwich', belive: 'believe', beleive: 'believe', rember: 'remember', remeber: 'remember', proove: 'prove', wierd: 'weird', costoms: 'customs', cusoms: 'customs', whut: 'what', specificaly: 'specifically', wat: 'what', yu: 'you' };
const TOPICS: [string, RegExp][] = [
  ['food', /\b(food|sandwich|bread|fish|meal|meat|grain|hungry|eat|eating|garlic|cheese|beans|berries)\b/],
  ['custom', /\b(myth|custom|legend|faith|god|belief|believe)\b/],
  ['history', /\b(flood|fire|wreck|blight|happened|history|past|remember)\b/],
  ['work', /\b(work|job|craft|tools?|mend|repair|build)\b/],
  ['person', /\b(brother|sister|mother|father|friend|family)\b/],
];
const RULES: [SpeechAct, RegExp][] = [
  ['repeat', /\b(you (already )?said (that|this)|repeat(ing)? yourself|same (thing|answer)|heard that|said that before)\b/],
  ['farewell', /^(bye|goodbye|farewell|see you|leave me alone|i('m| am) (leaving|going)|good ?night)\b/],
  ['threat', /\b(i('ll| will) (kill|hurt|hit|burn|beat|stab)|or else|watch your back|you('ll| will) regret)\b/],
  ['apology', /\b(sorry|apologi[sz]e|my fault|forgive me)\b/],
  ['thanks', /\b(thanks|thank you|grateful|cheers)\b/],
  ['promise', /\bi (promise|swear|give (you )?my word|undertake)\b/],
  ['declaration', /^i (declare|name|decree|pronounce)\b/],
  ['insult', /\b(shut up|dumb|stupid|idiot|fool|moron|outdated|worthless|boring|brain problems?|crazy|insane|ugly|liar|pathetic|useless|bitch(es)?|bastards?|ass ?holes?|arse ?holes?|cunts?|pricks?|dicks?|whores?|sluts?|scum|twats?|wankers?|fuck(er|ers|ing)?|shit(head)?|clowns?|losers?)\b|\byou (smell|stink|look|sound|act) (bad|awful|terrible|horrible|stupid|strange)|\byou('re| are) (so )?(ugly|dirty|filthy|disgusting|smelly|greasy|worthless|stupid|dumb)\b|\byou (stink|smell)\b/],
  ['trade', /\b(sell|buy|barter|trade|swap|exchange|how much (for|is)|price|pay you|coin)\b/],
  ['evidence', /\bi (can prove|have (proof|evidence)|found|saw|witnessed|know (who|what|where))\b|\bhere (is|are) (the )?(proof|evidence)\b/],
  ['offer', /\b(i (can|will|could) (help|give|bring|share|lend|feed)|let me help|i have .+ for you|would you like|do you want (some|a|an)|you want (some|a|an)|take this|i('ll| will) (help|give|bring|share|lend|feed))\b/],
  ['proof', /\b(prove|proof|evidence|are you sure|how do you know|how can you be sure)\b/],
  ['contradict', /\b(never happened|didn'?t happen|not true|don'?t believe (you|that|it)|impossible|lying|that'?s false)\b/],
  ['challenge', /\b(you'?re wrong|that'?s wrong|makes no sense|doesn'?t make sense|nonsense|ridiculous|silly|i disagree|why would anyone|i think .+ (wrong|false))\b/],
  ['curiosity', /\b(know you|get to know|about (yourself|you)|who are you|your (life|story|childhood|youth|family)|tell me about (you|your)|want to (know|hear|learn) (what|about|more|you|why|how))\b/],
  ['request', /^(can|could|would|will) you\b|\b(please|i need you to|help me|can i (eat|have)|can you feed)\b|^(you )?(got|have you)\b/],
  ['agreement', /^(yes|yeah|yep|true|agreed|i agree|exactly|makes sense|that makes sense|you'?re right|indeed)\b/],
  ['acknowledge', /^(ok|okay|oh|right|fine|hmm+|hm|i see|fair enough|alright|sure|mhm|cool|huh)[.!?\s]*$/],
  ['greeting', /^(hello|hi|hey|hiya|greetings|good (morning|day|evening|afternoon)|howdy|yo|excuse me|you there|listen)\b/],
  ['joke', /\b(haha|lol|lmao|joke|kidding|funny)\b/],
  ['confession', /^i (am|was|have|feel|lost|used to|never|stole|took|lied|broke|killed|hurt)\b|\bi('m| am) (lost|afraid|scared|tired|confused|sad|alone)\b|\bi (can'?t|don'?t) remember\b/],
  ['detail', /\b(specifically|exactly|tell me more|what happened next|what do you mean|go on|and then|then what)\b/],
  ['cause', /^(why|how did|how could|what caused|what made)\b/],
];
export function parseSpeech(input: string): Speech {
  const text = input.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z'\s?!]/g, ' ').replace(/\b[a-z]+\b/g, w => FIX[w] ?? w).replace(/\s+/g, ' ').trim();
  const negated = /\b(i (can't|cannot|won't|will not|don't|do not)|i have no)\b/.test(text);
  let act = RULES.find(([candidate, re]) => re.test(text) && !(negated && ['offer', 'promise', 'evidence'].includes(candidate)))?.[0];
  if (!act) act = /\?|^(who|what|where|when|which|how|is|are|do|does|did)\b/.test(text) ? 'question' : text.split(/\s+/).length <= 2 ? 'nonsense' : 'comment';
  const topic = TOPICS.find(([, re]) => re.test(text))?.[0] ?? 'general';
  const category: SpeechCategory = ['offer', 'promise', 'threat'].includes(act) ? 'commissive' : act === 'declaration' ? 'declarative'
    : ['proof', 'cause', 'detail', 'request', 'question', 'curiosity'].includes(act) ? 'directive'
    : ['greeting', 'farewell', 'thanks', 'apology', 'insult', 'joke', 'acknowledge'].includes(act) ? 'expressive' : 'assertive';
  const target = text.replace(/\bif\b.*$/, '').replace(/^(i have |i (can|could|will) (give|bring|share|lend) (you )?|i found |i saw |i can prove |i promise (to )?|would you like |do you want |you want |take this )/, '').replace(/\bfor you\b[?!]*$/, '').replace(/[?!]+$/, '').trim();
  return { text, act, category, topic, target: target || topic, proposition: text.replace(/[?!]+$/, ''),
    direction: ['offer', 'promise'].includes(act) ? 'player-to-resident' : act === 'request' ? 'resident-to-player' : 'none',
    condition: text.match(/\bif\s+(.+?)[?!]*$/)?.[1], negated };
}