// Observer-only projections; never modify a lineage, diagnose a resident, or write history.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { Lineage, Morph, FaunaGenes, FloraGenes } from './species';
import { mindOf } from './mind';
import { incidentsOf } from './upbringing';
import { composeDepths, clampUnit } from './depth-engine';
import { schemaWeights, type SchemaKind } from './schemas';
import { lifeOf } from './livelihood';

export interface PerceptionProfile {
  observerId: string; trade: string; disposition: string; expertise: number; depth: number;
  schema: SchemaKind; anxiety: number; aversion: number; distortion: number; mythic: boolean;
  condition: string; sources: { text: string; basis: string }[];
}
export function tradeExpertise(trade: string, kind: Lineage['kind'], value?: Lineage['value']): number {
  const t = trade.toLowerCase();
  if (kind === 'fauna' && /trapp|hunt|herd|shepherd|fisher|butcher|naturalist/.test(t)) return 0.95;
  if (kind === 'flora' && /apothecar|herbal|botan|naturalist/.test(t)) return 0.95;
  if (kind === 'flora' && /farm|garden|forester|woodcut/.test(t)) return 0.8;
  if (value === 'timber' && /carpent/.test(t) || value === 'fibre' && /weav|tann/.test(t)) return 0.7;
  return /scholar|monk|smith|mason|weav/.test(t) ? 0.2 : 0.1;
}
export function perceptionOf(s: AmnesiacState, c: CharacterCard, subject: string, l?: Lineage): PerceptionProfile {
  const mind = mindOf(s, c), life = lifeOf(c);
  const g = s.world?.communities.find(g => g.id === (c.communityId ?? s.playerCommunityId));
  const depth = composeDepths(g?.atomic?.history).firstCauseDepth;
  const weights = g ? schemaWeights(s, g) : { ecological: 1, contractual: 0, purifying: 0, lineage: 0 };
  const schema = (Object.keys(weights) as SchemaKind[]).sort((a, b) => weights[b] - weights[a])[0] ?? 'ecological';
  const sources: PerceptionProfile['sources'] = [];
  const cues = [subject, l?.analogue ?? ''].map(x => x.toLowerCase()).filter(x => x.length > 2);
  const relevant = (text: string) => cues.some(cue => text.toLowerCase().includes(cue));
  let aversion = 0;
  for (const i of incidentsOf(s, c)) if (relevant(`${i.text} ${i.quirk}`)) {
    sources.push({ text: i.quirk, basis: `Own childhood, age ${i.age}: ${i.text}` });
    if (/cannot abide|pale|sick|ill|flinch|shield|will not|distrust|scald|hesitates/.test(i.quirk)) aversion = Math.max(aversion, 0.8);
  }
  for (const r of [...(c.lasting ?? []), ...(c.recollections ?? []), ...life.log]) if (relevant(r.text)) {
    sources.push({ text: r.text, basis: 'Retained personal episode, not a universal cause' });
    if (/ruin|steal|stole|damage|eat.*crop|pest|hate|annoy|fear|lost/.test(r.text.toLowerCase())) aversion = Math.max(aversion, 0.6);
  }
  const parents = (c.kin?.parents ?? []).flatMap(id => s.characters.filter(p => p.id === id));
  const farmRaised = parents.some(p => p.entries.some(e => e.field === 'Occupation' && /farm|garden|crop/.test(e.value.toLowerCase())));
  if (farmRaised && l && /groundhog|marmot|vole|rabbit|hare|rodent/.test(`${l.analogue} ${subject}`.toLowerCase())) {
    aversion = Math.max(aversion, 0.45);
    sources.push({ text: 'I notice burrows and hungry mouths before the rest of the creature.', basis: 'Recorded farming parent; household concern, not a claimed pest attack' });
  }
  const conditions = c.entries.filter(e => e.section === 'Conditions');
  const altered = conditions.filter(e => /visions?|voices?|hallucinat|dream.?sight|split.?sight|schizophren|deliri|fever|sleepless|insomnia|exhaust|blind|poor sight/i.test(`${e.field} ${e.value}`));
  for (const e of altered) sources.push({ text: `${e.field}: ${e.value}`, basis: `Inscribed condition · ${e.citation.cite}` });
  const condition = altered.some(e => /visions?|voices?|hallucinat|dream.?sight|split.?sight|schizophren/i.test(`${e.field} ${e.value}`)) ? 'divided impressions'
    : altered.some(e => /blind|poor sight/i.test(`${e.field} ${e.value}`)) ? 'indistinct outlines'
    : altered.length ? 'unsteady attention' : '';
  const anxiety = clampUnit(mind.needs.security / 4 + mind.needs.hunger / 6 + (mind.temperament === 'wary' ? 0.18 : mind.temperament === 'irritable' ? 0.12 : 0));
  const expertise = l ? tradeExpertise(mind.trade, l.kind, l.value) : 0;
  const scrutiny = mind.style === 'skeptic' || mind.style === 'naturalist' || mind.temperament === 'curious' ? 0.7 : 1;
  const mythic = depth >= 5 && expertise < 0.7 && scrutiny === 1;
  const distortion = clampUnit((depth / 8 * scrutiny + anxiety * 0.25 + aversion * 0.35 + (condition ? 0.25 : 0)) * (1 - expertise));
  return { observerId: c.id, trade: mind.trade, disposition: `${mind.temperament} · ${life.morale < 2 ? 'distressed' : life.food < 3 ? 'hungry' : 'composed'}`, expertise, depth, schema, anxiety, aversion, distortion, mythic, condition, sources: sources.slice(0, 8) };
}
export function skewSpecimen(l: Lineage, p: PerceptionProfile): Lineage {
  const d = p.distortion, m: Morph = { ...l.morph };
  // Experts protect structural outlines even in a troubled community.
  const stretch = (v: number, k: number) => Math.max(0.4, Math.min(2.8, v * (1 + d * k)));
  m.head = stretch(m.head, p.schema === 'lineage' ? 0.5 : 0.8);
  m.girth = stretch(m.girth, p.schema === 'purifying' ? -0.4 : 0.35);
  m.limb = stretch(m.limb, p.schema === 'contractual' ? 0.45 : 0.2);
  m.leaf = stretch(m.leaf, 0.6); m.bloom = stretch(m.bloom, 0.9);
  if (p.expertise >= 0.8) { m.length = l.morph.length; m.limb = l.morph.limb; m.girth = l.morph.girth; m.head = l.morph.head; }
  if (l.kind === 'fauna') {
    const genes = { ...l.genes } as { -readonly [K in keyof FaunaGenes]: FaunaGenes[K] };
    if (p.mythic || p.aversion >= 0.6 && p.expertise < 0.7) { genes.mouth = 'teeth'; if (p.schema === 'purifying') genes.ornament = 'spines'; else if (p.schema === 'lineage') genes.ornament = 'horns'; }
    return { ...l, morph: m, genes };
  }
  const genes = { ...l.genes } as { -readonly [K in keyof FloraGenes]: FloraGenes[K] };
  if (p.mythic) { genes.stem = p.schema === 'purifying' ? 'thorned' : 'ringed'; genes.bloom = p.schema === 'lineage' ? 'star' : 'bell'; }
  return { ...l, morph: m, genes };
}
export function perceivedAccount(l: Lineage, p: PerceptionProfile): string {
  const salient = l.kind === 'fauna' ? p.expertise >= 0.8 ? 'the limbs, joints and feeding shape' : p.aversion > 0 ? 'the hungry mouth and the damage it might do' : 'its silhouette and movement' : p.expertise >= 0.8 ? 'the leaf, root and useful parts' : 'the bloom and the outline';
  const myth = p.mythic ? ` I picture it through our ${p.schema === 'lineage' ? 'ancestral' : p.schema === 'purifying' ? 'warding' : p.schema === 'contractual' ? 'reckoning' : 'land-balancing'} observances; that likeness is a belief, not a measured body.` : '';
  return `In my ${p.trade} work I notice ${salient} first.${myth}${p.condition ? ` My ${p.condition} can make the remembered outline uncertain.` : ''}`;
}
