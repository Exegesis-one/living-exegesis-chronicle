// Offline conversation planning: select a relevant fact first, then realise one speech act.
// No language model, arbitrary noun analogy, or invented historical witness.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { biographyOf, lifeQuestionOf } from './biography';
import { FOODS, lifeOf } from './livelihood';
import { mindsetOf, reflect } from './mythos';
import { thinkerOf } from './philosophy';
import { mindOf, spokenAge, type Mind, type MindBelief, type MindMemory, type ReasoningStyle, type Temperament } from './mind';

export interface ConversationFact { topic: string; claim: string; source: 'observed' | 'remembered' | 'heard' | 'interpretation'; cite?: string | undefined; personId?: string | undefined }
export interface Thread { kind: 'memory' | 'belief' | 'doubt' | 'food' | 'trade' | 'custom' | 'self' | 'person'; id?: string | undefined }
export interface ConversationMemory { asked: string; reply: string; fact?: ConversationFact | undefined; turns: number; recent: string[]; thread?: Thread | undefined }
export type SpeechAct = 'food' | 'proof' | 'cause' | 'detail' | 'repeat' | 'acknowledge' | 'agreement' | 'insult' | 'challenge' | 'threat' | 'farewell' | 'greeting' | 'thanks' | 'apology' | 'offer' | 'trade' | 'request' | 'curiosity' | 'confession' | 'joke' | 'contradict' | 'followup' | 'question' | 'comment' | 'nonsense';
const FIX: Record<string, string> = { sandwitch: 'sandwich', sammich: 'sandwich', samwich: 'sandwich', belive: 'believe', beleive: 'believe', rember: 'remember', remeber: 'remember', proove: 'prove', wierd: 'weird', costoms: 'customs', cusoms: 'customs', whut: 'what', specificaly: 'specifically', wat: 'what', yu: 'you' };
/** Classifies by the shape of the utterance, never by a topic list, so any sentence lands in one act. */
export function parseSpeech(text: string): { text: string; act: SpeechAct } {
  const normalized = reflect(text).normalized.replace(/\b[a-z]+\b/g, w => FIX[w] ?? w);
  const rules: [SpeechAct, RegExp][] = [
    ['repeat', /\b(you (already )?said (that|this)|repeat(ing)? yourself|same (thing|answer)|heard that|said that before)\b/],
    ['farewell', /^(bye|goodbye|farewell|see you|leave me alone|i('m| am) (leaving|going)|good ?night)\b/],
    ['threat', /\b(i('ll| will) (kill|hurt|hit|burn|beat|stab)|or else|watch your back|you('ll| will) regret)\b/],
    ['insult', /\b(shut up|dumb|stupid|idiot|fool|moron|outdated|worthless|boring|brain problems?|crazy|insane|ugly|liar|pathetic|useless)\b/],
    ['proof', /\b(prove|proof|evidence|are you sure|how do you know|how can you be sure)\b/],
    ['contradict', /\b(never happened|didn'?t happen|not true|don'?t believe (you|that|it)|impossible|lying|that'?s false)\b/],
    ['challenge', /\b(you'?re wrong|that'?s wrong|makes no sense|doesn'?t make sense|nonsense|ridiculous|silly|i disagree|why would anyone)\b/],
    ['trade', /\b(sell|buy|barter|trade|swap|exchange|how much (for|is)|price|pay you|coin)\b/],
    ['food', /\b(sandwich|bread|fish|food|meal|meat|grain)\b.*\?|\b(got|have|give|spare|want|hungry|can i eat|can you feed)\b.*\b(sandwich|bread|fish|food|meal|meat|grain)\b|\bi('?m| am) hungry\b/],
    ['curiosity', /\b(know you|get to know|about (yourself|you)|who are you|your (life|story|childhood|youth|family)|tell me about (you|your)|want to (know|hear|learn) (what|about|more|you|why|how))\b/],
    ['offer', /\b(i (can|will|could) help|let me help|i have .* for you|would you like|take this)\b/],
    ['request', /^(can|could|would|will) you\b|\b(please|i need you to|help me)\b/],
    ['apology', /\b(sorry|apologi[sz]e|my fault|forgive me)\b/],
    ['thanks', /\b(thanks|thank you|grateful|cheers)\b/],
    ['agreement', /^(yes|yeah|yep|true|agreed|i agree|exactly|makes sense|that makes sense|you'?re right|indeed)\b/],
    ['acknowledge', /^(ok|okay|oh|right|fine|hmm+|hm|i see|fair enough|alright|sure|mhm|cool|huh)[.!?\s]*$/],
    ['greeting', /^(hello|hi|hey|hiya|greetings|good (morning|day|evening|afternoon)|howdy|yo|excuse me|you there|listen)\b/],
    ['joke', /\b(haha|lol|lmao|joke|kidding|funny)\b/],
    ['confession', /^i (am|was|have|feel|lost|used to|never)\b|\bi('m| am) (lost|afraid|scared|tired|confused|sad|alone)\b|\bi (can'?t|don'?t) remember\b/],
    ['detail', /\b(specifically|exactly|tell me more|what happened next|what do you mean|go on|and then|then what)\b/],
    ['cause', /^(why|how did|how could|what caused|what made)\b/],
  ];
  const act = rules.find(([, re]) => re.test(normalized))?.[0];
  if (act) return { text: normalized, act };
  if (reflect(normalized).question || /^(who|what|where|when|which|how|is|are|do|does|did)\b/.test(normalized)) return { text: normalized, act: 'question' };
  return { text: normalized, act: normalized.split(/\s+/).length <= 2 ? 'nonsense' : 'comment' };
}
const name = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'a neighbour' : 'a neighbour';
const clean = (text: string) => text.replace(/[“”]/g, '').replace(/[.]+$/, '');
const lower = (text: string) => clean(text).replace(/^./, x => x.toLowerCase());
const firstPerson = (text: string) => text.replace(/^(Remembers|Learned|Was|Worked|Shared|Traded|Bartered|Hunted|Watched|Saw|Found|Lost)\b/, m => `I ${m.toLowerCase()}`).replace(/\btheir\b/g, 'my').replace(/\bthey\b/g, 'I');

/** Different standards of justification; tradition is never silently upgraded to observation. */
export function justificationOf(c: CharacterCard): string {
  switch (thinkerOf(c)) {
    case 'hume': return 'I want repeated observations, not a story everyone repeats';
    case 'kant': return 'I ask whether the rule could bind us all, including whoever makes it';
    case 'spinoza': return 'I look for the material causes before I assign blame';
    case 'james': return 'I test a belief by what changes when we act on it';
    case 'leibniz': return 'I compare the accounts and ask which explains more without contradicting the rest';
    default: return 'I ask what would disprove my own account before I challenge yours';
  }
}

/** A speech pedigree uses a recorded apprenticeship, not a randomly invented ancestor. */
export function speechPedigree(s: AmnesiacState, c: CharacterCard) {
  const b = biographyOf(s, c);
  return { origin: b.archive.find(e => e.kind === 'apprenticeship')?.text ?? '', standard: justificationOf(c), cadence: hash(c.id + ':voice') % 4 };
}

const TRADE_WORLD = (job: string) =>
  /net|fish|boat/.test(job) ? 'nets or the boats' : /smith|forge|iron/.test(job) ? 'iron or the forge' : /weav|spin|loom/.test(job) ? 'thread or the loom'
  : /wood|carp|join/.test(job) ? 'timber or the bench' : /provision|granar|store/.test(job) ? 'the stores' : /copy|scrib|clerk/.test(job) ? 'the records' : /mason|stone/.test(job) ? 'stone or the wall' : `the ${job}'s work`;

/** In-character reaction when meaning cannot be recovered: temperament × trade × bond, never an error. */
function bewildered(m: Mind, bond: number, asked: string): string[] {
  const world = TRADE_WORLD(m.trade), q = /\?$/.test(asked.trim());
  const by: Record<Temperament, string[]> = {
    patient: [`I've heard stranger talk, but not often. What are you really asking me?`, `You'll have to come at that another way. I'm a ${m.trade}; I think in ${world}.`],
    irritable: [`You talk in riddles, and I have work waiting. Say it plainly or let me get on.`, `If that has nothing to do with ${world}, I've no time for it.`],
    wary: [`Strange words usually hide a purpose. What are you after?`, `People here speak plainly. I'd like to know why you don't.`],
    warm: [`You've lost me, friend — but go on, try it again slower.`, `You have an odd way of putting things. Sit down and tell it to me plainly.`],
    curious: [`I don't follow — but I'd like to. Where did you hear talk like that?`, `Is that how they speak where you come from? Explain it to me.`],
    stoic: [`I don't understand you.`, `That means nothing to me. Ask something I can answer.`],
  };
  const lines = by[m.temperament];
  return bond < 0 ? [`Whatever game you're playing with words, I'm not playing it.`, ...lines] : lines;
}

function pickFresh(options: string[], recent: string[], turn: number): string {
  const fresh = options.filter(o => !recent.includes(o));
  return fresh.length ? fresh[0]! : options[turn % options.length]!;
}

export function answerDialogue(s: AmnesiacState, c: CharacterCard, asked: string, lore: string, previous?: ConversationMemory): { body: string; intent: string; memory: ConversationMemory } {
  const saved = [...(c.recollections ?? [])].reverse().find(r => r.withId === 'player' && r.conversation)?.conversation;
  const prior = previous ?? saved;
  const recent = prior?.recent ?? [], turn = prior?.turns ?? 0;
  const p0 = parseSpeech(asked), life = lifeOf(c), m = mindOf(s, c), bio = biographyOf(s, c);
  const bond = c.bonds?.['player'] ?? 0;
  const thread = prior?.thread;
  // Short wh-questions continue the topic already on the table instead of searching from zero.
  const short = p0.text.split(/\s+/).length <= 7;
  const followup = !!thread && short && (/^(who|what|where|when|why|how|and|then|did|was|were)\b/.test(p0.text) || /\b(the child|they|he|she|them|it|that)\b/.test(p0.text))
    && !['food', 'trade', 'insult', 'threat', 'greeting', 'farewell', 'proof', 'contradict', 'repeat', 'curiosity'].includes(p0.act);
  const p = { ...p0, act: followup ? 'followup' as SpeechAct : p0.act };
  let fact: ConversationFact | undefined = followup || ['proof', 'contradict', 'detail', 'repeat', 'cause', 'challenge'].includes(p.act) ? prior?.fact : undefined;
  let next: Thread | undefined = thread;
  let intent: string = p.act;
  const mem = (id?: string) => m.memories.find(x => x.id === id) ?? [...m.memories].sort((a, b) => b.weight - a.weight)[0];
  const tellMemory = (x: MindMemory, opener = true) => {
    const e = x.event.replace(/^(the stranger|they)\b/i, w => w);
    const clause = x.kind === 'childhood' ? `I remember ${e}` : x.kind === 'turning' ? `I was changed by ${e.replace(/\btheir\b/g, 'my').replace(/\bthey\b/g, 'I')}` : /^learned\b/i.test(e) ? `I ${e}` : firstPerson(e.replace(/^./, ch => ch.toUpperCase()));
    return opener ? `When I was ${spokenAge(x.ageAtEvent)}, ${clause.replace(/^I\b/, 'I')}` : clause;
  };
  const asMemory = (x: MindMemory) => { fact = { topic: 'memory', claim: x.kind === 'childhood' && c.memory ? c.memory.text : x.event, source: 'remembered', cite: c.memory?.citation.cite }; next = { kind: 'memory', id: x.id }; };
  const asBelief = (b: MindBelief) => { fact = { topic: 'belief', claim: b.statement, source: b.source === 'heard' ? 'heard' : 'interpretation' }; next = { kind: 'belief', id: b.id }; };
  const whyBelief = (b: MindBelief): string[] => {
    const sup = b.support.map(id => mem(id)).filter(Boolean) as MindMemory[];
    const ground = sup[0] ? tellMemory(sup[0]) : `I've watched it hold every season`;
    switch (m.style) {
      case 'traditionalist': return [`${m.teacher.replace(/^./, x => x.toUpperCase())} kept to it, and the ones before them did too. ${ground}. I owe them that much.`, `Because it was handed to me, and it held. ${ground}.`];
      case 'skeptic': return [`I hold it loosely. ${ground}. One episode is thin ground, and I know it.`, `Honestly? Habit, mostly — and ${ground.replace(/^When/, 'when')}. I'd drop it ${m.unless}.`];
      case 'pragmatist': return [`Because it works. ${ground}. The day it stops working, I'll stop believing it.`, `Look at what happens when people ignore it. ${ground}.`];
      case 'system': return [`Because it fits with everything else I hold — that ${m.beliefs.find(o => o !== b)?.statement ?? 'the work must be done right'}. Pull one thread and the rest goes.`, `${ground}. After that, the whole thing made sense together.`];
      case 'naturalist': return [`Look at the causes, not the blame. ${ground}. It happened because it had to.`, `${ground}. Once I saw why it happened, I stopped being angry at it.`];
      default: return [`Do I? ${ground}. But I keep asking ${m.questions[0]}, and nobody has answered me.`, `Because nobody has shown me otherwise — and I have asked. ${ground}.`];
    }
  };
  let options: string[] = [];
  const lq = lifeQuestionOf(p.text);
  const neighbour = s.characters.find(x => x.id !== c.id && x.communityId === c.communityId && p.text.includes(name(x).toLowerCase()));

  if (p.act === 'followup' && thread) {
    const sub = /\b(say|said|words|tell|told|speak)\b/.test(p.text) ? 'said' : /^who\b/.test(p.text) ? 'who' : /^when\b|how old/.test(p.text) ? 'when' : /^where\b/.test(p.text) ? 'where' : /^why\b|how come/.test(p.text) ? 'why' : 'next';
    if (thread.kind === 'memory') {
      const x = mem(thread.id)!; asMemory(x);
      options = sub === 'said' ? [`I don't hold the exact words. What I kept was the feeling of it — that ${x.interpretation}.`, `Not much, as I remember it. The silence after said more than the words did.`]
        : sub === 'who' ? [`I was ${spokenAge(x.ageAtEvent)}; I remember what happened better than the faces. Ask the older ones at ${s.world?.communities.find(g => g.id === c.communityId)?.name ?? 'the commons'}.`, `People you wouldn't know now. Most of them are gone.`]
        : sub === 'when' ? [`I was ${spokenAge(x.ageAtEvent)}. Year ${x.year}, if you count the way we count.`]
        : sub === 'where' ? [`Here, more or less. The place has changed more than I have.`]
        : sub === 'why' ? [`Why it happened, I can't tell you for certain. What I took from it is that ${x.interpretation}.`, `I've turned it over for years. My best answer: ${x.interpretation}.`]
        : (() => { const i = m.memories.indexOf(x), after = m.memories[i + 1]; if (after) { asMemory(after); return [`After that? ${tellMemory(after)}.`]; } return [`That's where it ends for me. Life went on.`]; })();
    } else if (thread.kind === 'belief') {
      const b = m.beliefs.find(o => o.id === thread.id) ?? m.beliefs[0]!; asBelief(b);
      options = sub === 'who' ? [b.source === 'heard' ? `I heard it told before I could judge it. Since then, I've made it my own.` : `Nobody. I came to it myself.`] : sub === 'why' || sub === 'next' ? whyBelief(b) : [`I'd change my mind ${m.unless}.`];
    } else if (thread.kind === 'doubt') options = [`Because nobody can show me otherwise. That's the trouble with old certainties.`, `I'd stop doubting ${m.unless}.`];
    else if (thread.kind === 'self') { const x = mem(); if (x) { asMemory(x); options = [`${tellMemory(x)}. That stayed with me.`]; } }
    else options = bewildered(m, bond, asked);
    intent = 'followup';
  } else if (lq) {
    intent = 'origin';
    const b = m.beliefs[0]!;
    if (lq === 'age') options = [`${spokenAge(m.age).replace(/^./, x => x.toUpperCase())}, by my reckoning.`];
    else if (lq === 'teacher') options = [`I learned the ${m.trade}'s work under ${m.teacher}.`];
    else if (lq === 'believe') { asBelief(b); options = [`I believe ${b.statement}.`, `That ${b.statement}. I'd stake a good deal on it.`]; }
    else if (lq === 'why') { asBelief(b); options = whyBelief(b); }
    else if (lq === 'convince') { asBelief(b); options = [`I'd change my mind ${m.unless}.`]; }
    else { const x = m.memories.find(y => y.kind === 'childhood') ?? mem(); if (x) { asMemory(x); options = [`${tellMemory(x)}. I still think about it.`, `${tellMemory(x)}. ${x.interpretation.replace(/^./, y => y.toUpperCase())} — that's what I took from it.`]; } }
  } else if (p.act === 'food') {
    const food = FOODS.find(f => (life.stores[f] ?? 0) > 0), sandwich = /sandwich/.test(p.text);
    options = [food ? `${sandwich ? 'No sandwich ready. ' : ''}I have ${life.stores[food]} measure${life.stores[food] === 1 ? '' : 's'} of ${food}. ${bond < 0 || (life.stores[food] ?? 0) < 2 ? 'I need it for my household; do you have something to trade?' : 'We can discuss sharing a portion; it is still in my store.'}` : `I have no food left in my stores. I cannot offer you ${sandwich ? 'a sandwich' : 'a meal'}; I need to find food myself.`];
    fact = { topic: 'food', claim: food ? `I have ${life.stores[food]} measures of ${food}` : 'My food stores are empty', source: 'observed' }; next = { kind: 'food' };
  } else if (p.act === 'trade') {
    const goods = p.text.match(/\b(?:sell|buy|trade|swap|barter|exchange)(?: you| me)?(?: some| a| an| the| your| my)? ([a-z]+)/)?.[1];
    const selling = /\b(sell you|i('?ll| will) sell|i have .* to (sell|trade)|want to sell|trade you)\b/.test(p.text);
    const hungry = FOODS.every(f => !(life.stores[f] ?? 0));
    const edible = goods && /^(garlic|onions?|bread|fish|grain|meat|eggs?|apples?|cheese|salt|berries|beans|roots?|food)$/.test(goods);
    const owned = [...(life.possessions ?? []), ...(s.items ?? []).filter(i => i.owner.kind === 'character' && i.owner.id === c.id).map(i => i.name)];
    options = selling
      ? hungry && edible ? [`${goods![0]!.toUpperCase() + goods!.slice(1)}? My stores are empty, so yes — I'm interested. I've no coin, but I could ${owned[0] ? `part with ${owned[0]}` : `mend something of yours`}.`]
        : edible ? [`${goods![0]!.toUpperCase() + goods!.slice(1)} keeps well enough, but my stores are covered. Try someone hungrier.`] : [`I'm a ${m.trade}, not a merchant. What would I do with ${goods ?? 'that'}?`, `I've no coin for ${goods ?? 'that'}. If you want to barter, offer work.`]
      : owned.length ? [`I have ${owned.join(', ')}. ${m.temperament === 'wary' ? 'Show me what you have first.' : 'What would you give for it?'}`] : [`I've nothing to sell beyond my ${m.trade}'s tools, and those I need.`];
    if (m.temperament === 'irritable' && !hungry) options = options.map(o => `${o} And be quick about it.`);
    fact = { topic: 'trade', claim: goods ?? 'trade', source: 'observed' }; next = { kind: 'trade' }; intent = 'belongings';
  } else if (p.act === 'curiosity') {
    const x = [...m.memories].sort((a, b) => b.weight - a.weight)[0];
    options = [`There's not much to know. I'm ${spokenAge(m.age)}, a ${m.trade}, and I've been ${m.concern.replace(/^to /, 'trying to ')}. ${x ? `${tellMemory(x)} — if you want to know me, start there.` : ''}`,
      `What do you want to know? I'll tell you this much: I believe ${m.beliefs[0]!.statement}, and I doubt ${m.doubts[0]}.`];
    if (x) asMemory(x); next = { kind: 'self' }; intent = 'origin';
    if (/\bwhat you know\b/.test(p.text)) { asBelief(m.beliefs[1] ?? m.beliefs[0]!); options = [`What I know? That ${(m.beliefs[1] ?? m.beliefs[0]!).statement}. I learned it the hard way.`, `I know the ${m.trade}'s work. Beyond that, I know that ${m.memories[0]?.interpretation ?? 'little is certain'}.`]; }
  } else if (p.act === 'insult' || p.act === 'challenge' || p.act === 'threat') {
    const b = m.beliefs.find(x => x.id === thread?.id) ?? m.beliefs[0]!;
    if (p.act === 'challenge') asBelief(b);
    const custom = /outdated|customs?/.test(p.text) && mindsetOf(s, c) ? mindsetOf(s, c)!.myth.practice : b.statement;
    const by: Record<ReasoningStyle, string> = {
      traditionalist: `My elders heard the same from people like you, and they kept to it anyway. ${custom.replace(/^./, x => x.toUpperCase())} — it outlasted every complaint.`,
      skeptic: `You may be right. But I'd still like to know why ${custom} survived so long if it serves no purpose.`,
      pragmatist: `You don't have to like it. Tell me what works better and I'll listen.`,
      system: `If you pull that out, tell me what holds up the rest.`,
      naturalist: `Calling it foolish doesn't change what causes it.`,
      questioner: `Then tell me — what would you put in its place, and why would that be better?`,
    };
    if (/outdated/.test(p.text)) by[m.style] = `Outdated? ${by[m.style]}`;
    const tone: Record<Temperament, string> = {
      patient: by[m.style], stoic: p.act === 'insult' && custom === b.statement ? `Say what you like. It changes nothing.` : by[m.style],
      warm: p.act === 'insult' ? `That's unkind. ${by[m.style]}` : by[m.style],
      irritable: p.act === 'insult' ? `Watch your mouth in my ${/net|fish/.test(m.trade) ? 'shed' : 'house'}.` : `${by[m.style]} And mind your tone.`,
      wary: `I'll remember you said that.`, curious: p.act === 'insult' ? `Why would you say that to someone you've just met?` : by[m.style],
    };
    options = p.act === 'threat' ? [m.temperament === 'irritable' || m.temperament === 'stoic' ? `Try it, and see who walks away.` : `I'll call the neighbours if you come a step closer.`]
      : /brain|crazy|insane|mad/.test(p.text) ? [m.temperament === 'irritable' ? `My head is clearer than your manners.` : `My mind's sound enough to mend what you can't. Why ask such a thing?`] : [tone[m.temperament], by[m.style]];
    if (bond < -1) options = [`Enough. I won't keep talking while you speak to me like that.`];
    intent = p.act === 'challenge' ? 'challenge' : 'insult';
  } else if (p.act === 'proof' || p.act === 'contradict') {
    const f = fact as ConversationFact | undefined;
    options = f ? [f.source === 'heard' ? `I heard it; I didn't see it. ${justificationOf(c)}.` : f.source === 'interpretation' ? `It's a rule people follow, not a proof. I'd change my mind ${m.unless}.` : f.source === 'remembered' ? `I was there, and I was ${spokenAge(mem(thread?.id)?.ageAtEvent ?? m.age)}. Memory bends, I know. But I don't remember it any other way.` : `I saw it myself. What you make of it is up to you.`]
      : (asBelief(m.beliefs[0]!), whyBelief(m.beliefs[0]!));
  } else if (p.act === 'repeat') options = [`You're right, I keep circling. Ask me something else — about ${m.doubts[0]}, maybe. That troubles me more.`];
  else if (p.act === 'detail' || p.act === 'cause') {
    const x = thread?.kind === 'memory' ? mem(thread.id) : undefined;
    options = x ? [`What I took from it is that ${x.interpretation}. More than that, I can't honestly say.`] : (asBelief(m.beliefs[0]!), whyBelief(m.beliefs[0]!));
  } else if (p.act === 'greeting') options = [`Hello. I was in the middle of my ${m.trade}'s work.`, m.temperament === 'wary' ? `Who's asking?` : m.temperament === 'warm' ? `Well met. Sit, if you like.` : `Yes? What is it?`];
  else if (p.act === 'farewell') options = [m.temperament === 'warm' ? `Go safely. Come back when you like.` : `Go on, then.`];
  else if (p.act === 'acknowledge') options = [`All right.`, `Mm.`];
  else if (p.act === 'agreement') options = [m.style === 'skeptic' || m.style === 'questioner' ? `Don't agree too quickly. I'm not sure of it myself.` : `Good. Not everyone sees it.`];
  else if (p.act === 'thanks') options = [`You're welcome.`];
  else if (p.act === 'apology') options = [`I hear you. Let us start again.`];
  else if (p.act === 'joke') options = [m.temperament === 'stoic' || m.temperament === 'irritable' ? `I don't see what's funny.` : `Ha. You'd fit in at the table, at least.`];
  else if (p.act === 'confession') options = [m.temperament === 'warm' || m.temperament === 'patient' ? `Many come here that way. You're not the first to wake without a past.` : `That's your trouble, not mine. But I'm listening.`];
  else if (p.act === 'offer') options = [`My concern is ${m.concern}. What are you offering to do?`];
  else if (p.act === 'request') options = [m.temperament === 'warm' ? `If I can, I will. What is it exactly?` : `Depends what it costs me. Ask it plainly.`];
  else if (neighbour) {
    const story = life.stories?.find(x => x.fromId === neighbour.id);
    const encounter = [...life.log].reverse().find(e => e.withId === neighbour.id) ?? [...(c.recollections ?? [])].reverse().find(e => e.withId === neighbour.id);
    options = [story ? `${name(neighbour)} told me ${lower(story.tenet)}. I ${story.held === 'believes' ? 'believed it' : story.held === 'doubts' ? 'doubted it' : 'believed part of it'}.` : encounter ? `${firstPerson(clean(encounter.text))}. That's how I know them.` : `I don't know ${name(neighbour)} well. Ask them yourself.`];
    if (story) fact = { topic: 'people', claim: story.tenet, source: 'heard', personId: neighbour.id };
    next = { kind: 'person', id: neighbour.id };
  } else if (/\b(remember|memories|past)\b/.test(p.text)) { const x = m.memories.find(y => y.kind === 'childhood') ?? mem(); if (x) { asMemory(x); options = [`${tellMemory(x)}.`, ...m.memories.filter(y => y !== x).slice(-2).map(y => `${tellMemory(y)}.`)]; } intent = 'origin'; }
  else if (/\b(eat|eating)\b.*\b(fun|pleasure|enjoy)\b/.test(p.text)) options = [`Eating for pleasure? ${life.food < 3 ? 'I am too short of food to treat it as amusement.' : `I can enjoy a meal, but ${m.concern} matters more to me.`}`];
  else if (/\b(customs?|myth|legend|stories|story|serpent|gods?|faith|belie[fv]|doubt)\b/.test(p.text)) {
    if (/doubt/.test(p.text)) { options = [`I doubt ${m.doubts[0]}.`, ...(m.doubts[1] ? [`And lately, ${m.doubts[1]}.`] : [])]; next = { kind: 'doubt' }; }
    else { const b = m.beliefs.find(x => x.id === 'b2') ?? m.beliefs[0]!; asBelief(b); options = [`Here we keep this: ${b.statement}. ${b.confidence < 0.5 ? 'I keep it, but I don\'t believe the story behind it.' : 'I hold to it.'}`, `${(whyBelief(b)[0])}`]; }
    intent = 'story';
  } else if (/\b(what do you need|do you need|what do you want|do you want|are you short|lacking)\b/.test(p.text)) { options = [FOODS.every(f => !(life.stores[f] ?? 0)) ? 'Food, plainly. Nothing is left in my stores.' : `What I want is ${m.concern}.`]; intent = 'need'; }
  else if (/\b(own|carry|possess|belongings|items)\b/.test(p.text)) { const owned = [...(life.possessions ?? []), ...(s.items ?? []).filter(i => i.owner.kind === 'character' && i.owner.id === c.id).map(i => i.name)]; options = [owned.length ? `I own ${owned.join(', ')}.` : `Nothing beyond my ${m.trade}'s tools.`]; intent = 'belongings'; }
  else if (/\b(work|taught|learn|craft|job|skill|teach|lesson)\b/.test(p.text)) { options = [lore, `I learned it under ${m.teacher}. ${lore}`]; fact = { topic: 'work', claim: lore, source: 'interpretation' }; intent = 'lore'; }
  else if (/\b(how are|feel|fare|tired)\b/.test(p.text)) { options = [`I am ${life.food < 1 ? 'hungry' : life.food < 3 ? 'getting by on little' : 'fed for now'}, and ${life.morale < 2 ? 'worn down' : 'still able to work'}.`]; intent = 'wellbeing'; }
  else if (p.act === 'question' && /\b(why|who|how)\b/.test(p.text) && /\b(people|town|village|we|you all|everyone|here)\b/.test(p.text)) { const b = m.beliefs[0]!; asBelief(b); options = whyBelief(b); intent = 'story'; }
  else { options = bewildered(m, bond, asked); intent = p.act === 'nonsense' ? 'comment' : p.act; fact = undefined; next = thread; }

  void bio;
  // Pressing a topic walks deeper into the mind instead of looping one line.
  if (['proof', 'contradict', 'detail', 'cause', 'followup', 'challenge'].includes(p.act)) options = [...options,
    `I'd change my mind ${m.unless}.`, `If I'm honest, I doubt ${m.doubts[0]}.`, `The question I can't settle is ${m.questions[0]}.`,
    ...m.memories.slice().reverse().map(x => `${tellMemory(x)}. That shaped how I see it.`), `I've given you everything I have on that. The rest is guessing.`];
  let body = clean(pickFresh(options.filter(Boolean), recent, turn));
  const planned = body;
  const cadence = speechPedigree(s, c).cadence;
  if (!['acknowledge', 'thanks', 'farewell'].includes(p.act)) {
    if (cadence === 1) body = body.replace(/\. ([A-Z])/, (_, n: string) => `; ${n.toLowerCase()}`);
    if (cadence === 3) body = body.replace(/^I don't /, 'I honestly don\'t ');
  }
  const memory: ConversationMemory = { asked, reply: body, fact, turns: turn + 1, recent: [...recent, planned, body].slice(-24), thread: next };
  return { body: `“${/[.!?]$/.test(body) ? body : body + '.'}”`, intent, memory };
}
