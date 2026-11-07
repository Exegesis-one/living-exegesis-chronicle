import { excavate } from './counterform';
import { griefSpeech } from './counterform-speech';
// A resident's epistemic horizon projected as a dossier, never an omniscient encyclopedia.
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { categoryOf, EVERYDAY, knownConcepts, normalise } from './ontology';
import { commonAnswer } from './common-knowledge';
import { webOf } from './belief-web';
import { communityClaimsOf } from './pass2-generation-tick';
import { localLineages } from './living-natural-history';
import { workMethod } from './work-method';
import { tradeKit } from './resident-items';
import { nicheOf } from './niche';
import { mindOf } from './mind';
import { hash } from './library';
import type { SchemaKind } from './schemas';
import { adoptedReplicators, ancestryOf, originDescription, renderReplicator } from './replicators';
import { customAccount } from './superstition';
import { perceptionOf, perceivedAccount } from './perception';
import { worldModelOf } from './sellarsian';
import { termsFor } from './folio-lexicon';
import { heritageOf } from './corpus-reasoning';
import { ledgerOf } from './events';
import { lineageAccount, lineageTerms } from './lineage-speech';
import { communityStratigraphy, sampleForLabel, type CommunityStratigraphy } from './cultural-archaeology';
import { translationDossier, vernacularOf, type TranslationDossier } from './translation-dossier';

