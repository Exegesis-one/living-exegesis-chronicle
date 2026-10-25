// Hermeneutical reasoning: a character answers from their own claim chain —
// source passage → lens passes → living claim — never from a stock evasion.
// Pure and deterministic; the chain is inspectable, so every answer can be traced.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { characterReading, interpretiveFrame, type RecursiveReading } from './recursive-reading';
import { addressKey } from './community-text';
import { mindOf, type Mind, type MindBelief } from './mind';

export interface Proposition {
  id: string;
  claim: string;          // the living claim, in the community's current words
  ground: string;         // what the character would point to if pressed
  cite?: string | undefined; // source coordinate — immutable origin of the claim
  depth: number;          // how many lens passes produced it
  kind: 'principle' | 'obligation' | 'myth' | 'belief';
}

const STOP = new Set('the and that this their there shall would could should with from have were been which whom unto hath doth thou thee they them your into upon about every very more some what when then than only also such these those who why how what where gave give right decide'.split(' '));
const words = (s: string) => (s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(w => !STOP.has(w));

/** The full chain of living claims a character can reason from, deepest first. */
export function claimChain(s: AmnesiacState, c: CharacterCard): Proposition[] {
  const out: Proposition[] = [];
  const r: RecursiveReading | undefined = characterReading(s, c);
  if (r) {
    const cite = r.sourceAddress ? `${r.sourceAddress.bookId} ${r.sourceAddress.page}:${r.sourceAddress.paragraph}` : undefined;
    const o = r.finalOutput;
    o.mythicAccretions.forEach((claim, i) => out.push({ id: `myth${i}`, claim, ground: `the oldest telling of ${o.keywords[0] ?? 'the passage'}`, cite, depth: r.depth, kind: 'myth' }));
    o.obligations.forEach((claim, i) => out.push({ id: `obl${i}`, claim, ground: o.principles[0] ?? interpretiveFrame(o), cite, depth: r.depth, kind: 'obligation' }));
    o.principles.forEach((claim, i) => out.push({ id: `prin${i}`, claim, ground: o.relationships[0] ?? `the passage at ${cite ?? 'the source'}`, cite, depth: r.depth, kind: 'principle' }));
  }
  const m = mindOf(s, c);
  m.beliefs.forEach((b: MindBelief) => out.push({ id: b.id, claim: b.statement, ground: b.support[0] ?? 'lived experience', cite: c.memory?.citation.cite, depth: 1, kind: 'belief' }));
  return out;
}

/** True when the question contests authority, right, or obligation — the hermeneutical core. */
export const contestsAuthority = (text: string) =>
  /\b(who gave|what gives|right to|who decides|why should|owe|owed|ought|allowed|forbid|permit|authority|rule us|in charge|command)\b/.test(text.toLowerCase());

/** Score a proposition against a question by shared content words. */
const score = (q: string[], p: Proposition) => {
  const pw = new Set([...words(p.claim), ...words(p.ground)]);
  return q.reduce((n, w) => n + (pw.has(w) ? 1 : 0), 0);
};

/** Voice a claim through the character's reasoning style, with its ground attached. */
function voice(m: Mind, p: Proposition, pressed: boolean): string {
  const claim = p.claim.replace(/\.$/, '');
  const ground = p.ground.replace(/\.$/, '');
  switch (m.style) {
    case 'traditionalist': return pressed ? `It comes down to this: ${ground}. The ones before me kept to it, and I will not be the one to let it go.` : `By our telling, ${claim.charAt(0).toLowerCase() + claim.slice(1)}. That is what was handed to me, and it has held.`;
    case 'skeptic': return pressed ? `My only ground is ${ground.charAt(0).toLowerCase() + ground.slice(1)}. Thin, I know — but it is what I have seen.` : `I hold it loosely, but as I read it, ${claim.charAt(0).toLowerCase() + claim.slice(1)}.`;
    case 'pragmatist': return pressed ? `Because it works: ${ground.charAt(0).toLowerCase() + ground.slice(1)}. The day it fails, I will say so.` : `The way I see it, ${claim.charAt(0).toLowerCase() + claim.slice(1)}. It is what works.`;
    case 'system': return pressed ? `Pull at it and you reach ${ground.charAt(0).toLowerCase() + ground.slice(1)}. It all hangs together.` : `It follows from what we keep: ${claim.charAt(0).toLowerCase() + claim.slice(1)}.`;
    case 'naturalist': return pressed ? `Look to the cause, not the blame: ${ground.charAt(0).toLowerCase() + ground.slice(1)}.` : `As the land teaches it, ${claim.charAt(0).toLowerCase() + claim.slice(1)}.`;
    default: return pressed ? `My best answer is ${ground.charAt(0).toLowerCase() + ground.slice(1)} — but I keep asking it myself.` : `I have turned this over: ${claim.charAt(0).toLowerCase() + claim.slice(1)}.`;
  }
}

/**
 * Answer a question from the character's own claim chain.
 * Returns undefined when nothing in the chain touches the question — the caller falls through.
 */
export function reasonAbout(s: AmnesiacState, c: CharacterCard, question: string): { body: string; prop: Proposition } | undefined {
  const chain = claimChain(s, c);
  if (!chain.length) return undefined;
  const qw = words(question);
  const authority = contestsAuthority(question);
  let best: Proposition | undefined, bestScore = 0;
  for (const p of chain) {
    let sc = score(qw, p);
    if (authority && (p.kind === 'obligation' || p.kind === 'principle')) sc += 2; // authority questions engage duties first
    if (sc > bestScore) { best = p; bestScore = sc; }
  }
  // An authority challenge always engages the strongest duty or principle, even without word overlap.
  if (!best && authority) best = chain.find(p => p.kind === 'obligation') ?? chain.find(p => p.kind === 'principle') ?? chain[0];
  if (!best || (bestScore < 1 && !authority)) return undefined;
  const m = mindOf(s, c);
  const cite = best.cite ? ` So it is kept at ${best.cite}.` : '';
  return { body: `${voice(m, best, false)}${cite}`, prop: best };
}

/** Pressed for grounds, go one step deeper down the same chain link. */
export function pressedGround(s: AmnesiacState, c: CharacterCard, prop: Proposition): string {
  const m = mindOf(s, c);
  const r = characterReading(s, c);
  const frame = r ? interpretiveFrame(r.finalOutput) : '';
  const deeper = prop.kind === 'obligation' ? (r?.finalOutput.principles[0] ?? prop.ground)
    : prop.kind === 'principle' ? (r?.finalOutput.relationships[0] ?? prop.ground)
    : prop.ground;
  return `${voice(m, { ...prop, ground: deeper }, true)}${frame && prop.kind !== 'belief' ? ` The whole reading runs: ${frame}.` : ''}`;
}

/** Trace one claim back to its immutable source, for the player to inspect. */
export function traceClaim(s: AmnesiacState, c: CharacterCard, propId: string): string[] {
  const p = claimChain(s, c).find(x => x.id === propId);
  if (!p) return [];
  const r = characterReading(s, c);
  const steps = [`Claim: ${p.claim}`, `Ground: ${p.ground}`];
  if (r) steps.push(...r.passes.map(pass => `${pass.kind} reading (${pass.output.keywords.slice(0, 3).join(', ') || 'no keywords'})`));
  steps.push(`Source: ${p.cite ?? (r?.sourceAddress ? addressKey(r.sourceAddress) : 'unwritten')}`);
  return steps;
}
