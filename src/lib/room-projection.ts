// Room-first projection: the saved world is the objective tree; a room is only where the Scholar's eyes are.
// Pure and read-only. Nothing here is saved or invented: households follow real builder/kin edges,
// props are real item cards, and furnishing materials follow the site's terrain.
import { characterName, type AmnesiacState, type CharacterCard, type SettlementBuilding } from './amnesiac';
import type { ItemCard } from './inventory';
import { hash } from './library';

export const ROOM_W = 11, ROOM_H = 8;
export type Fixture = 'hearth' | 'window' | 'door' | 'shelf' | 'bed' | 'bench';
export interface RoomProp { id: string; x: number; y: number; kind: 'item' | 'fixture'; fixture?: Fixture; item?: ItemCard }
export interface RoomOccupant { id: string; x: number; y: number; card: CharacterCard; name: string }
export interface CompiledRoom { buildingId: string; communityId: string; terrain: string; floor: 'turf' | 'plank' | 'flag' | 'sand'; props: RoomProp[]; occupants: RoomOccupant[]; spawn: { x: number; y: number } }

const occupation = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? '';
const living = (s: AmnesiacState) => s.characters.filter(c => c.diedAt === undefined);
export const protagonistOf = (s: AmnesiacState) => s.characters.find(c => !c.communityId && c.diedAt === undefined);

/** A resident lives where they built a shelter, else where a parent or spouse did; no other housing rule. */
export function homeOf(s: AmnesiacState, c: CharacterCard): SettlementBuilding | undefined {
  const shelters = (s.world?.buildings ?? []).filter(b => b.kind === 'shelter' && b.completedTick !== undefined && b.state !== 'ruined');
  const by = (id?: string) => id ? shelters.find(b => b.builderId === id) : undefined;
  return by(c.id) ?? by(c.kin?.parents?.[0]) ?? by(c.kin?.parents?.[1]) ?? by(c.kin?.spouseId);
}

/** The opening coordinate: the protagonist's family shelter, else the first finished shelter of their community. */
export function openingBuilding(s: AmnesiacState): SettlementBuilding | undefined {
  const me = protagonistOf(s);
  const own = me ? homeOf(s, me) : undefined;
  if (own) return own;
  const shelters = (s.world?.buildings ?? []).filter(b => b.kind === 'shelter' && b.completedTick !== undefined);
  return shelters.find(b => b.communityId === s.playerCommunityId) ?? shelters[0];
}

const FLOOR: Record<string, CompiledRoom['floor']> = { marsh: 'turf', fen: 'turf', river: 'plank', forest: 'plank', mountain: 'flag', hill: 'flag', coast: 'sand', desert: 'sand' };

export function compileRoom(s: AmnesiacState, buildingId: string): CompiledRoom | null {
  const b = s.world?.buildings?.find(x => x.id === buildingId);
  if (!b) return null;
  const community = s.world?.communities.find(c => c.id === b.communityId);
  const site = s.world?.infill.find(i => i.id === community?.siteId);
  const terrain = site?.terrain ?? 'plain';
  const h = hash(b.id) >>> 0;
  const props: RoomProp[] = [
    { id: 'hearth', kind: 'fixture', fixture: 'hearth', x: 1 + (h % 3), y: 0 },
    { id: 'window', kind: 'fixture', fixture: 'window', x: 6 + ((h >>> 3) % 3), y: 0 },
    { id: 'door', kind: 'fixture', fixture: 'door', x: 5, y: ROOM_H - 1 },
    { id: 'bed', kind: 'fixture', fixture: 'bed', x: ROOM_W - 2, y: 2 + ((h >>> 5) % 2) },
    { id: 'bench', kind: 'fixture', fixture: 'bench', x: 2, y: 4 },
  ];
  const housed = living(s).filter(c => c.communityId === b.communityId && homeOf(s, c)?.id === b.id);
  const ids = new Set([b.id, ...housed.map(c => c.id)]);
  const items = (s.items ?? []).filter(i => ids.has(i.owner.id));
  if (items.some(i => /book|scroll|codex|letter/i.test(i.description))) props.push({ id: 'shelf', kind: 'fixture', fixture: 'shelf', x: 0, y: 2 });
  const slots = [[0, 1], [ROOM_W - 1, 5], [0, 5], [4, 1], [ROOM_W - 1, 1], [8, 6]];
  items.slice(0, slots.length).forEach((it, i) => { const [x, y] = slots[i]!; props.push({ id: it.id, kind: 'item', item: it, x, y }); });
  const seats = [[3, 4], [7, 3], [4, 6], [8, 4], [2, 2], [6, 5]];
  const occupants = housed.slice(0, seats.length).map((c, i) => ({ id: c.id, card: c, x: seats[i]![0]!, y: seats[i]![1]!, name: characterName(c, s.characters.indexOf(c)) }));
  return { buildingId: b.id, communityId: b.communityId, terrain, floor: FLOOR[terrain] ?? 'plank', props, occupants, spawn: { x: 5, y: ROOM_H - 2 } };
}

