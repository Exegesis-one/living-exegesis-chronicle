// Contradict and player-specific learning. Pure and deterministic; the scoring reuses
// judgeArguments so a player's challenge is weighed by the same reasons as a dispute, while tone
// adjusts only the player's side so NPC-vs-NPC arbitration is untouched.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { argueCase, judgeArguments, stanceOf, webOf, type Argument, type BeliefNode, type GroundKind, type Verdict } from './belief-web';
import { mindOf } from './mind';
import { freshLearning, learnConversation, type ConversationForm, type ConversationLearning, type ConversationOutcome } from './conversation-learning';

export const GROUND_OPTIONS: { kind: GroundKind; label: string; defaultText: string }[] = [
  { kind: 'witnessed', label: 'I saw otherwise', defaultText: 'I have seen it go otherwise with my own eyes' },
  { kind: 'craft', label: 'The work shows otherwise', defaultText: 'the work itself shows otherwise when it is done' },
  { kind: 'heard', label: 'Others say otherwise', defaultText: 'others here tell it differently' },
];
export type ToneOption = 'blunt' | 'plain' | 'precise';
export const TONE_OPTIONS: { id: ToneOption; label: string; lead: string }[] = [
  { id: 'blunt', label: "You're wrong", lead: "You're wrong." },
  { id: 'plain', label: 'Actually…', lead: 'Actually,' },
  { id: 'precise', label: 'To be more precise…', lead: 'To be more precise,' },
];

/** The belief most open to challenge right now: outer, uncertain beliefs before inner ones; never logic itself. */
export function contestableNow(s: AmnesiacState, c: CharacterCard): BeliefNode | undefined {
  const rank = { periphery: 0, middle: 1, inner: 2, core: 9 } as const;
  return webOf(s, c).nodes.filter(n => n.layer !== 'core')
    .sort((a, b) => rank[a.layer] - rank[b.layer] || a.confidence - b.confidence || a.id.localeCompare(b.id))[0];
}

export interface ContestResult { winner: 'npc' | 'player' | 'neither'; said: string; verdict: Verdict; claim: string; touchy: boolean }
export function contestBelief(s: AmnesiacState, c: CharacterCard, node: BeliefNode, groundKind?: GroundKind, groundText?: string, tone?: ToneOption): ContestResult {
  const npcArg = argueCase(s, c, node.claim);
  const lead = TONE_OPTIONS.find(t => t.id === tone)?.lead;
  const base = groundText?.trim() || GROUND_OPTIONS.find(g => g.kind === groundKind)?.defaultText || "I don't believe it";
  const text = lead ? `${lead} ${base}` : base;
  const playerArg: Argument = { speakerId: 'player', claim: text, ground: groundKind ? { kind: groundKind, text } : undefined,
    grounded: !!groundKind, selfContradicts: false, bluster: !groundKind, line: text };
  const verdict = judgeArguments(s, undefined, npcArg, playerArg);
  const temperament = mindOf(s, c).temperament, stance = stanceOf(c);
  const touchy = temperament === 'irritable' || temperament === 'wary' || stance === 'strongman';
  const toneDelta = tone === 'blunt' ? (touchy ? -1.5 : -0.4) : tone === 'precise' ? (stance === 'strongman' ? 0 : 0.5) : 0;
  const npcScore = verdict.scores[0] ?? 0, playerScore = (verdict.scores[1] ?? 0) + toneDelta;
  const winner: ContestResult['winner'] = Math.abs(npcScore - playerScore) < 0.75 ? 'neither' : npcScore > playerScore ? 'npc' : 'player';
  const said = winner === 'player'
    ? `You may be right — I held that ${node.claim}, but what you say outweighs it. I'll sit with that.`
    : winner === 'npc'
    ? `No. ${npcArg.line}${playerArg.bluster ? ` You've given me no reason, only a say-so.` : ''}${tone === 'blunt' && touchy ? ` And mind how you say it to me.` : ''}`
    : `Neither of us has shown enough to settle it. I'll keep what I hold until I see better.`;
  return { winner, said, verdict, claim: node.claim, touchy };
}

// ---------- What was asked, not how it was answered ----------
const STOP = new Set("i me my you your we us our a an the to of and or but is are was were be been am do does did have has had any some it this that there here with for on in at by from what who where when why how about tell me please can could would will should again so then really just what's that's it's".split(' '));
/** A stable key for the question's topic, so asking the same thing twice is noticed even though replies vary. */
export function questionTopicOf(asked: string): string {
  const t = asked.toLowerCase();
  if (/\b(work|trade|job|craft|do for a living)\b/.test(t)) return 'topic:work';
  if (/\b(remember|childhood|past|grew up|mother|father)\b/.test(t)) return 'topic:memory';
  if (/\b(believe|faith|god|gods|creed|myth)\b/.test(t)) return 'topic:belief';
  if (/\b(who are you|your name|yourself)\b/.test(t)) return 'topic:identity';
  if (/\b(come with|join me|recruit|follow me)\b/.test(t)) return 'topic:recruit';
  const words = [...new Set((t.match(/[a-z']+/g) ?? []).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.replace(/s$/, '')))].sort();
  return words.length ? `words:${words.slice(0, 4).join(' ')}` : `raw:${t.replace(/[^a-z]/g, '')}`;
}

/** Player-specific learning: village proportions rescaled small, so the player's turns can actually move it. */
export function initialPlayerLearning(village?: ConversationLearning): ConversationLearning {
  if (!village) return freshLearning();
  const total = Object.values(village.forms).reduce((a, b) => a + b, 0) || 1;
  const forms = Object.fromEntries(Object.entries(village.forms).map(([k, v]) => [k, Math.max(0.1, (v / total) * 7)])) as Record<ConversationForm, number>;
  return { forms, openness: 0.5 + Math.min(0.15, Math.max(0, village.openness - 0.5) * 0.35), repairs: 0, useful: 0 };
}
export function learnFromPlayer(c: CharacterCard, village: ConversationLearning | undefined, form: ConversationForm, outcome: ConversationOutcome): CharacterCard {
  const base = c.playerLearning ?? initialPlayerLearning(village);
  const aptitude = Math.min(1, Math.max(0, (c.capacities?.plasticity ?? 50) / 100));
  return { ...c, playerLearning: learnConversation(base, form, outcome, aptitude).learning };
}
