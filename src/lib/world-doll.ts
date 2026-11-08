/**
 * Paper dolls for the real saved world. Every layer is read from the resident's own record:
 * age (kin), trade (Occupation), held materials (livelihood stores), owned item cards, and the
 * ground of their settlement. Nothing is chosen for looks; the `why` names the source.
 */
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { Doll, Layer } from './paper-doll';
import { ageOf } from './biography';

const occ = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? '';
function hash(s: string) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const pick = <T,>(a: T[], h: number, salt: number) => a[(h >>> (salt * 3)) % a.length]!;

export function terrainOf(s: AmnesiacState, communityId?: string): string {
  const com = s.world?.communities.find(c => c.id === communityId);
  return s.world?.infill.find(i => i.id === com?.siteId)?.terrain ?? 'plain';
}

const HEAVY = /dig|ditch|haul|quarr|mason|plough|farm|smith|miner|delv|hew|cutter|reeve|dyke|digger|labour/i;
const CLOTH = /weav|spin|dye|tailor|fuller|sew|loom/i;
const RECKON = /clerk|scribe|count|tally|reckon|ledger|steward|priest|keeper/i;
const OFFICE = /reeve|elder|head|warden|judge|arbiter|chief|steward/i;

export function dollOf(s: AmnesiacState, c: CharacterCard, scholar = false): Doll {
  const h = hash(c.id);
  const age = Number(ageOf(c, s)) || 30;
  const trade = occ(c);
  const terrain = terrainOf(s, c.communityId);
  const wet = /marsh|fen|river|coast/.test(terrain);
  const stores = c.life?.stores ?? {};
  const has = (m: string) => ((stores as Record<string, number>)[m] ?? 0) > 0;
  const items = (s.items ?? []).filter(i => i.owner.id === c.id);
  const layers: Layer[] = [];
  const heavy = HEAVY.test(trade);
  const build: Doll['build'] = age < 14 ? 'child' : age > 55 && heavy ? 'stooped' : heavy ? 'broad' : scholar ? 'upright' : 'slight';

  layers.push(has('fleece')
    ? { slot: 'legs', kind: 'breeches', ink: 'toca-wood-dark', why: 'wool from the fleece this household keeps' }
    : has('pelt') ? { slot: 'legs', kind: 'breeches', ink: 'toca-wood', why: 'hide from pelts in the household store' }
    : { slot: 'legs', kind: 'breeches', ink: 'indigo', why: scholar ? 'cloth brought from elsewhere' : 'cloth bought in, nothing raw to make it from' });
  layers.push(scholar ? { slot: 'feet', kind: 'shoes', ink: 'toca-line', why: 'long walking on roads' }
    : wet && (heavy || age >= 14) ? { slot: 'feet', kind: 'tall-boots', ink: 'toca-line', why: `the ground here is ${terrain}; feet are kept dry` }
    : age < 14 ? { slot: 'feet', kind: 'bare', ink: 'toca-line', why: 'a child; shoes are not wasted on growing feet' }
    : { slot: 'feet', kind: 'shoes', ink: 'toca-line', why: `dry ${terrain} ground` });
  layers.push({ slot: 'top', kind: 'tunic', ink: scholar ? 'indigo' : pick(['toca-teal', 'toca-plum', 'toca-mustard', 'toca-moss'], h, 1), why: scholar ? 'travelling cloth, not woven here' : 'household cloth' });
  if (CLOTH.test(trade)) layers.push({ slot: 'over', kind: 'apron', ink: 'toca-white', why: `apron for the work of a ${trade.toLowerCase()}` });
  if (heavy && wet) layers.push({ slot: 'mark', kind: 'silt-hem', ink: 'toca-mud', why: `${terrain} mud dried on the hem from ${trade.toLowerCase()} work` });
  if (heavy && has('pelt')) layers.push({ slot: 'over', kind: 'shoulder-pad', ink: 'toca-wood', why: 'leather pad where loads rest' });
  layers.push(/marsh|fen/.test(terrain) && !scholar ? { slot: 'belt', kind: 'reed-sash', ink: 'toca-mustard', why: 'plaited reed from the wet ground' } : { slot: 'belt', kind: 'belt', ink: 'toca-wood-dark', why: 'leather strap' });
  if (age > 55) layers.push({ slot: 'head', kind: 'shawl', ink: has('fleece') ? 'indigo' : 'toca-plum', why: `${age} years old; the wind is felt` });
  else if (OFFICE.test(trade)) layers.push({ slot: 'head', kind: 'brim', ink: 'toca-line', why: `marks the office of ${trade.toLowerCase()}` });
  else if (scholar) layers.push({ slot: 'head', kind: 'hood', ink: 'toca-moss', why: 'rain on the road' });
  if (scholar) layers.push({ slot: 'prop', kind: 'satchel', ink: 'toca-wood', why: 'everything the Scholar owns' });
  else if (OFFICE.test(trade) && heavy) layers.push({ slot: 'prop', kind: 'rod', ink: 'toca-wood', why: `${trade}'s measuring rod` });
  else if (RECKON.test(trade)) layers.push({ slot: 'prop', kind: 'tablet', ink: 'toca-iron', why: 'tally slate for reckoning' });
  else if (items.some(i => i.kind === 'tool' && /iron|metal|pin/i.test(i.description))) layers.push({ slot: 'prop', kind: 'pin', ink: 'toca-iron', why: `carries their own ${items.find(i => i.kind === 'tool')!.name}` });
  const mood = (c.life?.morale ?? 0.5) < 0.35 ? 'worried' : (c.life?.morale ?? 0.5) > 0.7 ? 'curious' : 'calm';
  return {
    id: c.id, build, mood, layers,
    hair: age > 55 ? 'bun' : pick(['crop', 'curls', 'braids', 'tuft', 'bun'], h, 2),
    hairInk: age > 55 ? 'toca-white' : pick(['toca-wood-dark', 'toca-line', 'toca-fire', 'toca-mustard'], h, 3),
    skin: pick(['toca-skin-1', 'toca-skin-2', 'toca-skin-3'], (c.kin?.lineage ? hash(c.kin.lineage) : h), 4),
  };
}