/** Neighbouring buildings visible from a doorstep: same community, nearest by saved coordinates. */
export function laneFrom(s: AmnesiacState, buildingId: string, n = 5): SettlementBuilding[] {
  const b = s.world?.buildings?.find(x => x.id === buildingId);
  if (!b) return [];
  return (s.world?.buildings ?? []).filter(x => x.id !== b.id && x.communityId === b.communityId && x.completedTick !== undefined)
    .sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y)).slice(0, n);
}

// ---------- The Scholar's eye: morphology only, never a noun the Scholar has not heard ----------
const material = (t: string) => /iron|steel|metal|blade/i.test(t) ? 'dark metal' : /stone|rock/i.test(t) ? 'worked stone' : /bone|horn/i.test(t) ? 'pale bone' : /cloth|linen|wool|rag/i.test(t) ? 'coarse cloth' : /brass|gold|copper/i.test(t) ? 'dull yellow metal' : 'grey-brown wood';
const SHAPE: Record<string, string> = {
  tool: 'A long implement with a worked head',
  weapon: 'A narrow, weighted length, kept within reach',
  armor: 'A stiff layered thing, shaped to a body that is not quite yours',
  relic: 'A small object handled smooth',
  provision: 'A tied bundle that smells faintly of stores',
};
export function gaze(p: RoomProp, terrain: string): string {
  if (p.item) {
    const d = p.item.description.split(/[.:]/).slice(1).join('.').trim();
    const wear = d.split('.').find(x => /worn|notch|cord|repair|mark/i.test(x))?.trim();
    return `${SHAPE[p.item.kind] ?? 'Something'}, mostly ${material(p.item.description)}.${wear ? ` ${wear}.` : ''}`;
  }
  switch (p.fixture) {
    case 'hearth': return /marsh|fen|coast/.test(terrain) ? 'A low stone ring. Dark cut sods smoulder in it; the smoke is heavy and slow.' : /mountain|hill/.test(terrain) ? 'A deep stone mouth, black with old soot. The draw is strong.' : 'A ring of stones, ash raked to one side.';
    case 'window': return /marsh|fen/.test(terrain) ? 'A small high opening. Flat wet country beyond, and reeds.' : /mountain|hill/.test(terrain) ? 'A narrow slit. A steep slope falls away outside.' : /forest/.test(terrain) ? 'A shuttered opening. Trunks close in beyond it.' : /coast/.test(terrain) ? 'An opening that lets in salt air and a grey line of water.' : 'An opening onto open ground.';
    case 'door': return 'A heavy door on a wooden latch. Voices and weather beyond.';
    case 'bed': return 'A raised pallet under a heap of covers.';
    case 'bench': return 'A long low seat, worn pale where people sit.';
    case 'shelf': return 'A board on pegs holding bound and folded things.';
  }
  return '';
}

// ---------- Testimony: the resident translates for the foreigner, from real ownership only ----------
const BRIDGE: Record<string, string> = { tool: 'a tool — a spade, maybe', weapon: 'a weapon', armor: 'armour', relic: 'a keepsake', provision: 'supplies' };
export function testimony(s: AmnesiacState, speaker: RoomOccupant, p: RoomProp): string[] {
  if (!p.item) {
    const occ = occupation(speaker.card);
    if (p.fixture === 'door') return ['That goes out to the lane. You can go where you like.'];
    if (p.fixture === 'hearth') return [occ ? `I'm a ${occ.toLowerCase()}; I don't fuss over the fire. It burns what this ground gives.` : 'It burns what this ground gives.'];
    return ['That? It is only what it looks like, I think.'];
  }
  const it = p.item;
  const owner = s.characters.find(c => c.id === it.owner.id);
  const ownerName = owner ? characterName(owner, s.characters.indexOf(owner)) : '';
  const mine = it.owner.id === speaker.id;
  const kinWord = owner && speaker.card.kin?.parents?.includes(owner.id) ? (owner.kin?.sex === 'f' ? 'my mother' : 'my father')
    : owner && owner.kin?.parents?.includes(speaker.id) ? 'my child' : owner && speaker.card.kin?.spouseId === owner.id ? 'my spouse' : ownerName;
  const lines = [`I think you would call that ${BRIDGE[it.kind] ?? 'a thing'}. We say ${it.name}. It's not quite the same.`];
  lines.push(mine ? 'It is mine.' : owner ? `It belongs to ${kinWord}.` : 'It belongs to the house.');
  if (it.use) lines.push(`What it's for — ${it.use.charAt(0).toLowerCase()}${it.use.slice(1)}`);
  return lines;
}
