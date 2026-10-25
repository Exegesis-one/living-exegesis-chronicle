import type { AmnesiacState, CharacterCard } from './amnesiac';
import { characterName } from './amnesiac';
import { passageIn, playerCommunity, calculateIntelligibility, type CitationCoordinate } from './community-text';
import { characterReading, generationText, interpretiveFrame, readingForCitation, recursiveReading, retainReading } from './recursive-reading';
import { recordWorldEvent } from './events';
import { hash } from './library';
import { personName } from './naming';
export interface RebirthFragment { readonly sourceAddress: CitationCoordinate; readonly fragmentText: string; readonly passDepth: number; readonly communityOrigin: string; readonly tick: number }
export interface CarriedFragment { fragment: RebirthFragment; status: 'readable' | 'unknown' | 'sole-copy'; reading: string; divergenceNote: string }
export function extractFragments(s: AmnesiacState, c: CharacterCard): RebirthFragment[] {
  const r = characterReading(s, c); if (!r) return [];
  const deepest = r.passes.at(-1)?.output ?? r.finalOutput;
  const pool = deepest.mythicAccretions.length ? deepest.mythicAccretions : deepest.characterTraits.length ? deepest.characterTraits : deepest.obligations.length ? deepest.obligations : deepest.principles.length ? deepest.principles : deepest.relationships.length ? deepest.relationships : deepest.keywords;
  return [...new Set(pool)].slice(0, 2).map(fragmentText => Object.freeze({ sourceAddress: Object.freeze({ ...r.sourceAddress }), fragmentText, passDepth: r.depth, communityOrigin: r.passes.at(-1)?.communityId ?? c.communityId ?? '', tick: s.world?.ticks ?? 0 }));
}
/** Explicit death, never inferred from an incapacitating combat wound. Dead people remain in the archive. */
export function endLife(s: AmnesiacState, id: string): AmnesiacState {
  const c = s.characters.find(c => c.id === id); if (!c || c.diedAt !== undefined || !s.world) return s;
  const citation = c.memory?.citation ?? c.entries[0]?.citation; if (!citation) return s;
  const fragments = extractFragments(s, c), tick = s.world.ticks;
  const next = { ...s, characters: s.characters.map(x => x.id === id ? { ...x, diedAt: tick, rebirthFragments: fragments } : x),
    world: { ...s.world, communities: s.world.communities.map(g => ({ ...g, residents: g.residents.filter(r => r !== id) })) } };
  return recordWorldEvent(next, { id: `death-${id}`, year: Math.floor(tick / 12) + 1, tick, kind: 'death', text: `${characterName(c, 0)} died; ${fragments.length} fragments of their deepest reading remained`, citation, motifs: ['memory'], settlementId: c.communityId, witnesses: [id] });
}
export function fragmentIn(s: AmnesiacState, f: RebirthFragment, communityId: string): CarriedFragment {
  const g = s.world?.communities.find(g => g.id === communityId), origin = s.world?.communities.find(g => g.id === f.communityOrigin);
  if (!g) return { fragment: f, status: 'unknown', reading: '[fragment in unknown form]', divergenceNote: 'No local manuscript is available.' };
  const p = passageIn(g, f.sourceAddress);
  if (p?.currentForm === '[lost]') return { fragment: f, status: 'sole-copy', reading: f.fragmentText, divergenceNote: 'This passage is lost here. You carry its only surviving fragment, not a restored source sentence.' };
  const result = origin ? calculateIntelligibility(origin, g) : undefined;
  if (!p || (result && result.score < 0.25)) return { fragment: f, status: 'unknown', reading: '[fragment in unknown form]', divergenceNote: result ? `${result.degreeLabel} · ${(result.score * 100).toFixed(1)}% intelligible with its origin.` : 'Its origin can no longer be traced.' };
  const read = recursiveReading(g, f.sourceAddress, s.world?.ticks ?? 0, undefined, f.fragmentText);
  return { fragment: f, status: 'readable', reading: interpretiveFrame(read.finalOutput), divergenceNote: result?.degreeLabel ?? 'A fragment carried within its own tradition.' };
}
export function rebirth(s: AmnesiacState, id: string, communityId: string): AmnesiacState {
  const old = s.characters.find(c => c.id === id), g = s.world?.communities.find(g => g.id === communityId);
  if (!old || old.diedAt === undefined || old.rebornAs || !g || !s.world) return s;
  const citation = old.memory?.citation ?? old.entries[0]?.citation; if (!citation) return s;
  const fragments = (old.rebirthFragments ?? []).slice(0, 2);
  const newId = `reborn-${id}-${s.world.ticks}`;
  const baseReading = readingForCitation(s, g, citation.cite);
  const readable = fragments.filter(f => fragmentIn(s, f, g.id).status !== 'unknown').map(f => f.fragmentText).join('; ');
  const reading = baseReading && readable ? recursiveReading(g, baseReading.sourceAddress, s.world.ticks, undefined, readable) : baseReading;
  const text = generationText(reading, citation.text), name = personName(`${text} ${newId}`, hash(newId) % 7, undefined, Math.max(0, s.world.infill.findIndex(p => p.id === g.siteId))).name;
  const c: CharacterCard = { id: newId, communityId, entries: [{ section: 'Basics', field: 'Name', value: name, points: null, chapter: s.chapter, citation: { ...citation, note: text } }],
    ...(reading ? { reading } : {}), rebirthFragments: fragments, previousLifeId: id,
    kin: { lineage: name.split(' ').at(-1) ?? name, generation: 0, sex: hash(newId) % 2 ? 'f' : 'm', bornYear: Math.floor(s.world.ticks / 12) + 1 },
    memory: { text: reading?.finalOutput.principles[0] ?? 'The first words of this household', myth: reading?.finalOutput.mythicAccretions[0] ?? '', citation } };
  const characters = [...s.characters.map(x => x.id === id ? { ...x, rebornAs: newId } : x), c];
  // The player's next life becomes the current sheet; other archived people remain in place.
  const ordered = id === s.characters[0]?.id ? [c, ...characters.filter(x => x.id !== newId)] : characters;
  return { ...s, characters: ordered, playerCommunityId: id === s.characters[0]?.id ? communityId : s.playerCommunityId ?? playerCommunity(s)?.id ?? communityId,
    world: { ...s.world, communities: s.world.communities.map(x => x.id === communityId ? { ...retainReading(x, reading), residents: [...x.residents, newId] } : x) },
    journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading: `A returning fragment in ${g.name}`, text: `${name} carries ${fragments.length} fragments from ${characterName(old, 0)}.`, citation, tick: s.world.ticks }] };
}