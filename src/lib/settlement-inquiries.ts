// Field notes point at existing gaps and disagreements; they do not assign quests or invent lore.
import { characterName, type AmnesiacState } from './amnesiac';
import { ledgerOf } from './events';
import { conversationOf } from './followups';
import { eventQuestion } from './world-facts';
import { attendingOf, canPerceiveLayer, checkEvidenceForDiscovery, discoverNextCondition, isCrossDomainRecognition, isReaching, LAYER_DEPTHS, NAMING_PARTIAL, recordCrossDomainRecognition, CONDITION_EVIDENCE_REQUIREMENTS, type DiscoveryTrigger, type DismantlingEntry, type LayerDepth } from './attending';
import { rationalizePractice, SCHEMA_LABEL } from './schemas';
import { mindOf } from './mind';
import { pressureOf, CRITICAL_AT } from './drive-pressure';
import { buildCompendiumEntry, type CompendiumEntry } from './compendium';
import { propositionOf, contradicts } from './belief-web';
export type { DismantlingEntry } from './attending';

export type InquiryKind = 'Missing origins' | 'Broken chain' | 'Missing witness' | 'Competing explanations' | 'Rumors';
export interface SettlementInquiry { id: string; kind: InquiryKind; question: string; detail: string; residentId: string; communityId: string; eventId?: string | undefined; cite?: string; weight: number }
const cache = new WeakMap<AmnesiacState, SettlementInquiry[]>();
export function settlementInquiries(s: AmnesiacState, communityId?: string): SettlementInquiry[] {
  let all = cache.get(s);
  if (!all) {
    all = [];
    const history = ledgerOf(s);
    const readings = s.compendiumReadings ?? [];
    for (let i = 0; i < readings.length; i++) {
      const a = readings[i]?.entry;
      if (!a) continue;
      for (const reading of readings.slice(i + 1)) {
        const b = reading.entry;
        const difference = detectCompendiumContradiction(a, b);
        if (difference) all.push({ id: difference.id, kind: 'Competing explanations', question: `Why do you explain ${b.entityText} differently from ${a.residentName}?`, detail: difference.detail, residentId: b.residentId, communityId: b.communityId, weight: 12 });
      }
    }
    for (const g of s.world?.communities ?? []) {
      const people = s.characters.filter(c => c.communityId === g.id && c.diedAt === undefined);
      const first = people[0];
      if (!first) continue;
      for (const c of people) {
        const a = conversationOf(c)?.attention;
        if (a?.exhausted) all.push({ id: `gap:${c.id}:${a.entityId ?? a.object}`, kind: 'Broken chain', question: /^(why|how so|how come)[?.!]*$/i.test(a.question.trim()) ? a.domain === 'work' ? 'Who taught you your work?' : `What can you establish about ${a.object}?` : a.question, detail: `${characterName(c, 0)} reached the limit of their account of ${a.object}.`, residentId: c.id, communityId: g.id, eventId: a.domain === 'event' ? a.entityId : undefined, weight: 10 });
      }
      const local = history.filter(e => e.settlementId === g.id || (!e.settlementId && e.kind !== 'founding'));
      const dispute = [...local].reverse().find(e => e.arbitration && e.arbitration.pair.length >= 2 && e.arbitration.reasons && e.arbitration.reasons.length >= 2);
      if (dispute?.arbitration) {
        const c = people.find(p => dispute.arbitration?.pair.includes(p.id));
        if (c) all.push({ id: `competing:${dispute.id}`, kind: 'Competing explanations', question: eventQuestion(dispute), detail: `Two sides gave grounds about ${dispute.arbitration.domain}; a verdict need not settle their disagreement.`, residentId: c.id, communityId: g.id, eventId: dispute.id, cite: dispute.citation.cite, weight: 9 });
      }
      const event = [...local].reverse().find(e => !['birth', 'marriage', 'craft', 'trade', 'founding'].includes(e.kind));
      if (event) {
        const witness = people.find(c => event.witnesses?.includes(c.id));
        const c = witness ?? first;
        all.push({ id: `history:${g.id}:${event.id}`, kind: witness ? 'Missing origins' : 'Missing witness', question: eventQuestion(event), detail: `${g.name} · year ${event.year} · ${witness ? 'What happened is recorded. Its cause is still a question.' : 'No living local witness is named in this account.'}`, residentId: c.id, communityId: g.id, eventId: event.id, cite: event.citation.cite, weight: 7 });
      }
      const questioner = people.find(c => c.questions?.length);
      const q = questioner?.questions?.[0];
      if (questioner && q) all.push({ id: `question:${q.id}`, kind: 'Rumors', question: q.text.replace(/^(At|Concerning) [^:]+:\s*/, ''), detail: `${characterName(questioner, 0)} has raised a question in ${g.name}; no answer is assumed.`, residentId: questioner.id, communityId: g.id, cite: q.citation?.cite, weight: 6 });
    }
    all.sort((a, b) => b.weight - a.weight || a.id.localeCompare(b.id));
    cache.set(s, all);
  }
  const eligible = communityId ? all.filter(x => x.communityId === communityId) : all;
  // Keep different settlements and evidence visible rather than four copies of one episode.
  const selected: SettlementInquiry[] = [], used = new Set<string>(), kinds = new Set<InquiryKind>();
  const varied = eligible.filter(lead => { if (kinds.has(lead.kind)) return false; kinds.add(lead.kind); return true; });
  for (const lead of [...varied, ...eligible]) {
    const key = lead.eventId ?? lead.id;
    if (used.has(key)) continue;
    used.add(key); selected.push(lead);
    if (selected.length === 4) break;
  }
  return selected;
}
// ---- Dismantling: the same leads, taken apart layer by layer -----------------------------------

