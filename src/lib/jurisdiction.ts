// Select an operation before looking up entities. No world, lexicon or history imports.
export type Jurisdiction = 'PersonalTraitScope' | 'LaborCopresenceScope' | 'HistoricalCivicScope' | 'DiscourseEpistemicScope';
export type Operation = 'habit' | 'observation' | 'method' | 'event' | 'practice' | 'warrant' | 'press' | 'repair';
export interface JurisdictionSelection { scope: Jurisdiction; operation: Operation }
export const normalizeInquiry = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/[?.!]+$/, '').trim();
export function jurisdictionOf(text: string, previous?: { scope?: Jurisdiction | undefined; domain: string }, incident = false): JurisdictionSelection | undefined {
  const t = normalizeInquiry(text);
  if (/\b(define|definition|what does .* mean|meaning of the word)\b/.test(t)) return undefined;
  // These acts retain the existing offer/permission/transaction planners.
  if (/\b(what if|suppose|imagine|can i|may i|will you|would you like|do you want|could i)\b/.test(t)) return undefined;
  if (/\b(why (did|do) you (just )?(say|claim|call|assert)|what makes you say|how do you know|what is your evidence|why do you say that)\b/.test(t)) return { scope: 'DiscourseEpistemicScope', operation: 'warrant' };
  const inherited = previous?.scope ?? (previous?.domain === 'work' ? 'LaborCopresenceScope' : previous?.domain === 'event' || previous?.domain === 'case' ? 'HistoricalCivicScope' : incident ? 'PersonalTraitScope' : undefined);
  if (/^(no[ ,]*)?(i meant|i asked about|i was asking about|not what i asked|that's not what i|you didn't answer|go back to)\b/.test(t) && inherited) return { scope: inherited, operation: 'repair' };
  if (/^(why|why is that|why that way|how so|how come|and why|then why|what about that)$/.test(t)) return { scope: inherited ?? 'DiscourseEpistemicScope', operation: 'press' };
  if (incident && /^(who taught you|when|how old|what would change your mind|does that (prove|mean)|why do you do that)\b/.test(t)) return { scope: 'PersonalTraitScope', operation: 'habit' };
  if (/\b(your (habits?|quirks?|childhood|upbringing)|what (habits?|quirks?)|do you have (any )?(habits?|quirks?))\b/.test(t) || /^(why|how|when|do you)\b.*\b(squint|sniff|flinch|hoard|smile|limp|rolled down|closed mouth|count.*beams|trust.*strangers)\b/.test(t)) return { scope: 'PersonalTraitScope', operation: 'habit' };
  if (/^(watching|seeing|i (see|watch|am watching))\b.*\b(you|your)\b.*\b(work|working|craft|mend|hammer|weav|tend)\w*/.test(t)) return { scope: 'LaborCopresenceScope', operation: 'observation' };
  if (/^(why|how|what|who|teach|tell)\b.*\b(your (work|craft|trade|tools)|the work|how do you (work|make)|vital to|essential to|taught you (that|your work))\b/.test(t) || /^(why|how) do you (salt|tan|cure|boil|forge|mend|weave|shape|cut|rake|dry|use|make)\b/.test(t)) return { scope: 'LaborCopresenceScope', operation: 'method' };
  if (!/\b(myth|creation|gods?|origin tale|story)\b/.test(t) && (/^(why|how|who|what)\b.*\b(custom|law|rule|ruling|verdict|decree|flood|raid|wreck|blight|founding|arrest|theft|crime|death|died|harvest|marriage|invention|creed|year \d+|transaction)\b/.test(t) || /\b(any news|what's new|what happened lately|what happened here)\b/.test(t))) return { scope: 'HistoricalCivicScope', operation: 'event' };
  if (/^(why|how come)\b.*\b(you|we|people|everyone)\b/.test(t) && !/\b(believe|think|god|myth|creation|important|worth|owe|right|trust|like|hate|love|friend|brother|sister)\b/.test(t)) return { scope: 'HistoricalCivicScope', operation: 'practice' };
  return undefined;
}
export const layerRank = (layer: string) => ({ material: 0, personal: 1, customary: 2, institutional: 2, mythic: 3 })[layer as 'material' | 'personal' | 'customary' | 'institutional' | 'mythic'] ?? 0;
export const legalEscalation = (from: string, to: string) => layerRank(to) <= layerRank(from) + 1;
// Attending gates: the Scholar's development deepens what a stratum shows; it never changes which stratum answers.
import type { AttendingCondition } from './attending';
export interface AttendingGatedStratum { stratum: Jurisdiction; requiredCondition: AttendingCondition | null; surfaceForm: string; deepForm: string }
export const ATTENDING_GATES: AttendingGatedStratum[] = [
  { stratum: 'LaborCopresenceScope', requiredCondition: 'angular_proportionality', surfaceForm: 'how the work is done', deepForm: 'the ratio between their certainty and their hesitation' },
  { stratum: 'PersonalTraitScope', requiredCondition: 'radial_harmonic_spacing', surfaceForm: 'who they learned it from', deepForm: 'generations of the same practice, each answering the one before' },
  { stratum: 'HistoricalCivicScope', requiredCondition: 'phase_offset', surfaceForm: 'what the record says', deepForm: 'which present practices are losing their warrants' },
  { stratum: 'DiscourseEpistemicScope', requiredCondition: null, surfaceForm: 'why they said it', deepForm: 'why they said it' },
];
export function attendingDepth(scope: Jurisdiction, conditions: readonly AttendingCondition[]): { deep: boolean; perceives: string } {
  const g = ATTENDING_GATES.find(x => x.stratum === scope)!;
  const deep = !g.requiredCondition || conditions.includes(g.requiredCondition);
  return { deep, perceives: deep ? g.deepForm : g.surfaceForm };
}
