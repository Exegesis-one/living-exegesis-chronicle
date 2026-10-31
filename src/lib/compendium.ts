import { excavate } from './counterform';
import { griefSpeech } from './counterform-speech';
// A resident's epistemic horizon projected as a dossier, never an omniscient encyclopedia.
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { categoryOf, knownConcepts, normalise } from './ontology';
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

export type CompendiumLayerKind = 'material' | 'social' | 'institutional' | 'mythic';
export interface CompendiumLayer { kind: CompendiumLayerKind; text: string; provenance: string; confidence: number; basisId: string; schema?: SchemaKind; proposition?: { subject: string; predicate: string; value: string } }
export interface LinkedTerm { entityId: string; text: string; kind: 'person' | 'place' | 'building' | 'specimen' | 'item' | 'concept' | 'practice' }
export interface CompendiumEntry { entityId: string; entityText: string; subjectKey: string; residentId: string; residentName: string; communityId: string; communityName: string; layers: CompendiumLayer[]; linkedTerms: LinkedTerm[]; illustration?: { entityId: string; kind: LinkedTerm['kind']; confidence: number } }
export interface CompendiumObservation { id: string; tick: number; entry: CompendiumEntry }
const jobOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? '';
export const subjectKeyOf = (t: string) => t.toLowerCase().replace(/^(?:the|a|an|our|my)\s+/, '').replace(/[^a-z\s'-]/g, '').trim().split(/\s+/).map(normalise).join(' ');
const matches = (text: string, subject: string) => subjectKeyOf(text).split(/\s+/).some(w => w.length > 2 && subject.split(/\s+/).includes(w));
export function epistemicTerms(s: AmnesiacState, c: CharacterCard): LinkedTerm[] {
  const g = s.world?.communities.find(x => x.id === (c.communityId ?? s.playerCommunityId));
  if (!g) return [];
  const site = s.world?.infill.find(x => x.id === g.siteId) ?? s.places.find(x => x.id === g.siteId);
  const ties = new Set([c.id, ...g.residents, ...Object.keys(c.bonds ?? {}), ...(c.kin?.parents ?? []), ...(c.attentional?.episodes.map(e => e.otherId) ?? [])]);
  const out: LinkedTerm[] = s.characters.filter(x => ties.has(x.id)).map(x => ({ entityId: x.id, text: characterName(x, 0), kind: 'person' }));
  out.push({ entityId: g.id, text: g.name, kind: 'place' });
  for (const p of s.places) out.push({entityId:p.id,text:p.name,kind:'place'});
  for (const b of s.world?.buildings ?? []) if (b.communityId === g.id) out.push({ entityId: b.id, text: b.name, kind: 'building' });
  for (const i of s.items ?? []) if (i.owner.kind === 'character' && ties.has(i.owner.id)) out.push({ entityId: i.id, text: i.name, kind: 'item' });
  if (site && s.places.length) for (const l of localLineages(s, site)) out.push({ entityId: l.id, text: l.name, kind: 'specimen' });
  for (const word of knownConcepts(jobOf(c), site?.terrain)) out.push({ entityId: `concept:${normalise(word)}`, text: word, kind: 'concept' });
  for (const tool of tradeKit(jobOf(c)).split(/,|\band\b/).map(t => t.trim()).filter(Boolean)) out.push({ entityId: `craft:${tool}`, text: tool, kind: 'concept' });
  for (const b of c.attentional?.beliefs ?? []) out.push({ entityId: `practice:${subjectKeyOf(b.practice)}`, text: b.practice, kind: 'practice' });
  for (const n of adoptedReplicators(s, c)) out.push({ entityId: n.id, text: n.domain === 'apparatus' ? n.payload.name : renderReplicator(s, n), kind: 'practice' });
  for (const word of Object.values(termsFor(heritageOf(c).id))) if (typeof word === 'string') out.push({entityId:`concept:${word.toLowerCase()}`,text:word,kind:'concept'});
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
    const replicator = adoptedReplicators(s, c).find(n => n.id === entityId);
    if (replicator) {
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
          linkedTerms: terms.filter(t => t.kind === 'person' && (t.entityId === replicator.originPersonId || t.entityId === position?.fromId)) };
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
  if (!layers.length) add('material', `I cannot give an account of ${entityText} from my own life${g ? ` in ${g.name}` : ''}.`, 'Knowledge boundary', 0, `unknown:${subject}`);
  const prose = layers.map(l => l.text).join(' ');
  const linkedTerms = terms.filter(t => t.entityId !== term?.entityId && matches(prose, subjectKeyOf(t.text)) && prose.toLowerCase().includes(t.text.toLowerCase())).filter((t, i, xs) => xs.findIndex(x => x.entityId === t.entityId) === i);
  return { entityId: term?.entityId ?? entityId, entityText: term?.text ?? entityText, subjectKey: term?.kind === 'concept' || term?.kind === 'practice' ? subject : term?.entityId ?? `unknown:${subject}`, residentId: c.id, residentName: characterName(c, 0), communityId: g?.id ?? '', communityName: g?.name ?? '', layers, linkedTerms,
    ...(term && ['person', 'place', 'building', 'specimen'].includes(term.kind) ? { illustration: { entityId: term.entityId, kind: term.kind, confidence: layers[0]?.confidence ?? 0.3 } } : {}) };
}