const entryCache = new WeakMap<AmnesiacState, DismantlingEntry[]>();
/** Derived from Field Notes leads; only which layers were investigated is saved. */
export function dismantlingEntries(s: AmnesiacState): DismantlingEntry[] {
  const hit = entryCache.get(s); if (hit) return hit;
  const done = new Set(attendingOf(s).investigated);
  const history = ledgerOf(s);
  const out = settlementInquiries(s).map(lead => {
    const c = s.characters.find(x => x.id === lead.residentId);
    const g = s.world?.communities.find(x => x.id === lead.communityId);
    const name = c ? characterName(c, 0) : 'the resident';
    const r = c ? rationalizePractice(s, c, lead.question) : undefined;
    const elder = c?.kin?.parents?.map(id => s.characters.find(x => x.id === id)).find(Boolean);
    const event = lead.eventId ? history.find(e => e.id === lead.eventId) : undefined;
    const observed = lead.id.startsWith('compendium:') ? (s.compendiumReadings ?? []).map(x => x.entry).filter(e => lead.id.includes(e.subjectKey)) : [];
    const text: Record<LayerDepth, string> = {
      surface: `${name} gives the account as everyone in ${g?.name ?? 'the settlement'} gives it.`,
      relational: `${name} answers this with certainty, then hesitates at the point of who first did it.`,
      generational: elder ? `${name} learned it from ${characterName(elder, 0)}, who never said where it came from.` : 'No elder is named; the practice arrived already old.',
      threshold: r ? `When the account ran out, they reached for a ${SCHEMA_LABEL[r.primary]} explanation, and it held.` : 'When the account ran out, nobody reached further; the gap was simply left.',
      origin: event ? `The earliest record: year ${event.year}, ${event.citation.cite}.` : lead.cite ? `The earliest record: ${lead.cite}.` : 'No record reaches further back; the origin is honestly unknown.',
    };
    if (observed.length) {
      text.surface = lead.detail;
      text.relational = observed.map(e => `${e.residentName} gives this account in ${e.communityName}.`).join(' ');
      text.generational = 'These accounts were heard separately; no common first teller has been established.';
      text.threshold = observed.flatMap(e => e.layers.filter(l => l.kind === 'mythic').map(l => `${e.residentName}: ${l.text} (${l.provenance})`)).join(' ') || 'The two accounts disagree; neither establishes a deeper explanation.';
      text.origin = 'The disagreement is observed speech, not a historical record of the origin.';
    }
    return { id: lead.id, title: lead.question, communityId: lead.communityId, communityName: g?.name ?? '', residentId: lead.residentId, question: lead.question, practice: lead.detail, myth: r?.claim, schema: r?.primary, layers: LAYER_DEPTHS.map(depth => ({ depth, description: text[depth], investigated: done.has(`${lead.id}|${depth}`) })) };
  });
  entryCache.set(s, out);
  return out;
}
const heroShadow = (s: AmnesiacState) => { const h = s.characters.find(c => !c.communityId); return { shadow: !!h && pressureOf(s, h) >= CRITICAL_AT }; };

