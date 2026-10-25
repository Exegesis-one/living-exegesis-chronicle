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

// ── The seven hermeneutical methods ─────────────────────────────────────────────────────────
// Each operator rewrites a proposition through a lens passage into a new proposition. They are
// pure string algebra over the claim's own terms and the lens's terms, so every output can be
// traced: no term appears that was not in the claim or the lens.
import type { CitationCoordinate } from './community-text';
import { hash } from './library';

export type HermeneuticalMethod = 'skeptical' | 'synthetic' | 'dialectical' | 'necessitarian' | 'questioning' | 'harmonizing' | 'hermeneutical';
export const METHODS: HermeneuticalMethod[] = ['skeptical', 'synthetic', 'dialectical', 'necessitarian', 'questioning', 'harmonizing', 'hermeneutical'];
export const METHOD_LABEL: Record<HermeneuticalMethod, string> = {
  skeptical: 'skeptical (Hume)', synthetic: 'synthetic (Kant)', dialectical: 'dialectical (Hegel)', necessitarian: 'necessitarian (Spinoza)',
  questioning: 'questioning (Socrates)', harmonizing: 'harmonizing (Leibniz)', hermeneutical: 'hermeneutical (Ricoeur)',
};

export interface ClaimAncestor {
  sourceAddress: CitationCoordinate | null; sourceText: string; lensMethod: HermeneuticalMethod; lensSource: string;
  outputProposition: string; iteration: number; tick: number; communityId: string; mutated?: boolean;
}
export interface SyntheticClaim {
  id: string; proposition: string; ancestry: ClaimAncestor[]; depth: number; coherenceScore: number;
  communityId: string; holderId: string; createdTick: number; lastTestedTick: number; unstable?: boolean;
}

