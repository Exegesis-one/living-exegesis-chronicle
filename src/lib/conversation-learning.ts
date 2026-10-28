// Browser-safe conversational pedagogy. Books supply reasons, not invented world evidence.
import type { CharacterCard } from './amnesiac';
import { precedentFor, type Precedent } from './corpus-reasoning';

export const FORMS = ['inquire', 'explain', 'repair', 'boundary'] as const;
export type ConversationForm = typeof FORMS[number];
export interface ConversationLearning {
  forms: Record<ConversationForm, number>;
  openness: number;
  repairs: number;
  useful: number;
}
export const freshLearning = (): ConversationLearning => ({ forms: { inquire: 2, explain: 2, repair: 2, boundary: 1 }, openness: 0.5, repairs: 0, useful: 0 });
export const preferredForm = (learning: ConversationLearning): ConversationForm =>
  FORMS.reduce((a, b) => learning.forms[b] > learning.forms[a] ? b : a, FORMS[0]);

export interface ConversationOutcome { turns: number; grounded: number; reciprocal: number; repairs: number; repetition: number; hostile: boolean }
/** Mere duration is not success: a useful exchange must contribute grounded meaning. */
export function conversationUtility(x: ConversationOutcome): number {
  return x.hostile ? -3 : x.grounded * 2 + x.reciprocal + x.repairs * 2 - x.repetition * 3;
}
export function learnConversation(learning: ConversationLearning, form: ConversationForm, outcome: ConversationOutcome, aptitude: number): { learning: ConversationLearning; reward: number } {
  const utility = conversationUtility(outcome);
  const reward = utility > 0 ? outcome.turns * (1 + aptitude * 1.5) : -1;
  return { reward, learning: {
    forms: { ...learning.forms, [form]: Math.max(0.1, learning.forms[form] + reward) },
    openness: Math.max(0.1, Math.min(0.95, learning.openness + (utility > 0 ? 0.025 * (1 + aptitude) : -0.01))),
    repairs: learning.repairs + outcome.repairs,
    useful: learning.useful + (utility > 0 ? 1 : 0),
  } };
}

export interface ConversationExemplar { concern: string; question: string; followups: string[]; reading: Precedent }
/** Shared moves, differently interpreted by each book heritage, with real source coordinates. */
export function exemplarFor(c: CharacterCard, index: number): ConversationExemplar {
  const concerns = ['memory', 'fairness', 'work'];
  const concern = concerns[index % concerns.length] ?? 'memory';
  const question = concern === 'memory' ? 'What do you remember?' : concern === 'fairness' ? 'What do you believe about justice?' : 'What have you learned from your work?';
  return { concern, question, followups: ['Why do you say that?', 'What would change your mind?'], reading: precedentFor(c, concern) };
}

// A real A:B::C:D comparison grounded in the speaker's own craft; kept local to avoid an import cycle.
const ANALOGY_VEHICLE: [RegExp, string][] = [
  [/net|fish|boat|harbour/, 'A net mender reads the knots before trusting the catch'],
  [/smith|forge|iron/, 'A smith reads the colour of the iron before trusting the temper'],
  [/weav|spin|loom/, 'A weaver reads the thread before trusting the cloth'],
  [/wood|carp|join|cooper/, 'A carpenter reads the grain before trusting the joint'],
  [/mason|stone|quarr/, 'A mason reads the face of the stone before trusting the wall'],
  [/bak|mill/, 'A baker reads the dough before trusting the loaf'],
  [/herd|shep/, 'A herder reads the flock before trusting the count'],
  [/forag|gather/, 'A forager reads the leaf before trusting the root'],
  [/clay|potter/, 'A potter reads the clay before trusting the firing'],
  [/tann|leather|hide/, 'A tanner reads the hide before trusting the leather'],
];
export function analogyFor(c: CharacterCard): string {
  const trade = (c.entries.find(e => e.field === 'Occupation')?.value ?? '').toLowerCase();
  return ANALOGY_VEHICLE.find(([re]) => re.test(trade))?.[1] ?? 'Any hand reads the material before trusting the made thing';
}

/** Learned repairs preserve uncertainty instead of giving a dictionary recital or occupational veto. */
export function cooperativeRepair(c: CharacterCard, subject: string | undefined, form: ConversationForm): string {
  const reading = precedentFor(c, subject ?? 'understanding');
  if (form === 'explain') return `${subject ? `I have not settled what I think about ${subject}. ${analogyFor(c)}; so I would read ${subject} before I trust what is said of it.` : 'I may have misunderstood.'} ${reading.maxim} What have you found yourself?`;
  if (form === 'boundary') return `I cannot claim to know ${subject ?? 'that'} well. Tell me what you have seen, and I can weigh it without pretending.`;
  return `${subject ? `I know something of ${subject}, but I may be taking your question the wrong way.` : 'Let me try to understand before I disagree.'} Are you asking what I believe, what I have seen, or what I would do?`;
}