/** Different local customs are not contradictions. Compare accounts of the SAME referent/practice. */
export function detectCompendiumContradiction(a: CompendiumEntry, b: CompendiumEntry): { id: string; detail: string } | undefined {
  if (a.residentId === b.residentId || a.subjectKey !== b.subjectKey) return undefined;
  for (const x of a.layers.filter(l => l.kind === 'institutional' || l.kind === 'mythic')) for (const y of b.layers.filter(l => l.kind === x.kind)) {
    const p = x.proposition, q = y.proposition;
    const explicit = p && q && p.subject === q.subject && p.predicate === q.predicate && p.value !== q.value;
    const px = propositionOf(x.text), py = propositionOf(y.text);
    if (explicit || px && py && contradicts(px, py)) return { id: `compendium:${a.subjectKey}:${[a.residentId, b.residentId].sort().join(':')}:${x.kind}`, detail: `${a.residentName} in ${a.communityName}: “${x.text}” ${b.residentName} in ${b.communityName}: “${y.text}” Neither account settles the other.` };
  }
  return undefined;
}
/** Only a real UI reading is saved, with its then-current provenance; never enters history. */
export function recordCompendiumReading(s: AmnesiacState, residentId: string, entityId: string, entityText: string): AmnesiacState {
  const c = s.characters.find(x => x.id === residentId);
  if (!c) return s;
  const entry = buildCompendiumEntry(s, c, entityId, entityText);
  const id = `${residentId}:${entry.subjectKey}:${hashEntry(entry)}`;
  if (s.compendiumReadings?.some(x => x.id === id)) return s;
  return { ...s, compendiumReadings: [...(s.compendiumReadings ?? []), { id, tick: s.world?.ticks ?? 0, entry }] };
}
const hashEntry = (entry: CompendiumEntry) => entry.layers.map(l => `${l.basisId}:${l.text}`).join('|');

/** Mark one layer investigated, then fire discovery and cross-domain recognition when earned. */
export function investigateLayer(s: AmnesiacState, entryId: string, depth: LayerDepth, trigger: DiscoveryTrigger = 'sustained_practice'): { state: AmnesiacState; discovered?: string | undefined; recognized?: string | undefined } {
  let dev = attendingOf(s);
  const entry0 = dismantlingEntries(s).find(e => e.id === entryId);
  if (!entry0 || !canPerceiveLayer(depth, dev.conditionsDiscovered)) return { state: s };
  const key = `${entryId}|${depth}`;
  if (!dev.investigated.includes(key)) dev = { ...dev, investigated: [...dev.investigated, key] };
  let state: AmnesiacState = { ...s, attending: dev };
  const entries = dismantlingEntries(state);
  let discovered: string | undefined, recognized: string | undefined;
  const ev = checkEvidenceForDiscovery(dev, entries, heroShadow(s), trigger);
  if (ev.ready && ev.nextCondition) { dev = discoverNextCondition(dev, ev.nextCondition); discovered = CONDITION_EVIDENCE_REQUIREMENTS[ev.nextCondition].reads; }
  const entry = entries.find(e => e.id === entryId)!;
  const match = isCrossDomainRecognition(entry, entries);
  if (match) { const before = dev.recognitions.length; dev = recordCrossDomainRecognition(dev, entry, match); if (dev.recognitions.length > before) recognized = `Same pattern as ${match.communityName}.`; }
  state = { ...state, attending: dev };
  return { state, discovered, recognized };
}

/** The naming-function: names what is already present. Below rapport 2 the resident stonewalls. */
export function applyNamingFunction(s: AmnesiacState, residentId: string, said: string): { state: AmnesiacState; reply: string; advanced: boolean; discovered?: string | undefined; recognized?: string | undefined } {
  const c = s.characters.find(x => x.id === residentId);
  const entry = dismantlingEntries(s).find(e => e.residentId === residentId);
  if (!c || !entry) return { state: s, reply: 'They look at you, unsure what you mean.', advanced: false };
  const trust = mindOf(s, c).trust;
  if (isReaching(said) || trust < NAMING_PARTIAL) return { state: s, reply: 'I’ve told you how it is done. That is all there is.', advanced: false };
  const dev = attendingOf(s);
  const layer = entry.layers.find(l => !l.investigated && canPerceiveLayer(l.depth, dev.conditionsDiscovered));
  if (!layer) return { state: s, reply: 'I don’t know any more than that. Truly — I’ve never had words for the rest.', advanced: false };
  const r = investigateLayer({ ...s, attending: { ...dev, namings: dev.namings + 1 } }, entry.id, layer.depth, 'thera_function');
  const reply = layer.depth === 'origin' ? `…I suppose it goes back further than anyone says. ${layer.description}` : `I don’t know that I’ve ever thought about why. ${layer.description}`;
  const state = { ...r.state, characters: r.state.characters.map(x => x.id === c.id ? { ...x, bonds: { ...x.bonds, player: (x.bonds?.['player'] ?? 0) + 1 } } : x) };
  return { state, reply, advanced: true, discovered: r.discovered, recognized: r.recognized };
}