export type CompendiumLayerKind = 'material' | 'social' | 'institutional' | 'mythic';
export interface CompendiumLayer { kind: CompendiumLayerKind; text: string; provenance: string; confidence: number; basisId: string; schema?: SchemaKind; proposition?: { subject: string; predicate: string; value: string } }
/** How a thing entered this mind: worked/seen/owned, passed on by someone, or kept without any remembered source. */
export type ContactKind = 'direct' | 'inherited' | 'fossil';
export interface Contact { kind: ContactKind; why: string }
export interface LinkedTerm { entityId: string; text: string; kind: 'person' | 'place' | 'building' | 'specimen' | 'item' | 'concept' | 'practice'; contact?: Contact }
export interface CompendiumEntry { entityId: string; entityText: string; subjectKey: string; residentId: string; residentName: string; communityId: string; communityName: string; layers: CompendiumLayer[]; linkedTerms: LinkedTerm[]; contact?: Contact; illustration?: { entityId: string; kind: LinkedTerm['kind']; confidence: number }; dossier?: TranslationDossier; archaeology?: { st: CommunityStratigraphy; focusSeedId?: string } }
export interface CompendiumObservation { id: string; tick: number; entry: CompendiumEntry }
const jobOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? '';
export const subjectKeyOf = (t: string) => t.toLowerCase().replace(/^(?:the|a|an|our|my)\s+/, '').replace(/[^a-z\s'-]/g, '').trim().split(/\s+/).map(normalise).join(' ');
const matches = (text: string, subject: string) => subjectKeyOf(text).split(/\s+/).some(w => w.length > 2 && subject.split(/\s+/).includes(w));
const EVERYDAY_SET = new Set(EVERYDAY);

/**
 * A Lived Mind: every term needs a contact path (kin, meeting, ownership, own work,
 * home ground, transmission). Universal dictionary words never enter the horizon,
 * so absence is meaningful and each listed thing can answer "how did it get here?".
 */
export function epistemicTerms(s: AmnesiacState, c: CharacterCard): LinkedTerm[] {
  const g = s.world?.communities.find(x => x.id === (c.communityId ?? s.playerCommunityId));
  if (!g) return [];
  const site = s.world?.infill.find(x => x.id === g.siteId) ?? s.places.find(x => x.id === g.siteId);
  const job = jobOf(c), log = c.life?.log ?? [];
  const out: LinkedTerm[] = [], seen = new Set<string>();
  const add = (t: LinkedTerm) => { const key = `${t.kind}:${t.entityId}`, label = `${t.kind}:${t.text.toLowerCase()}`; if (seen.has(key) || (t.kind === 'practice' && seen.has(label))) return; seen.add(key); seen.add(label); out.push(t); };
  // People: own self, kin, bonds, meetings, then fellow residents of the same ground.
  const kinWhy = new Map<string, string>();
  for (const p of c.kin?.parents ?? []) kinWhy.set(p, 'Parent');
  if (c.kin?.spouseId) kinWhy.set(c.kin.spouseId, 'Spouse');
  for (const ch of c.kin?.children ?? []) kinWhy.set(ch, 'Child');
  add({ entityId: c.id, text: characterName(c, 0), kind: 'person', contact: { kind: 'direct', why: 'Themself' } });
  for (const x of s.characters) {
    if (x.id === c.id) continue;
    const bond = c.bonds?.[x.id];
    const met = c.attentional?.episodes.find(e => e.otherId === x.id);
    const receipt = c.oralReceipts?.find(r => r.fromId === x.id);
    const encounter = [...(c.recollections ?? []), ...(c.lasting ?? [])].find(r => r.withId === x.id);
    const witnessed = ledgerOf(s).find(e => e.witnesses?.includes(c.id) && e.witnesses.includes(x.id));
    const why = kinWhy.get(x.id) ?? (receipt ? `Told them a form in year ${receipt.year}` : encounter ? 'A retained encounter' : witnessed ? `Shared witness in year ${witnessed.year}` : bond !== undefined && bond !== 0 ? (bond > 0 ? 'A tie of trust built through meetings' : 'A grievance from past dealings') : met ? 'Met and remembered' : '');
    if (why) add({ entityId: x.id, text: characterName(x, 0), kind: 'person', contact: { kind: 'direct', why } });
  }
  add({ entityId: g.id, text: g.name, kind: 'place', contact: { kind: 'direct', why: 'Home community' } });
  for (const p of s.places) if (p.name && (p.id === g.siteId || log.some(e => e.text.includes(p.name)))) add({ entityId: p.id, text: p.name, kind: 'place', contact: { kind: 'direct', why: p.id === g.siteId ? 'Home ground' : 'Named in their own life' } });
  for (const b of s.world?.buildings ?? []) if (b.communityId === g.id) add({ entityId: b.id, text: b.name, kind: 'building', contact: { kind: 'direct', why: b.builderId === c.id ? 'Built it' : `Stands in ${g.name}` } });
  // Possessions: only what they actually hold, with the acquisition the item itself records.
  for (const i of s.items ?? []) if (i.owner.kind === 'character' && i.owner.id === c.id) add({ entityId: i.id, text: i.name, kind: 'item', contact: { kind: 'direct', why: i.description.split('. ').slice(1, 2).join('').replace(/\.$/, '') || 'In their keeping' } });
  if (site && s.places.length) for (const l of localLineages(s, site)) add({ entityId: l.id, text: l.name, kind: 'specimen', contact: { kind: 'direct', why: `Lives on the ground around ${g.name}` } });
  // Concepts enter through recorded work, not an occupation/terrain dictionary or kit.
  if (job && log.some(e => e.kind === 'craft' || e.kind === 'environment')) add({ entityId: `concept:${job}`, text: job, kind: 'concept', contact: { kind: 'direct', why: 'Practised in their retained work log' } });
  for (const b of c.attentional?.beliefs ?? []) add({ entityId: `practice:${subjectKeyOf(b.practice)}`, text: b.practice, kind: 'practice', contact: b.status === 'received' ? { kind: 'inherited', why: 'Received from another' } : { kind: 'direct', why: 'Their own reading' } });
  for (const r of [...(c.oralReceipts ?? [])].sort((a, b) => Number(!!b.habit) - Number(!!a.habit) || a.tick - b.tick)) if (r.accepted) {
    const giver = s.characters.find(p => p.id === r.fromId);
    add({ entityId: r.nodeId, text: r.words, kind: 'practice', contact: { kind: 'inherited', why: `Heard in year ${r.year}${giver ? ` from ${characterName(giver, 0)}` : '; giver name lost'}` } });
  }
  for (const n of adoptedReplicators(s, c)) {
    const from = c.cultural?.positions[n.id]?.fromId, source = from ? s.characters.find(x => x.id === from) : undefined;
    const receipt = c.oralReceipts?.find(r => r.nodeId === n.id);
    if (n.domain === 'etiology' && n.payload.oral && !receipt && n.originPersonId !== c.id) continue;
    const contact: Contact = n.originPersonId === c.id ? { kind: 'direct', why: 'Their own making' } : source ? { kind: 'inherited', why: `Received from ${characterName(source, 0)}` } : { kind: 'fossil', why: 'Kept, but nobody remembers who passed it on' };
    add({ entityId: n.id, text: n.domain === 'apparatus' ? n.payload.name : renderReplicator(s, n), kind: 'practice', contact });
  }
  // Vernacular sound-words inside names of things they actually hold or live beside.
  for (const t of [...out]) if (t.kind === 'item' || t.kind === 'building') {
    const v = vernacularOf(t.text);
    if (v) add({ entityId: `vernacular:${v.toLowerCase()}`, text: v, kind: 'concept', contact: { kind: 'direct', why: `A local word in the name ${t.text}` } });
  }
  
  return out;
}
export function illustrationFidelity(confidence: number): 'full' | 'simplified' | 'sketch' {
  return confidence >= 0.8 ? 'full' : confidence >= 0.4 ? 'simplified' : 'sketch';
}
export function buildCompendiumEntry(s: AmnesiacState, c: CharacterCard, entityId: string, entityText: string, rapport = mindOf(s, c).trust): CompendiumEntry {
  const g = s.world?.communities.find(x => x.id === (c.communityId ?? s.playerCommunityId));
  const subject = subjectKeyOf(entityText);
  const terms = epistemicTerms(s, c);
  const exact = terms.find(t => t.entityId === entityId);
  const concrete = s.characters.some(x=>x.id===entityId) || s.places.some(x=>x.id===entityId) || s.world?.buildings?.some(x=>x.id===entityId) || s.world?.communities.some(x=>x.id===entityId) || s.items?.some(x=>x.id===entityId);
  const term = exact ?? (concrete ? undefined : terms.find(t => subjectKeyOf(t.text) === subject));
  const layers: CompendiumLayer[] = [];
  const add = (kind: CompendiumLayerKind, text: string, provenance: string, confidence: number, basisId: string, schema?: SchemaKind, proposition?: CompendiumLayer['proposition']) => layers.push({ kind, text, provenance, confidence, basisId, ...(schema ? { schema } : {}), ...(proposition ? { proposition } : {}) });
  const b = term?.kind === 'building' ? s.world?.buildings?.find(x => x.id === term.entityId) : undefined;
  const p = term?.kind === 'person' ? s.characters.find(x => x.id === term.entityId) : undefined;
  const item = term?.kind === 'item' ? s.items?.find(x => x.id === term.entityId) : undefined;
  const ownJob = jobOf(c);
  const home = s.world?.infill.find(x => x.id === g?.siteId) ?? s.places.find(x => x.id === g?.siteId);
  if (g && term) {
    const oralReceipt = [...(c.oralReceipts ?? [])].filter(r => r.nodeId === entityId && r.accepted).sort((a, b) => Number(!!b.habit) - Number(!!a.habit) || a.tick - b.tick)[0];
    if (oralReceipt) {
      const giver = s.characters.find(p => p.id === oralReceipt.fromId);
      add('social', oralReceipt.words, `Actually heard in year ${oralReceipt.year}${giver ? ` from ${characterName(giver, 0)}` : ''}`, 0.85, oralReceipt.id);
      if (oralReceipt.performance) add('social', `${oralReceipt.performance.kind === 'nursery' ? 'Nursery telling' : oralReceipt.performance.kind === 'work' ? 'Work chant' : oralReceipt.performance.kind === 'mourning' ? 'Shared lament' : 'Festival refrain'}: ${oralReceipt.performance.audienceCount} present, ${oralReceipt.performance.singerIds.length} carrying the words.`, `Actual performance in year ${oralReceipt.year}; ${oralReceipt.reinforcement?.repetitions ?? 1} retained repetitions`, 0.85, oralReceipt.performance.id);
      if (oralReceipt.geometry.mnemonic && oralReceipt.geometry.explanation === 0) add('social', 'The sound is kept; the explanation is no longer carried by this version.', 'Inherited sound, not remembered history', 0.85, oralReceipt.id);
      if (oralReceipt.habit) add('social', oralReceipt.habit, `Response to that telling at age ${oralReceipt.age}`, 0.85, oralReceipt.id);
      return { entityId, entityText: oralReceipt.words, subjectKey: entityId, residentId: c.id, residentName: characterName(c, 0), communityId: g.id, communityName: g.name, layers, linkedTerms: giver ? terms.filter(t => t.entityId === giver.id) : [], ...(term.contact ? { contact: term.contact } : {}) };
    }
    const replicator = adoptedReplicators(s, c).find(n => n.id === entityId);
    if (replicator) {
      if (replicator.domain === 'etiology' && replicator.payload.oral) {
        const r = c.oralReceipts?.find(r => r.nodeId === replicator.id);
        const giver = s.characters.find(p => p.id === r?.fromId);
        add('social', r?.words ?? renderReplicator(s, replicator), r ? `Actually heard in year ${r.year}${giver ? ` from ${characterName(giver, 0)}` : ''}` : 'Witness’s own reading, not established cause', 0.85, r?.id ?? replicator.id);
        if (r?.habit) add('social', r.habit, `Response to that telling at age ${r.age}`, 0.85, r.id);
        if (replicator.originPersonId === c.id) add('mythic', originDescription(s, replicator), 'Witness record, not proof of interpretation', 0.8, replicator.payload.eventId);
        return { entityId: replicator.id, entityText, subjectKey: replicator.id, residentId: c.id, residentName: characterName(c, 0), communityId: g.id, communityName: g.name, layers, linkedTerms: giver ? terms.filter(t => t.entityId === giver.id) : [], ...(term.contact ? { contact: term.contact } : {}) };
      }
      const position = c.cultural?.positions[replicator.id];
      const source = s.characters.find(p => p.id === position?.fromId);
      add(replicator.domain === 'etiology' ? 'mythic' : replicator.domain === 'precedent' ? 'institutional' : 'social', renderReplicator(s, replicator), `${source ? `Received from ${characterName(source, 0)}` : 'Own recorded version'} — ${originDescription(s, replicator)}${replicator.domain === 'etiology' ? ' — not established cause' : ''}`, replicator.domain === 'etiology' ? 0.4 : 0.7, replicator.id);
      if (replicator.domain === 'counterform') {
        if (replicator.payload.species === 'grief') {
          const speech = griefSpeech(s, c, replicator, true);
          add('social', speech.body, `${speech.voice} voice · ${speech.knowledge === 'remembered' ? 'Witness memory' : speech.knowledge === 'reported' ? 'Attributed fragment' : 'Inherited form; origin unknown to speaker'}`, speech.knowledge === 'remembered' ? 0.9 : 0.5, `speech:${replicator.id}:${c.id}`);
        }
        // Residents know the living layer only; strata below come from the ledger and the spine.
        for (const layer of excavate(s, replicator)) add(layer.missing ? 'mythic' : 'social', layer.text, `${layer.label}${layer.year !== undefined ? ` · year ${layer.year}` : ''}`, layer.missing ? 0.2 : 0.7, `${replicator.id}:${layer.label}`);
        // A saying is an exact referent: shared words such as "water" must not import
        // unrelated work, customs, player questions or conjectures into its archaeology.
        return { entityId: replicator.id, entityText, subjectKey: replicator.id, residentId: c.id, residentName: characterName(c, 0), communityId: g.id, communityName: g.name, layers,
          linkedTerms: terms.filter(t => t.kind === 'person' && (t.entityId === replicator.originPersonId || t.entityId === position?.fromId)), ...(term.contact ? { contact: term.contact } : {}) };
      }
      if (replicator.domain === 'apparatus') {
        const install = g.apparatuses?.find(i => i.nodeId === replicator.id);
        add('material', `${install ? `Installed locally; ${install.operations} paid operations recorded` : 'Known design; no local installation recorded'}. It needs ${replicator.payload.material}, ${replicator.payload.maintenance} per operation, and a completed ${replicator.payload.building}.`, 'Local apparatus records, not an automatic benefit', 0.9, `installation:${replicator.id}`);
        add('institutional', `Designed for ${replicator.payload.niche.toLowerCase()}; attention favours ${replicator.payload.medium}. Dependence: ${replicator.payload.dependencies.length} held craft ${replicator.payload.dependencies.length === 1 ? 'lineage' : 'lineages'}.`, 'Recorded design requirements, not authority', 0.8, `design:${replicator.id}`);
        for (const ancestor of ancestryOf(s, replicator).filter(n => n.id !== replicator.id)) add(ancestor.domain === 'etiology' ? 'mythic' : 'social', renderReplicator(s, ancestor), `Ancestral ${ancestor.domain} · ${originDescription(s, ancestor)}${ancestor.domain === 'etiology' ? ' · interpretation, not proven cause' : ''}`, ancestor.domain === 'etiology' ? 0.35 : 0.7, ancestor.id);
      }
    }
    if (b) {
      const maker = s.characters.find(x => x.id === b.builderId);
      const trade = maker ? jobOf(maker) : '';
      const method = workMethod(trade || b.use || b.kind);
      add('material', `${b.name}: ${trade ? `the ${trade}'s hands` : 'the people working here'} ${method.action}. ${method.condition.replace(/^./, x => x.toUpperCase())} matters here.`, maker?.id === c.id || trade === ownJob ? 'Own work' : 'Seen locally', maker?.id === c.id || trade === ownJob ? 0.9 : 0.65, b.id);
      if (maker) add('social', `${characterName(maker, 0)} ${maker.diedAt === undefined ? 'works' : 'worked'} at ${b.name}, for ${b.use ?? b.kind}.`, 'Known maker', 0.8, maker.id);
    } else if (p) {
      const pg = s.world?.communities.find(x => x.id === p.communityId);
      add('material', `${characterName(p, 0)} ${jobOf(p) ? `does the ${jobOf(p)}'s work` : 'lives'}${pg ? ` in ${pg.name}` : ''}.`, 'Known neighbour', 0.9, p.id);
      const bond = c.bonds?.[p.id] ?? 0;
      if (bond) add('social', bond > 0 ? 'I look for a familiar ally in their words.' : 'I watch their promises closely; there is grievance between us.', 'Personal relationship, not a verdict', 0.6, `bond:${c.id}:${p.id}`);
      for(const posit of worldModelOf(s,c).posits.filter(n=>n.aboutId===p.id).slice(0,5)) add('social',posit.claim,`${posit.intake ?? 'Inherited'} personal interpretation · ${posit.heritage}`,posit.confidence,posit.id);
    } else if (term.entityId.startsWith('vernacular:')) {
      const named = terms.filter(t => (t.kind === 'item' || t.kind === 'building') && vernacularOf(t.text) === term.text);
      add('material', `A word of ${g.name}'s speech, heard in the name${named.length === 1 ? '' : 's'} ${named.map(t => t.text).join(', ')}. It has no English equal; the nearest plain words leave things out.`, 'Local naming sound, not a definition', 0.6, term.entityId);
    } else if (item) {
      add('material', item.description, item.owner.id === c.id ? 'Own possession' : 'Seen locally', item.owner.id === c.id ? 0.9 : 0.6, item.id);
    } else if (term.kind === 'place') {
      const targetCommunity = s.world?.communities.find(x => x.id === term.entityId);
      const targetId = targetCommunity?.siteId ?? term.entityId;
      const site = s.world?.infill.find(x => x.id === targetId) ?? s.places.find(x => x.id === targetId);
      if (site) add('material', site.description, site.id===home?.id ? 'Home ground' : 'Charted account, not personal observation', site.id===home?.id ? 0.9 : 0.5, site.id);
      const neighbours = s.characters.filter(x => g.residents.includes(x.id) && x.diedAt === undefined).slice(0, 3);
      if (neighbours.length) add('social', `${neighbours.map(x => characterName(x, 0)).join(', ')} live in ${g.name}.`, 'Neighbours', 0.85, g.id);
    } else if (term.kind === 'specimen' && home) {
      const l = localLineages(s, home).find(x => x.id === term.entityId);
      if (l) {
        const perception = perceptionOf(s,c,l.name,l);
        add('material', `${l.name} lives on the ${l.habitat} ground near ${g.name}. ${perceivedAccount(l,perception)}`, `Local familiarity · ${perception.disposition} · expertise ${Math.round(perception.expertise*100)}%`, 0.5 + perception.expertise * 0.4, l.id);
        for (const source of perception.sources) add('social',source.text,source.basis,0.6,`perception:${hash(source.basis)}`);
        if (perception.mythic) add('mythic', `I associate this creature's likeness with our ${perception.schema} customs; its altered shape in my account is not a new species.`, `Personal projection · pressure depth ${perception.depth.toFixed(2)}, not a record`,0.35,`projection:${l.id}:${c.id}`,perception.schema);
      }
    } else {
      const posits = worldModelOf(s,c).posits.filter(p=>matches(`${p.term} ${p.claim}`,subject));
      for (const p of posits.slice(0,3)) add('social',p.claim,`${p.intake ?? 'Inherited'} interpretation · ${p.heritage}`,p.confidence,p.id);
      const method = workMethod(ownJob);
      if (matches(`${method.action} ${method.condition} ${tradeKit(ownJob)}`, subject)) add('material', `In my ${ownJob} work I ${method.action}. It depends on ${method.condition}. I use ${tradeKit(ownJob)}.`, 'Own work', 0.85, `craft:${ownJob}:${subject}`);
      const cat = categoryOf(subject.split(/\s+/).at(-1) ?? subject);
      if (!layers.length && cat && cat !== 'action' && cat !== 'relation') add('material', commonAnswer(s, c, subject, cat, `What do you know about ${entityText}?`).join(' '), 'Everyday experience', 0.65, term.entityId);
      if (layers.length) {
        const lens=perceptionOf(s,c,entityText);
        for(const source of lens.sources) add('social',source.text,source.basis,0.55,`personal:${hash(source.basis)}`);
      }
    }
    for (const custom of g.customs.filter(x => term.kind === 'place' || matches(x.text, subject))) {
      add('social', custom.text, 'Local practice', 0.7, `custom:${hash(custom.text)}`);
      if (custom.atomic) {
        const account = customAccount(custom.atomic, g.atomic?.history);
        add('mythic', account.explanation, `${account.stage} — pressure depth ${account.depth.toFixed(2)}; founding reading ${custom.atomic.atoms.citation.cite}, not established cause`, 0.35, custom.atomic.id, custom.atomic.schema);
      }
    }
    if (rapport >= 2) for (const n of webOf(s, c).nodes.filter(n => n.id.startsWith('event:') && (n.ground.kind === 'witnessed' || n.ground.kind === 'heard') && matches(n.claim, subject)))
      add('institutional', `${n.claim}. ${n.ground.text}.`, n.ground.kind === 'heard' ? 'Attributed account' : 'Witnessed account', n.confidence, n.id);
    for (const belief of c.attentional?.beliefs.filter(x => term.kind === 'place' || matches(x.practice, subject)) ?? [])
      add('mythic', belief.rationalization.claim, belief.status === 'received' ? 'Received belief — not a record' : 'Personal interpretation — not a record', 0.55, belief.id, belief.rationalization.primary,
        { subject: subjectKeyOf(belief.practice), predicate: 'explains practice', value: belief.rationalization.claim });
    const claims = communityClaimsOf(s, g).filter(claim => term.kind === 'place' || term.kind === 'person' && p?.communityId === g.id || claim.linkedEntityIds.includes(entityId) || matches(claim.originalBasis ?? '', subject) || b && nicheOf(claim.originalBasis ?? '')?.building === b.use);
    for (const claim of claims) add('mythic', claim.claim, 'Community interpretation — not a record', claim.confidence, claim.id, claim.schemaId);
  }
  if (entityId.startsWith('lineage:')) { const lt = lineageTerms(s, c).find(x => `lineage:${x.seedId}` === entityId); if (lt) add('social', lineageAccount(s, c, lt), 'Personal account — not a record', 0.5, entityId); }
  if (!layers.length) add('material', `I cannot give an account of ${entityText} from my own life${g ? ` in ${g.name}` : ''}.`, 'Knowledge boundary', 0, `unknown:${subject}`);
  const prose = layers.map(l => l.text).join(' ');
  const linkedTerms = terms.filter(t => t.entityId !== term?.entityId && matches(prose, subjectKeyOf(t.text)) && prose.toLowerCase().includes(t.text.toLowerCase())).filter((t, i, xs) => xs.findIndex(x => x.entityId === t.entityId) === i);
  const vern = term?.entityId.startsWith('vernacular:') || ((term?.kind === 'item' || term?.kind === 'building') && vernacularOf(term.text));
  const dossier = g && vern ? translationDossier(s, g, term?.kind === 'item' ? 'commodity' : term?.kind === 'building' ? 'property' : undefined) : undefined;
  const st = g ? communityStratigraphy(s, g) : undefined, focus = st ? sampleForLabel(st, term?.text ?? entityText) : undefined;
  const archaeology = st && (focus || term?.kind === 'place') ? { st, ...(focus ? { focusSeedId: focus.seedId } : {}) } : undefined;
  return { entityId: term?.entityId ?? entityId, entityText: term?.text ?? entityText, subjectKey: term?.kind === 'concept' || term?.kind === 'practice' ? subject : term?.entityId ?? `unknown:${subject}`, residentId: c.id, residentName: characterName(c, 0), communityId: g?.id ?? '', communityName: g?.name ?? '', layers, linkedTerms, ...(term?.contact ? { contact: term.contact } : {}),
    ...(term && ['person', 'place', 'building', 'specimen'].includes(term.kind) ? { illustration: { entityId: term.entityId, kind: term.kind, confidence: layers[0]?.confidence ?? 0.3 } } : {}), ...(dossier ? { dossier } : {}), ...(archaeology ? { archaeology } : {}) };
}