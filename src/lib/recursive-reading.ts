// Lazy hermeneutics: saved readings capture the community text at generation, never rewrite a life.
import { hash } from './library';
import { dictionaryEntry } from './dictionary';
import { GRAMMARS, SCHEMA_KINDS, schemaWeights } from './schemas';
import { addressKey, communityAge, coordinateFromCite, passageIn, playerCommunity, textOf, type CitationCoordinate, type CommunityPassage } from './community-text';
import type { AmnesiacState, CharacterCard, Community } from './amnesiac';
import { composeDepths } from './depth-engine';
export type LensKind = 'literal' | 'relational' | 'moral' | 'social' | 'character' | 'mythic';
export interface Interpretation { keywords: string[]; relationships: string[]; principles: string[]; obligations: string[]; characterTraits: string[]; mythicAccretions: string[] }
export interface LensPass { readonly kind: LensKind; readonly input: string; readonly output: Interpretation; readonly tick: number; readonly communityId: string }
export interface RecursiveReading { readonly sourceAddress: CitationCoordinate; readonly passes: readonly LensPass[]; readonly depth: number; readonly finalOutput: Interpretation }
export const LENSES: LensKind[] = ['literal', 'relational', 'moral', 'social', 'character', 'mythic'];
export function lensDepth(age: number) { return age < 50 ? 2 : age < 200 ? 3 : age < 500 ? 4 : 6; }
const empty = (): Interpretation => ({ keywords: [], relationships: [], principles: [], obligations: [], characterTraits: [], mythicAccretions: [] });
const STOP = new Set('the and that this their there shall would could should with from have were been which whom unto hath doth thou thee they them your into upon about every very more some what when then than only also such these those'.split(' '));
const kw = (s: string) => [...new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(w => !STOP.has(w)))].slice(0, 8);
export const interpretiveFrame = (o: Interpretation) => [...o.keywords, ...o.relationships, ...o.principles, ...o.obligations, ...o.characterTraits, ...o.mythicAccretions].join('; ');
const readings = new WeakMap<CommunityPassage, Map<string, RecursiveReading>>();
/** Each pass receives local text plus the PREVIOUS output, not a fresh extraction from the source. */
export function recursiveReading(g: Community, address: CitationCoordinate, tick: number, previous?: RecursiveReading, additionalFrame = ''): RecursiveReading {
  const p = passageIn(g, address);
  const pressureDepth = composeDepths(g.atomic?.history).firstCauseDepth;
  const current = p?.currentForm ?? '[lost]', age = communityAge(g, tick);
  const depth = g.customs.some(c => c.atomic) ? pressureDepth >= 5 ? 6 : pressureDepth >= 3 ? 4 : pressureDepth >= 1 ? 3 : 2 : lensDepth(age);
  const key = `${g.id}:${tick}:${depth}:${g.creed?.kind ?? 'none'}:${previous?.depth ?? 0}:${additionalFrame}`;
  const hit = !previous && p ? readings.get(p)?.get(key) : undefined; if (hit) return hit;
  const passes = previous ? [...previous.passes] : [];
  let out = previous?.finalOutput ?? empty();
  const weights = schemaWeights({ version: 1, chapter: 1, phase: 'development', rolls: 0, characters: [], places: [], cards: [], journal: [], current: null }, g);
  const primary = [...SCHEMA_KINDS].sort((a, b) => weights[b] - weights[a] || a.localeCompare(b))[0] ?? 'ecological';
  const vocabulary = GRAMMARS[primary].vocabulary;
  const anchor = hash(`${g.id}:${addressKey(address)}`) % vocabulary.length;
  for (const kind of LENSES.slice(passes.length, depth)) {
    const frame = interpretiveFrame(out);
    const input = `${current}${frame ? `\nInherited reading: ${frame}` : ''}${additionalFrame ? `\nCarried fragment: ${additionalFrame}` : ''}`;
    const next: Interpretation = { ...out, keywords: [...out.keywords], relationships: [...out.relationships], principles: [...out.principles], obligations: [...out.obligations], characterTraits: [...out.characterTraits], mythicAccretions: [...out.mythicAccretions] };
    const subject = out.keywords[0] ?? vocabulary[anchor] ?? GRAMMARS[primary].mechanism;
    const object = out.keywords[1] ?? vocabulary[(anchor + 1) % vocabulary.length] ?? GRAMMARS[primary].resolution;
    if (kind === 'literal') {
      next.keywords = current === '[lost]' ? [] : kw(current);
      for (const e of p?.semanticLayer ?? []) next.keywords = next.keywords.flatMap(w => w === e.word ? kw(e.localDenotation) : [w]);
      if (additionalFrame) next.keywords = [...new Set([...next.keywords, ...kw(additionalFrame)])].slice(0, 8);
    } else if (kind === 'relational') {
      // A local practice is a complete proposition, not a relation invented between keywords.
      const practice = g.customs[hash(`${addressKey(address)}#practice`) % Math.max(1, g.customs.length)]?.text;
      next.relationships = [practice ?? `At ${g.name}, ${GRAMMARS[primary].mechanism}; ${GRAMMARS[primary].resolution}.`];
    } else if (kind === 'moral') {
      const relation = out.relationships[0] ?? `${subject} is remembered`;
      const harsh = g.creed?.kind === 'raiders', shared = g.creed?.kind === 'levellers', renounce = g.creed?.kind === 'ascetics';
      next.principles = [harsh ? 'What a household keeps must be defended, even when its neighbours object.' : shared ? 'No household can claim the common work for itself alone.' : renounce ? 'Possessions will not last; a household must learn to release its hold.' : /death|lost|grave|time/.test(frame) ? 'What can be lost must be kept in memory.' : /gold|power|king|law/.test(frame) ? 'Power must answer for what it takes.' : 'Care for one household depends on care for the others.'];
    } else if (kind === 'social') {
      next.obligations = [`The households owe one another a hearing before acting on this reading${g.creed?.kind === 'refusers' ? ', but owe outsiders no obedience' : ''}.`];
    } else if (kind === 'character') {
      const obligation = out.obligations.join(' ');
      next.characterTraits = [
        /defend|claim/.test(obligation) ? 'strong, quick, cunning defender of inherited claims' : /Release|possession/.test(obligation) ? 'slight, careful, scrupulous keeper who refuses possessions' : /no household alone/.test(obligation) ? 'deft, curious, just sharer of common work' : `curious, thoughtful, faithful interpreter of ${subject}`,
        `Carries the household obligation concerning ${subject} rather than the literal ${dictionaryEntry(subject)?.word ?? subject}`,
      ];
    } else {
      const embodiment = out.characterTraits[0] ?? `keeper of ${subject}`;
      next.mythicAccretions = [`The ${subject} is said to return in the body of a ${embodiment}; beyond death it keeps the oath concerning ${object}.`, `At ${g.name}, the elders name ${subject} as the unseen witness of “${out.obligations[0] ?? out.principles[0] ?? object}”.`];
    }
    passes.push(Object.freeze({ kind, input, output: next, tick, communityId: g.id })); out = next;
  }
  const result = { sourceAddress: Object.freeze({ ...address }), passes, depth: passes.length, finalOutput: out };
  if (p && !previous) { const row = readings.get(p) ?? new Map<string, RecursiveReading>(); row.set(key, result); readings.set(p, row); }
  return result;
}
export function characterReading(s: AmnesiacState, c: CharacterCard): RecursiveReading | undefined {
  if (c.reading) return c.reading;
  const g = s.world?.communities.find(g => g.id === c.communityId) ?? playerCommunity(s);
  const coordinate = coordinateFromCite(c.memory?.citation.cite ?? c.entries.find(e => e.field === 'Name')?.citation.cite ?? '');
  return g && coordinate ? recursiveReading(g, coordinate, s.world?.ticks ?? 0) : undefined;
}
export function readingForCitation(s: AmnesiacState, g: Community, label: string) {
  const a = coordinateFromCite(label);
  const previous = a ? g.text?.readings?.find(r => addressKey(r.sourceAddress) === addressKey(a)) : undefined;
  return a ? recursiveReading(g, a, s.world?.ticks ?? 0, previous) : undefined;
}
export function retainReading(g: Community, reading: RecursiveReading | undefined): Community {
  if (!reading) return g;
  const text = textOf(g), prior = text.readings ?? [];
  if (prior.some(r => addressKey(r.sourceAddress) === addressKey(reading.sourceAddress) && r.depth >= reading.depth)) return g;
  return { ...g, text: { ...text, readings: [...prior.filter(r => addressKey(r.sourceAddress) !== addressKey(reading.sourceAddress)), reading] } };
}
export function generationText(r: RecursiveReading | undefined, fallback: string) {
  if (!r) return fallback;
  const o = r.finalOutput;
  // Structured keywords remain available to analysis; prose never exposes the frame dump.
  const clauses = [...o.relationships, ...o.principles, ...o.obligations, ...o.mythicAccretions];
  return [...new Set(clauses)].map(x => /[.!?]$/.test(x.trim()) ? x.trim() : `${x.trim()}.`).join(' ') || 'The community has not yet kept an interpretation of this leaf.';
}
export function inspectReading(g: Community, index: number, tick: number): RecursiveReading | null {
  const p = textOf(g).passages[index];
  const previous = p?.sourceAddress ? g.text?.readings?.find(r => addressKey(r.sourceAddress) === addressKey(p.sourceAddress)) : undefined;
  return p?.sourceAddress ? recursiveReading(g, p.sourceAddress, tick, previous) : null;
}
export const readingIdentity = (r: RecursiveReading) => hash(`${addressKey(r.sourceAddress)}:${r.passes[0]?.communityId}:${interpretiveFrame(r.finalOutput)}`);