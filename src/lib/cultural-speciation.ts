// Cross-domain causal channels. Each domain keeps its own lineage; another domain's real state acts
// only as a trigger or a decay term. Trades bud children under local material/civic pressure (HISCO
// lineages), long-held accounts harden into doctrine once no witness remains, and a doctrine's words
// drifting loosens how faithfully it is held. Pure and deterministic; nothing here invents an event.
import type { AmnesiacState, CharacterCard, Community } from './amnesiac';
import { hash } from './library';
import { coinForState } from './lexicon-coinage';
import { lifeOf } from './livelihood';
import { nicheContext, type NicheContext } from './niche';
import { schemaWeights, SCHEMA_KINDS } from './schemas';
import { ledgerOf } from './events';
import { adoptedReplicators, unit, ADOPTION_THRESHOLD, MAX_POSITIONS, type CulturalReplicator, type DoctrineReplicator, type EtiologyReplicator, type LexiconReplicator } from './replicators';

export interface SpeciationPressure { ctx: NicheContext; pelt: number; disputes: number; deaths: number; piety: number; customs: number; hall: boolean; held: CulturalReplicator[] }
export interface TradeBranch { parent: RegExp; child: string; when: (p: SpeciationPressure) => boolean; source: string }

const has = (p: SpeciationPressure, trade: string) => (p.ctx.counts[trade] ?? 0) > 0;
/** Parent → child lineages. Vertical branches follow HISCO specialisation; cross-domain branches need an adopted doctrine or style. */
export const TRADE_BRANCHES: TradeBranch[] = [
  { parent: /smith/, child: 'Horseshoe smith', source: 'HISCO metalwork', when: p => has(p, 'horse breaker') || has(p, 'carter') || (p.ctx.resources ?? []).some(r => /pony|horse|ox/i.test(r.name)) },
  { parent: /smith/, child: 'Locksmith', source: 'HISCO metalwork', when: p => p.ctx.resentment >= 3 || (p.ctx.crimes ?? 0) >= 2 || has(p, 'fence') },
  { parent: /smith/, child: 'Tool smith', source: 'HISCO metalwork', when: p => (p.ctx.counts['woodcutter'] ?? 0) + (p.ctx.counts['mason'] ?? 0) + (p.ctx.counts['slate quarrier'] ?? 0) >= 2 || p.ctx.uses.some(u => /workshop|forge|quarry/.test(u)) },
  { parent: /fisher/, child: 'Eel trapper', source: 'HISCO fishing', when: p => /oxbow|silt|brook|creek|carr/i.test(p.ctx.ground) },
  { parent: /fisher|wildfowler/, child: 'Marsh-fowler', source: 'HISCO hunting', when: p => /reed|fen|sedge|rush|moorhen|heron/i.test(p.ctx.ground) },
  { parent: /herder|goatherd/, child: 'Tanner', source: 'HISCO leather', when: p => p.pelt >= 6 },
  { parent: /herder|goatherd/, child: 'Beast milker', source: 'HISCO dairy', when: p => (p.ctx.resources ?? []).some(r => r.value === 'milk') },
  { parent: /copyist|chronicler|genealogist/, child: 'Chronicle keeper', source: 'HISCO clerical', when: p => p.hall && p.pelt >= 1 },
  { parent: /copyist|chronicler|genealogist|reeve/, child: 'Boundary witness', source: 'HISCO clerical', when: p => p.disputes >= 2 },
  { parent: /copyist|chronicler|philosopher/, child: 'Glossator', source: 'HISCO clerical', when: p => p.piety > 0.4 && p.customs >= 2 },
  // Cross-domain contact: a craft meets a held belief or ornament and becomes something stranger.
  { parent: /weaver|fibre dresser|herbalist|dyer/, child: 'Colour theorist', source: 'dye craft × doctrine', when: p => p.held.some(n => n.domain === 'doctrine') && ((p.ctx.resources ?? []).some(r => r.value === 'pigment') || p.held.some(n => n.domain === 'style')) },
  { parent: /woodworker|carpenter|joiner|coppice|basket/, child: 'Interior fitter', source: 'joinery × style', when: p => p.held.some(n => n.domain === 'style' && n.payload.elaboration >= 0.33) },
  { parent: /mason|slate quarrier/, child: 'Ornament carver', source: 'masonry × style', when: p => p.held.some(n => n.domain === 'style' && n.payload.elaboration >= 0.5) },
  { parent: /healer|herbalist|mystic/, child: 'Exorcist', source: 'healing × purifying doctrine', when: p => p.held.some(n => n.domain === 'doctrine' && n.payload.warrant === 'purifying') },
  { parent: /pedlar|moneylender/, child: 'Confidence man', source: 'trade × resentment', when: p => p.ctx.resentment >= 3 && p.ctx.coins >= 20 },
  { parent: /provision keeper|innkeeper|baker|brewer/, child: 'Food taster', source: 'provisioning × recorded death and crime', when: p => p.deaths >= 1 && (p.ctx.crimes ?? 0) >= 1 },
  { parent: /clay gatherer|bog-iron|slate quarrier|lime burner/, child: 'Cave delver', source: 'extraction × hollow ground', when: p => /cave|hollow|cavern|pit|under/i.test(p.ctx.ground) },
];

