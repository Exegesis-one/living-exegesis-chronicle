// Grammar atoms describe interpretations, never additional historical occurrences.
import type { ConceptRelation, TypologicalOperator } from './concept-clusters';
import { CONCEPT_CLUSTERS } from './concept-clusters';
import type { EventKind, WorldEvent } from './events';
import type { PhraseRegime } from './phrase-regimes';
import { mnemonicProtection, type MnemonicShell, type PerformanceContext } from './oral-mnemonics';

export type ChangeOperation = 'acquire' | 'lose' | 'transfer' | 'transform' | 'bind' | 'unbind' | 'differentiate' | 'integrate';
export type TemporalOperation = 'repeat' | 'terminate';
export type OralModality = 'necessary' | 'actual' | 'contingent' | 'possible' | 'forbidden' | 'obligatory' | 'sacred';
export type ObserverField = 'knowledge' | 'belief' | 'attention' | 'values' | 'identity' | 'relations' | 'expectations' | 'affect' | 'aesthetic';
export interface ObserverChange { field: ObserverField; operation: ChangeOperation; quality: string }
export interface OralRole { id: string; role: string; referentId: string; label: string }
export interface OralAtom { operation: ChangeOperation; from: string; to: string; sourceId: string }
export interface OralGeometry {
  clusterId: string; roles: OralRole[]; relations: ConceptRelation[]; atoms: OralAtom[];
  temporal: TemporalOperation; modality: OralModality; regime: PhraseRegime;
  response: ObserverChange[]; explanation: number; detail: number;
  form: 'saying' | 'couplet' | 'taboo'; cadence: 'parallel' | 'echo';
  links: { parentNodeId: string; operator: TypologicalOperator; sourceId: string }[];
  mnemonic?: MnemonicShell | undefined;
}
export interface OralReceipt {
  id: string; nodeId: string; eventId: string; fromId: string; tick: number; year: number;
  age: number; words: string; geometry: OralGeometry; response: ObserverChange[];
  accepted: boolean; habit?: string;
  performance?: PerformanceContext;
  reinforcement?: { repetitions: number; lastTick: number; strength: number };
}

