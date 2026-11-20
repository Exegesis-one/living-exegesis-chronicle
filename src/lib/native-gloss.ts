// Interface pronunciation, not a theory of native acoustics. Saved units never change.
// Dense/back and thin/front envelopes are explicit engine hypotheses requested by Tony;
// these romanized sounds are for the player, never extra articulators granted to a body.
import './sapient-body'; // load order: signal-channels -> vocal-frame -> ... -> sapient-body is circular; entering it from sapient-body first is the order that initialises.
import type { DescentWorld } from './descent-types';
import type { CulturalNode, RigidityTier, SemanticOntologyGraph } from './ontology-types';
import { channelUnits } from './signal-channels';
export interface NativeGlossProfile { version: 1; seed: number; envelope: 'CV-CVC' | 'CVC-CV'; units: Record<string, string>; sourceIds: string[] }
export interface GlossedToken { surfaceForm: string; rawChannelForm: string; nodeId: string; rigidity: RigidityTier; glossMeaning: string; inheritedRoot?: string; divergenceId?: string }
const C = ['k', 'l', 's', 't', 'm', 'n', 'r', 'v', 'd', 'h', 'b', 'z'];
const V = ['a', 'i', 'o', 'e', 'u', 'ai', 'ou'];
function h(s: string): number { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
const channel_of = (u: string) => /^[ʘǀǃǁ]$/.test(u) ? 'click' : u.includes('@') ? 'gesture' : 'voice';
const CLICK: Record<string, string> = { 'ʘ': 'bo', 'ǀ': 'na', 'ǃ': 'ko', 'ǁ': 'tla' };
export const isNativeUnit = (w: string) => /^(?:[a-z]+@[a-z]+|[ʘǀǃǁ])$/i.test(w);
export function deriveGlossProfile(d: DescentWorld): NativeGlossProfile {
  const thin = d.pav.fluidDensity === 'thin-gaseous', back = !thin || d.pav.fluidMedium === 'ammoniacal';
  const vowels = back ? ['a', 'o', 'u'] : ['i', 'e', 'a'];
  const clicks: Record<string, string> = thin ? { 'ʘ': "p'e", 'ǀ': 'tsi', 'ǃ': "k'e", 'ǁ': 'txi' } : { 'ʘ': 'bo', 'ǀ': 'na', 'ǃ': 'go', 'ǁ': 'qla' };
  const units: Record<string, string> = {};
  for (const channel of d.body?.channels ?? []) for (const unit of channelUnits(d.body ?? { apparatus: { jaw: false, lips: false, tongueTip: false, tongueBody: false, softPalate: false }, hands: false }, channel)) {
    const parts = unit.split('@');
    units[unit] = channel === 'click' ? clicks[unit] ?? unit : channel === 'voice' ? unit
      : `${C[h(`c:${d.seed}:${parts[0]}`) % C.length]}${vowels[h(`v:${parts[1]}`) % vowels.length]}`;
  }
  // Ensure each actual channel unit has a distinct romanized unit; do not silently merge contrasts.
  const used = new Set<string>();
  for (const unit of Object.keys(units).sort((x, y) => (channel_of(x) === 'gesture' ? 1 : 0) - (channel_of(y) === 'gesture' ? 1 : 0) || (x < y ? -1 : 1))) {
    let surface = units[unit] ?? unit;
    // A clash is settled by moving to the next free consonant+vowel pair, never by stretching the vowel ("Maaa"), so syllables stay short and distinct.
    if (used.has(surface) && channel_of(unit) === 'gesture') { const c0 = h(`c:${d.seed}:${unit.split('@')[0]}`), v0 = h(`v:${unit.split('@')[1]}`); for (let k = 1; k < C.length * vowels.length && used.has(surface); k++) surface = `${C[(c0 + k) % C.length]}${vowels[(v0 + Math.floor(k / C.length) + (k % 2)) % vowels.length]}`; }
    while (used.has(surface)) surface += vowels[used.size % vowels.length] ?? 'a';
    units[unit] = surface; used.add(surface);
  }
  return { version: 1, seed: d.seed, envelope: thin ? 'CVC-CV' : 'CV-CVC', units,
    sourceIds: [`ias:${d.seed}:fluidDensity`, `ias:${d.seed}:fluidMedium`, 'body:derived'] };
}
export function unitSyllable(unit: string, profile?: NativeGlossProfile): string {
  if (profile?.units[unit]) return profile.units[unit];
  if (CLICK[unit]) return CLICK[unit];
  if (!unit.includes('@')) return unit;
  const [shape, place] = unit.split('@');
  return (C[h('c:' + shape) % C.length] ?? '') + (V[h('v:' + place) % V.length] ?? '');
}
export function glossForm(units: readonly string[], profile?: NativeGlossProfile): string {
  const pieces = units.map(u => unitSyllable(u, profile));
  const w = profile ? pieces.map((p, i) => i > 0 && i % 2 === 0 ? `-${p}` : p).join('') : pieces.join('');
  return w.charAt(0).toUpperCase() + w.slice(1);
}
/** Replace every run of consecutive native units in text with one readable word. */
export function glossText(text: string, profile?: NativeGlossProfile): string {
  const out = text.replace(/(?:[a-z]+\d*@[a-z]+\d*|[ʘǀǃǁ])(?:[ |](?:[a-z]+\d*@[a-z]+\d*|[ʘǀǃǁ]))*/gi, run => glossForm(run.split(/[ |]/), profile));
  // Voiced worlds save bare syllables ("gu de gu de"). Join runs of two or more held voice units;
  // single tokens and common English words are left alone so prose is never mangled.
  const voice = profile ? Object.keys(profile.units).filter(u => /^[a-z]{2,3}$/.test(u) && !ENGLISH.has(u)) : [];
  if (!voice.length) return out;
  const alt = voice.sort((a, b) => b.length - a.length).join('|');
  return out.replace(new RegExp(`\\b(?:${alt})(?:[ |](?:${alt}))+\\b`, 'g'), run => glossForm(run.split(/[ |]/), profile));
}
const ENGLISH = new Set(['a', 'an', 'as', 'at', 'be', 'by', 'do', 'go', 'he', 'if', 'in', 'is', 'it', 'me', 'my', 'no', 'of', 'on', 'or', 'so', 'to', 'up', 'us', 'we', 'the', 'and', 'but', 'for', 'not', 'our', 'was', 'saw', 'had', 'has', 'him', 'her', 'its', 'one', 'two', 'new', 'old', 'own', 'see', 'too', 'who', 'way', 'did', 'got', 'let', 'say', 'set', 'all', 'any', 'are', 'can', 'out', 'now', 'how', 'yet']);
/** Roots follow the SAVED lexical parent, not the physical ancestry mistaken for word ancestry.
 * Parent morphemes are shown separately: never replace the current form with a fake compound. */
export function glossToken(d: DescentWorld, node: CulturalNode, graph?: SemanticOntologyGraph, profile = deriveGlossProfile(d)): GlossedToken {
  const lexeme = d.lexicon.find(l => l.referent === node.id || l.referent === `name:${node.id}`);
  const raw = lexeme?.form.units ?? [];
  const surfaceForm = raw.length ? glossForm(raw, profile) : glossText(node.label, profile);
  const parent = lexeme && d.lexicon.find(l => l.referent === lexeme.parent);
  const inheritedRoot = parent ? glossForm(parent.form.units.slice(0, 2), profile) : undefined;
  const divergence = graph?.divergences.find(x => x.ancestralConstraintId === node.id || x.practiceId === node.id);
  return { surfaceForm, rawChannelForm: raw.join(' '), nodeId: node.id, rigidity: node.rigidity, glossMeaning: glossText(node.label, profile), ...(inheritedRoot ? { inheritedRoot } : {}), ...(divergence ? { divergenceId: divergence.id } : {}) };
}