export function speciationPressure(s: AmnesiacState, g: Community, listener: CharacterCard): SpeciationPressure {
  const people = s.characters.filter(c => g.residents.includes(c.id) && c.diedAt === undefined);
  const events = ledgerOf(s).filter(e => e.settlementId === g.id);
  return {
    ctx: nicheContext(s, g), pelt: people.reduce((t, c) => t + (lifeOf(c).stores.pelt ?? 0), 0),
    disputes: events.filter(e => e.kind === 'dispute').length, deaths: events.filter(e => e.kind === 'death').length,
    piety: g.culture?.piety ?? 0, customs: g.customs.length,
    hall: (s.world?.buildings ?? []).some(b => b.communityId === g.id && b.use === 'reading hall' && b.completedTick !== undefined && b.state !== 'ruined'),
    held: adoptedReplicators(s, listener),
  };
}
/** The child trade a technique buds into for this listener, or undefined when no pressure opens a branch. */
export function speciateTrade(s: AmnesiacState, listener: CharacterCard, trade: string, seed: number): string | undefined {
  const g = s.world?.communities.find(g => g.id === listener.communityId); if (!g) return undefined;
  const open = TRADE_BRANCHES.filter(b => b.parent.test(trade.toLowerCase()) && b.child.toLowerCase() !== trade.toLowerCase());
  if (!open.length) return undefined;
  const p = speciationPressure(s, g, listener);
  const ready = open.filter(b => b.when(p));
  return ready[(seed >>> 0) % Math.max(1, ready.length)]?.child.toLowerCase();
}

