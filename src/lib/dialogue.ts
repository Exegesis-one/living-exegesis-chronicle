// Offline conversation planning: select a relevant fact first, then realise one speech act.
// No language model, arbitrary noun analogy, or invented historical witness.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { biographyOf, lifeAnswer, lifeQuestionOf } from './biography';
import { creedOf, DRIVE_LABEL, FOODS, lifeOf } from './livelihood';
import { mindsetOf, reflect } from './mythos';
import { thinkerOf } from './philosophy';

export interface ConversationFact { topic: string; claim: string; source: 'observed' | 'remembered' | 'heard' | 'interpretation'; cite?: string | undefined; personId?: string | undefined }
export interface ConversationMemory { asked: string; reply: string; fact?: ConversationFact | undefined; turns: number; recent: string[] }
export type SpeechAct = 'food' | 'proof' | 'cause' | 'detail' | 'repeat' | 'acknowledge' | 'insult' | 'farewell' | 'greeting' | 'thanks' | 'apology' | 'offer' | 'contradict' | 'question' | 'comment';
const FIX: Record<string, string> = { sandwitch: 'sandwich', sammich: 'sandwich', samwich: 'sandwich', belive: 'believe', beleive: 'believe', rember: 'remember', remeber: 'remember', proove: 'prove', wierd: 'weird', costoms: 'customs', cusoms: 'customs', whut: 'what', specificaly: 'specifically' };
export function parseSpeech(text: string): { text: string; act: SpeechAct } {
  const normalized = reflect(text).normalized.replace(/\b[a-z]+\b/g, w => FIX[w] ?? w);
  const rules: [SpeechAct, RegExp][] = [
    ['repeat', /\b(you (already )?said (that|this)|repeat(ing)? yourself|same (thing|answer)|heard that|said that before)\b/],
    ['farewell', /^(bye|goodbye|farewell|see you|leave me alone)\b/],
    ['insult', /\b(shut|dumb|stupid|idiot|outdated|worthless|boring)\b/],
    ['proof', /\b(prove|proof|evidence|are you sure|how do you know)\b/],
    ['contradict', /\b(never happened|didn't happen|not true|don't believe|impossible|lie|lying|false)\b/],
    ['food', /\b(sandwich|bread|fish|food|meal|meat|grain)\b.*\?|\b(got|have|give|spare|want|hungry|can i eat|can you feed)\b.*\b(sandwich|bread|fish|food|meal|meat|grain)\b|\bi('?m| am) hungry\b/],
    ['offer', /\b(i (can|will|could) help|let me help|i have .* for you|would you like)\b/],
    ['apology', /\b(sorry|apologi[sz]e|my fault)\b/],
    ['thanks', /\b(thanks|thank you|grateful)\b/],
    ['acknowledge', /^(ok|okay|oh|right|fine|hmm|hm|i see|fair enough)[.!?\s]*$/],
    ['greeting', /^(hello|hi|hey|greetings)[.!?\s]*$/],
    ['detail', /\b(specifically|exactly|tell me more|what happened next|what do you mean|go on)\b/],
    ['cause', /^(why|how did|how could|what caused|what made)\b/],
  ];
  return { text: normalized, act: rules.find(([, re]) => re.test(normalized))?.[0] ?? (reflect(normalized).question ? 'question' : 'comment') };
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

export function answerDialogue(s: AmnesiacState, c: CharacterCard, asked: string, lore: string, previous?: ConversationMemory): { body: string; intent: string; memory: ConversationMemory } {
  const saved = [...(c.recollections ?? [])].reverse().find(r => r.withId === 'player' && r.conversation)?.conversation;
  const prior = previous ?? saved;
  const p = parseSpeech(asked), life = lifeOf(c), bio = biographyOf(s, c), mind = mindsetOf(s, c);
  const job = [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? 'neighbour';
  const facts: ConversationFact[] = [];
  if (c.memory) facts.push({ topic: 'memory', claim: c.memory.text, source: 'remembered', cite: c.memory.citation.cite });
  for (const e of [...life.log].reverse().filter(e => e.kind !== 'tale')) facts.push({ topic: e.kind === 'environment' ? 'land' : 'work', claim: e.text, source: 'observed', personId: e.withId });
  for (const story of life.stories ?? []) facts.push({ topic: 'story', claim: story.tenet, source: 'heard', personId: story.fromId });
  const creed = creedOf(c);
  if (mind) facts.push({ topic: 'customs', claim: mind.myth.practice, source: 'interpretation' }, { topic: 'myth', claim: mind.claim, source: 'heard' });
  const words = p.text.match(/[a-z]+/g) ?? [];
  const ignored = new Set('what why how you your that this there said about know think very some make makes'.split(' '));
  const candidates = facts.map(f => ({ f, score: words.filter(w => w.length > 3 && !ignored.has(w) && f.claim.toLowerCase().includes(w)).length }));
  const matched = candidates.sort((a, b) => b.score - a.score)[0];
  const follows = ['proof', 'contradict', 'detail', 'repeat'].includes(p.act) || p.act === 'cause' || /\b(that|it|those|this)\b/.test(p.text);
  let fact = matched && matched.score > 0 ? matched.f : follows ? prior?.fact : undefined;
  let body = '', intent: string = p.act;
  const lq = lifeQuestionOf(p.text);
  const neighbour = s.characters.find(x => x.id !== c.id && x.communityId === c.communityId && p.text.includes(name(x).toLowerCase()));
  const evidence = (f: ConversationFact) => f.source === 'heard' ? `I heard the account${f.personId ? ` from ${name(s.characters.find(x => x.id === f.personId))}` : 'told locally'}; I did not witness it. ${justificationOf(c)}.`
    : f.source === 'interpretation' ? `That is a rule people follow, not proof of what caused it. ${justificationOf(c)}.`
    : f.source === 'remembered' ? `I remember ${lower(f.claim)}. Memory can be wrong; I have no independent record of that episode. ${justificationOf(c)}.`
    : `${firstPerson(clean(f.claim))}. That is the observation I can offer, not proof of everything people infer from it.`;
  if (lq) { body = clean(lifeAnswer(s, c, lq)); intent = 'origin'; fact = { topic: lq, claim: lq === 'believe' ? bio.belief : body, source: lq === 'believe' ? 'interpretation' : 'remembered' }; }
  else if (p.act === 'food') {
    const food = FOODS.find(f => (life.stores[f] ?? 0) > 0);
    const sandwich = /sandwich/.test(p.text);
    body = food ? `${sandwich ? 'No sandwich ready. ' : ''}I have ${life.stores[food]} measure${life.stores[food] === 1 ? '' : 's'} of ${food}. ${(c.bonds?.['player'] ?? 0) < 0 || (life.stores[food] ?? 0) < 2 ? 'I need it for my household; do you have something to trade?' : 'We can discuss sharing a portion; it is still in my store.'}` : `I have no food left in my stores. I cannot offer you ${sandwich ? 'a sandwich' : 'a meal'}; I need to find food myself.`;
    fact = { topic: 'food', claim: food ? `I have ${life.stores[food]} measures of ${food}` : 'My food stores are empty', source: 'observed' };
  } else if (p.act === 'insult') { body = /outdated/.test(p.text) && mind ? `You call our customs outdated. Which rule would you change — ${mind.myth.practice}, or something else?` : (c.bonds?.['player'] ?? 0) < 0 ? 'Enough. I will not keep talking while you insult me.' : 'You can disagree with me without insulting me. What, specifically, do you object to?'; }
  else if (p.act === 'farewell') body = 'Go safely. We can leave this here.';
  else if (p.act === 'acknowledge') body = 'All right.';
  else if (p.act === 'thanks') body = 'You are welcome.';
  else if (p.act === 'apology') body = 'I hear you. Let us start again.';
  else if (p.act === 'greeting') body = `Hello. I was in the middle of my ${job}'s work.`;
  else if (p.act === 'offer') body = `My priority is ${DRIVE_LABEL[life.drive].replace(/their/g, 'my')}. What are you offering to do?`;
  else if (p.act === 'repeat') body = fact ? `You are right; I repeated myself. My claim was ${lower(fact.claim)}. ${evidence(fact)}` : 'You are right. I have not given you a useful answer. Which part should we examine?';
  else if (p.act === 'proof' || p.act === 'contradict') body = fact ? evidence(fact) : 'Which claim do you want me to support? I do not want to defend something neither of us has said.';
  else if (/\b(why does this matter|why does that matter|matter to you|who would lose)\b/.test(p.text)) {
    body = `My stake is ${DRIVE_LABEL[life.drive].replace(/their/g, 'my')}. ${justificationOf(c)}. Tell me the proposed change and I can say who I expect it to hurt.`;
    fact = { topic: 'motive', claim: DRIVE_LABEL[life.drive].replace(/their/g, 'my'), source: 'interpretation' };
  }
  else if (p.act === 'detail' || p.act === 'cause') {
    const event = facts.find(f => f.source === 'observed' && f !== fact && (!fact || f.topic === fact.topic));
    body = fact ? p.act === 'cause' ? `You want the cause behind “${lower(fact.claim)}”. ${fact.source === 'heard' || fact.source === 'remembered' ? 'I do not know the mechanism. Having an account of it is not the same as knowing its cause.' : 'I saw the result, but the record I have does not establish its cause.'}` : event ? `${firstPerson(clean(event.claim))}. That is another event I can place beside the account, not evidence that the two have the same cause.` : `The detail I have is ${lower(fact.claim)}. I cannot supply names or circumstances that I never recorded.` : 'What are you asking me to explain? Name the event or the rule, and I will tell you what I actually know.';
  } else if (neighbour) {
    const story = life.stories?.find(x => x.fromId === neighbour.id);
    const encounter = [...life.log].reverse().find(e => e.withId === neighbour.id) ?? [...(c.recollections ?? [])].reverse().find(e => e.withId === neighbour.id);
    body = story ? `${name(neighbour)} told me ${lower(story.tenet)}. I ${story.held === 'believes' ? 'accepted that account' : story.held === 'doubts' ? 'doubted that account' : 'accepted only part of it'}; that tells you what I heard, not everything they believe about me.` : encounter ? `${firstPerson(clean(encounter.text))}. I know them from that exchange, but I cannot read their mind.` : `I do not have a remembered conversation with ${name(neighbour)} about that. You would need to ask them.`;
    fact = story ? { topic: 'people', claim: story.tenet, source: 'heard', personId: neighbour.id } : undefined;
  } else if (/\b(remember|memories|past)\b/.test(p.text)) { fact = facts.find(f => f.topic === 'memory'); body = fact ? `I remember ${lower(fact.claim)}.` : clean(lifeAnswer(s, c, 'happened')); intent = 'origin'; }
  else if (/\b(eat|eating)\b.*\b(fun|pleasure|enjoy)\b/.test(p.text)) body = `Eating for pleasure? ${life.food < 3 ? 'I am too short of food to treat it as amusement.' : `I can enjoy a meal, but ${DRIVE_LABEL[life.drive].replace(/their/g, 'my')} matters more to me.`}`;
  else if (/\b(customs?|myth|legend|stories|story|serpent|gods?|faith|belie[fv])\b/.test(p.text)) {
    fact = fact ?? (creed ? { topic: 'belief', claim: creed.tenet, source: 'heard', personId: creed.fromId } : facts.find(f => f.topic === 'myth'));
    body = fact ? `${fact.source === 'interpretation' ? 'The rule here is' : 'The account I know says'} ${lower(fact.claim)}. ${mind?.stance === 'doubter' ? 'I do not take the telling as fact.' : mind?.stance === 'figurative' ? 'I read it as an explanation people live by, not a literal report.' : mind?.stance === 'practical' ? 'I care more about the consequences of following it than its literal truth.' : justificationOf(c) + '.'}` : `My judgement is this: ${bio.belief}.`;
    intent = 'story';
  } else if (/\b(need|lack|want|short|help|missing)\b/.test(p.text)) { body = FOODS.every(f => !(life.stores[f] ?? 0)) ? 'Food, plainly. Nothing is left in my stores.' : `What I want is ${DRIVE_LABEL[life.drive].replace(/their/g, 'my')}.`; intent = 'need'; }
  else if (/\b(own|carry|possess|belongings|items|trade|sell|barter)\b/.test(p.text)) { const owned = [...(life.possessions ?? []), ...(s.items ?? []).filter(i => i.owner.kind === 'character' && i.owner.id === c.id).map(i => i.name)]; body = owned.length ? `I own ${owned.join(', ')}. Ask about a particular thing if you want to trade.` : `I have no named possessions recorded beyond my ${job}'s tools.`; intent = 'belongings'; }
  else if (/\b(work|taught|learn|craft|job|skill|teach|lesson|know)\b/.test(p.text)) { body = lore; fact = { topic: 'work', claim: lore, source: 'interpretation' }; intent = 'lore'; }
  else if (/\b(how are|feel|fare|hungry|tired)\b/.test(p.text)) { body = `I am ${life.food < 1 ? 'hungry' : life.food < 3 ? 'getting by on little' : 'fed for now'}, and ${life.morale < 2 ? 'worn down' : 'still able to work'}.`; intent = 'wellbeing'; }
  else if (fact) body = p.act === 'comment' ? `You are questioning ${lower(fact.claim)}. ${evidence(fact)}` : evidence(fact);
  else if (/\b(space|alien|moon|future)\b/.test(p.text)) body = 'I have no experience of that. Are you describing somewhere you have been, or a story?';
  else body = `I do not know what you mean by “${asked.trim().replace(/[“”]/g, '').slice(0, 160)}”. Are you asking about something here, or telling me about something elsewhere?`;
  body = clean(body);
  // Do not fabricate another fact to avoid repetition: acknowledge the epistemic limit instead.
  if (prior?.recent.includes(body)) {
    const boundaries = [
      `I cannot establish a cause from a repeated account. ${justificationOf(c)}.`,
      `My reason for holding the view is personal: ${bio.because}. That is not independent confirmation.`,
      `What would change my mind? ${bio.unless.replace(/^if /, 'If ')}.`,
      `I learned my work this way: ${lower(bio.archive.find(e => e.kind === 'apprenticeship')?.text ?? 'by watching')}. That experience has limits.`,
      `My immediate concern is ${DRIVE_LABEL[life.drive].replace(/their/g, 'my')}; a wish is not evidence either.`,
      `We could ask another witness or inspect a record. Without either, I would only be guessing.`,
    ];
    body = boundaries.find(b => !prior.recent.includes(b)) ?? `After ${prior.turns} exchanges, I still have no additional evidence. I will leave that question open.`;
  }
  const planned = body;
  const cadence = speechPedigree(s, c).cadence;
  if (!['acknowledge', 'thanks', 'farewell'].includes(p.act) && !prior?.recent.includes(body)) {
    if (cadence === 1) body = body.replace(/\. ([A-Z])/, (_, next: string) => `; ${next.toLowerCase()}`);
    if (cadence === 2) body = body.replace(/^I remember /, 'What stays with me is ');
    if (cadence === 3) body = body.replace(/^I do not know /, 'I cannot honestly say I know ');
  }
  const memory: ConversationMemory = { asked, reply: body, fact, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), planned, body].slice(-24) };
  return { body: `“${/[.!?]$/.test(body) ? body : body + '.'}”`, intent, memory };
}