const TERM_STOP = new Set([...STOP, ...'because therefore though only must cannot never always nothing being itself something yet whether while said meant world'.split(' ')]);
const terms = (s: string) => [...new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(w => !TERM_STOP.has(w)))];
const core = (s: string, n = 12) => s.replace(/[“”"]/g, '').replace(/[.?!;]+$/, '').split(/\s+/).slice(0, n).join(' ').replace(/[,;:]$/, '');
const low1 = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const up1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function keyOf(p: string) { const t = terms(p); return { a: t[0] ?? 'the thing', b: t[1] ?? t[0] ?? 'its ground' }; }
function lensOf(l: string, avoid: string[]) { const t = terms(l).filter(w => !avoid.includes(w)); return { x: t[0] ?? 'the telling', y: t[1] ?? t[0] ?? 'the work' }; }

export function readSkeptically(p: string, lens: string) { const { a, b } = keyOf(p), { x } = lensOf(lens, [a, b]); return `We have seen ${a} and we have seen ${x}, but no one has seen that ${low1(core(p, 10))}; only ${a} itself is witnessed.`; }
export function readSynthetically(p: string, lens: string) { const { a } = keyOf(p), { x, y } = lensOf(lens, [a]); return `${up1(core(p, 10))} holds only if ${x} is first granted as the measure of ${a}, and ${y} as its frame.`; }
export function readDialectically(p: string, lens: string) { const { a, b } = keyOf(p), { x } = lensOf(lens, [a, b]); return `${up1(core(p, 10))}, yet ${x} turns ${a} against ${b}; so ${a} must become the ${x} it opposes.`; }
export function readNecessarily(p: string, lens: string) { const { a } = keyOf(p), { x } = lensOf(lens, [a]); return `If ${low1(core(p, 10))}, then ${a} cannot be otherwise than ${x} makes it, and no will can change it.`; }
export function readQuestioningly(p: string, lens: string) { const { a, b } = keyOf(p), { x } = lensOf(lens, [a, b]); return `What makes ${a} the measure of ${b}, if ${x} was never asked whether ${low1(core(p, 8))}?`; }
export function readHarmonizingly(p: string, lens: string) { const { a, b } = keyOf(p), { x } = lensOf(lens, [a, b]); return `${up1(a)} and ${x} each keep a share, so that ${b} is held by all and starves no one.`; }
export function readHermeneutically(p: string, lens: string) { const { a } = keyOf(p), { x, y } = lensOf(lens, [a]); return `Beneath ${a} lies ${x}: what is said is that ${low1(core(p, 9))}, but what is meant is ${y}.`; }

export const OPERATORS: Record<HermeneuticalMethod, (p: string, lens: string) => string> = {
  skeptical: readSkeptically, synthetic: readSynthetically, dialectical: readDialectically, necessitarian: readNecessarily,
  questioning: readQuestioningly, harmonizing: readHarmonizingly, hermeneutical: readHermeneutically,
};

/**
 * Socratic coherence: can this proposition be questioned and defended? A claim scores well when it
 * names a subject, says something distinct about it, carries a condition or ground that a questioner
 * can press, and does not cancel itself. Tautologies, echoes, bare questions and noise score low.
 */
export function checkCoherence(p: string): number {
  const all = (p.toLowerCase().match(/[a-z]+/g) ?? []);
  if (all.length < 4) return 0.1;
  const t = terms(p);
  if (t.length < 2) return 0.15;
  let score = 0.2;
  // Subject and a distinct predicate: something is said about something else.
  const [subject, ...rest] = t;
  if (rest.some(w => w !== subject && !w.startsWith(subject!.slice(0, 4)))) score += 0.2;
  // A pressable ground: condition, cause, necessity or contrast.
  if (/\b(if|because|only|unless|so|then|must|cannot|yet|but|beneath|holds)\b/.test(p.toLowerCase())) score += 0.2;
  // Testable reach: it refers to things (witnessable) rather than only to itself.
  const repeats = all.length / new Set(all).size;
  if (repeats < 1.6) score += 0.15; else score -= 0.2;
  // A pure question cannot be defended, only asked.
  if (/\?\s*$/.test(p)) score -= 0.15;
  // Self-cancellation: the same term asserted and denied.
  if (t.some(w => new RegExp(`\\b${w}\\b[^.]*\\bnot ${w}\\b`).test(p.toLowerCase()))) score -= 0.3;
  // Overlength sentences are noise, not depth.
  if (all.length > 45) score -= 0.15;
  else score += 0.15;
  // Tautology: subject repeats as its own predicate with nothing else.
  if (new RegExp(`\\b${subject} is ${subject}\\b`).test(p.toLowerCase())) score -= 0.4;
  return Math.max(0, Math.min(1, Math.round(score * 100) / 100));
}

export interface LensText { text: string; label: string; address?: CitationCoordinate | null; mutated?: boolean }

/** Apply a sequence of methods, each to the previous output; stops when the questioning finds nothing left. */
export function iterateReading(source: LensText, steps: { method: HermeneuticalMethod; lens: LensText }[], communityId: string, holderId: string, tick: number): SyntheticClaim {
  let prop = core(source.text, 18);
  let coherence = checkCoherence(prop);
  const ancestry: ClaimAncestor[] = [];
  steps.forEach((step, i) => {
    if (ancestry.length < i) return; // stopped
    const out = OPERATORS[step.method](prop, step.lens.text);
    const c = checkCoherence(out);
    if (c < 0.3 && i > 0) return; // the first reading always stands; later ones must survive questioning
    ancestry.push({ sourceAddress: source.address ?? null, sourceText: i === 0 ? source.text : prop, lensMethod: step.method, lensSource: step.lens.label, outputProposition: out, iteration: i + 1, tick, communityId, ...(source.mutated || step.lens.mutated ? { mutated: true } : {}) });
    prop = out; coherence = c;
  });
  return { id: `syn:${hash(`${holderId}:${source.label}:${steps.map(x => x.method + x.lens.label).join('|')}:${tick}`) >>> 0}`, proposition: prop, ancestry, depth: ancestry.length, coherenceScore: coherence, communityId, holderId, createdTick: tick, lastTestedTick: tick };
}