/** Ticks a widely held account must survive before it can harden into settled belief. */
export const DOCTRINE_AGE = 96;
export const DOCTRINE_HOLDERS = 3;
const CLAIMS: Record<EtiologyReplicator['payload']['cause'], (kind: string) => string> = {
  unknown: k => `the ${k} came without a reason anyone can give`,
  conduct: k => `the ${k} followed from how people behaved`,
  warning: k => `the ${k} was a warning to be heeded`,
  ancestral: k => `the ${k} belongs to what the ancestors began`,
};
/** Etiology → doctrine: an account held by several living residents, long after its last living witness, settles into a claim. */
export function hardenEtiologies(s: AmnesiacState): AmnesiacState {
  const graph = s.world?.knowledge; if (!s.world || !graph) return s;
  const tick = s.world.ticks; const ids = new Set(graph.nodes.map(n => n.id));
  const living = s.characters.filter(c => c.diedAt === undefined);
  const added: CulturalReplicator[] = []; const grants = new Map<string, { id: string; adoption: number }[]>();
  for (const n of graph.nodes) {
    if (n.domain !== 'etiology' || n.extinctAt !== undefined || tick - n.tick < DOCTRINE_AGE || n.salience < 0.4) continue;
    const id = `rep-doctrine-${n.familyId}`; if (ids.has(id)) continue;
    const event = ledgerOf(s).find(e => e.id === n.payload.eventId); if (!event) continue;
    if (living.some(c => event.witnesses?.includes(c.id))) continue; // reasons still have a living witness
    const holders = living.filter(c => c.communityId === n.communityId && (c.cultural?.positions[n.id]?.adoption ?? 0) > ADOPTION_THRESHOLD);
    if (holders.length < DOCTRINE_HOLDERS) continue;
    const g = s.world.communities.find(g => g.id === n.communityId); if (!g) continue;
    const w = schemaWeights(s, g); const warrant = [...SCHEMA_KINDS].sort((a, b) => w[b] - w[a] || a.localeCompare(b))[0] ?? 'ecological';
    const author = holders[0]!;
    // The word for what happened is a real referent; its drift later loosens the doctrine.
    const wordId = `rep-word-${g.id}-${event.kind}`;
    const here = [...graph.nodes, ...added].filter((x): x is LexiconReplicator => x.domain === 'lexicon' && x.communityId === g.id);
    const coined = ids.has(wordId) ? undefined : coinForState(s, event.kind, n.salience, here.map(x => ({ referent: x.payload.referent, phonemes: x.payload.phonemes, channel: x.payload.channel, parent: x.payload.parent })));
    if (coined) { ids.add(wordId); added.push({ id: wordId, familyId: wordId, origin: n.origin, originPersonId: author.id, contributorId: author.id, communityId: g.id, parentIds: [], tick, generation: 0, fidelity: 0.8, salience: 0.3, prestige: n.prestige, domain: 'lexicon', payload: { referent: event.kind, phonemes: coined.phonemes, drift: 0, channel: coined.channel, parent: coined.parent } }); }
    const doctrine: DoctrineReplicator = { id, familyId: id, origin: n.origin, originPersonId: author.id, contributorId: author.id, communityId: g.id, parentIds: [n.id], tick, generation: n.generation + 1, fidelity: unit(n.fidelity * 0.95), salience: unit(n.salience), prestige: n.prestige, domain: 'doctrine',
      payload: { claim: CLAIMS[n.payload.cause](event.kind), warrant, confidence: unit(Math.min(1, holders.length / 8 + 0.3)), eventId: event.id, lexiconFamilyId: wordId } };
    ids.add(id); added.push(doctrine);
    for (const h of holders) grants.set(h.id, [...(grants.get(h.id) ?? []), { id, adoption: unit((h.cultural?.positions[n.id]?.adoption ?? 0.3) * 0.8) }, { id: wordId, adoption: 0.5 }]);
  }
  if (!added.length) return s;
  return { ...s, world: { ...s.world, knowledge: { ...graph, nodes: [...graph.nodes, ...added] } }, characters: s.characters.map(c => {
    const g = grants.get(c.id); if (!g) return c;
    const positions = { ...c.cultural?.positions };
    for (const x of g) if (!positions[x.id]) positions[x.id] = { attention: 0.4, adoption: x.adoption, rejection: 0, tick };
    const kept = Object.entries(positions).sort((a, b) => b[1].adoption - a[1].adoption || a[0].localeCompare(b[0])).slice(0, MAX_POSITIONS);
    return { ...c, cultural: { ...c.cultural, positions: Object.fromEntries(kept) } };
  }) };
}
/** Lexicon → doctrine: per-copy retention falls as the words stating a doctrine drift (0.97 at no drift, floor 0.87). */
export function doctrineRetention(s: AmnesiacState | undefined, n: DoctrineReplicator): number {
  const words = (s?.world?.knowledge?.nodes ?? []).filter((x): x is LexiconReplicator => x.domain === 'lexicon' && x.familyId === n.payload.lexiconFamilyId && x.communityId === n.communityId && x.extinctAt === undefined);
  const drift = Math.max(0, ...words.map(w => w.payload.drift));
  return Math.max(0.87, 0.97 - drift * 0.02);
}
export const seedOf = (text: string) => hash(text) >>> 0;