// Pressure selects geometry, not a finished sentence. These are domain interpretations,
// not assertions that an event proved a warning, debt, sacredness or causal mechanism.
const PRESSURE: Partial<Record<EventKind, { cluster: string; modality: OralModality; regime: PhraseRegime; operation: ChangeOperation; quality: string }>> = {
  flood: { cluster: 'threshold-sanctuary', modality: 'forbidden', regime: 'causal', operation: 'differentiate', quality: 'caution' },
  wreck: { cluster: 'threshold-sanctuary', modality: 'possible', regime: 'causal', operation: 'lose', quality: 'caution' },
  blight: { cluster: 'gift-debt-release', modality: 'obligatory', regime: 'exchange', operation: 'transfer', quality: 'reciprocity' },
  death: { cluster: 'loss-mourning-continuance', modality: 'sacred', regime: 'elegiac', operation: 'bind', quality: 'remembrance' },
  raid: { cluster: 'home-exile', modality: 'forbidden', regime: 'civic', operation: 'unbind', quality: 'caution' },
  ruling: { cluster: 'authority-conscience', modality: 'obligatory', regime: 'covenant', operation: 'differentiate', quality: 'scrutiny' },
  dispute: { cluster: 'authority-conscience', modality: 'contingent', regime: 'civic', operation: 'differentiate', quality: 'scrutiny' },
  crime: { cluster: 'authority-conscience', modality: 'contingent', regime: 'civic', operation: 'differentiate', quality: 'scrutiny' },
  omen: { cluster: 'known-unknown', modality: 'possible', regime: 'mythic', operation: 'transform', quality: 'curiosity' },
  harvest: { cluster: 'labor-achievement-decay', modality: 'contingent', regime: 'causal', operation: 'acquire', quality: 'attention' },
};
export function composeOral(event: WorldEvent, community: { id: string; name: string }, cadence: OralGeometry['cadence'] = 'parallel'): OralGeometry | undefined {
  const pressure = PRESSURE[event.kind];
  const cluster = CONCEPT_CLUSTERS.find(c => c.id === pressure?.cluster);
  if (!pressure || !cluster || event.settlementId !== community.id) return undefined;
  const roles = cluster.nodes.map(n => ({ id: n.id, role: n.role, referentId: n.id === 'a' ? community.id : event.id, label: n.id === 'a' ? `${n.role} of ${community.name}` : n.role }));
  return { clusterId: cluster.id, roles, relations: cluster.relations.map(r => ({ ...r })),
    atoms: cluster.relations.map(r => ({ operation: pressure.operation, from: r.from, to: r.to, sourceId: event.id })),
    temporal: 'repeat', modality: pressure.modality, regime: pressure.regime,
    response: [{ field: 'attention', operation: pressure.operation, quality: pressure.quality },
      { field: pressure.regime === 'elegiac' ? 'affect' : 'expectations', operation: 'transform', quality: pressure.quality },
      { field: 'aesthetic', operation: 'bind', quality: cadence === 'echo' ? 'echo' : 'balance' }],
    explanation: 1, detail: 1, form: pressure.modality === 'forbidden' ? 'taboo' : pressure.regime === 'elegiac' ? 'couplet' : 'saying', cadence, links: [] };
}
const RELATION_WORD: Record<ConceptRelation['kind'], string> = { depends_on: 'rests on', opposes: 'stands against', owes: 'owes', limits: 'sets a bound to', transmits: 'carries', succeeds: 'follows', embodies: 'gives shape to' };
const OP_WORD: Record<ChangeOperation, string> = { acquire: 'receive', lose: 'let go of', transfer: 'pass on', transform: 'change', bind: 'hold together', unbind: 'part', differentiate: 'tell apart', integrate: 'bring together' };
const MODE_WORD: Record<OralModality, string> = { necessary: 'must', actual: 'does', contingent: 'may yet', possible: 'may', forbidden: 'must not', obligatory: 'ought to', sacred: 'keep faith as we' };
/** Clauses come from edges; no event-kind or cluster-specific prose template exists. */
export function realizeOral(g: OralGeometry): string {
  if (g.mnemonic) return g.mnemonic.words;
  const role = (id: string) => g.roles.find(r => r.id === id)?.label ?? '';
  const clauses = g.relations.map(edge => `${role(edge.from)} ${RELATION_WORD[edge.kind]} ${role(edge.to)}`).filter(c => c.trim());
  for (const atom of g.atoms) {
    const from = role(atom.from), to = role(atom.to);
    const object = atom.operation === 'transfer' ? `${from} toward ${to}` : atom.operation === 'lose' || atom.operation === 'acquire' ? `${from}, in relation to ${to}` : `${from} and ${to}`;
    clauses.push(`we ${MODE_WORD[g.modality]} ${OP_WORD[atom.operation]} ${object}`);
  }
  if (g.cadence === 'echo' && clauses[0] && g.temporal === 'repeat') clauses.push(clauses[0]);
  const cap = (s: string) => s.replace(/^./, c => c.toUpperCase());
  return clauses.map(cap).join(g.form === 'couplet' ? '; ' : '. ') + '.';
}
/** Explanation dies first; details second. Edges and source pointers remain unchanged. */
export function driftOral(parent: OralGeometry, parentNodeId: string, sourceId: string): OralGeometry {
  const explanation = Math.max(0, parent.explanation - 0.35), detail = Math.max(0, parent.detail - 0.15);
  const protectedSound = mnemonicProtection(parent) >= 0.55;
  return { ...parent, explanation, detail, roles: parent.roles.map(r => ({ ...r, label: detail < 0.5 ? r.role : r.label })),
    cadence: protectedSound ? parent.cadence : parent.cadence === 'parallel' ? 'echo' : 'parallel',
    ...(parent.mnemonic && !protectedSound ? { mnemonic: undefined } : {}),
    links: [{ parentNodeId, operator: 'descends_from', sourceId }] };
}
export function habitFromOral(g: OralGeometry): string {
  const a = g.roles[0]?.label, b = g.roles[1]?.label;
  if (!a || !b) return '';
  const operation = g.atoms[0]?.operation ?? 'bind';
  return `${g.modality === 'forbidden' ? 'hesitates before confusing' : g.regime === 'elegiac' ? 'quietly repeats the connection between' : operation === 'differentiate' ? 'pauses to distinguish' : 'keeps returning to the connection between'} ${a} and ${b}`;
}