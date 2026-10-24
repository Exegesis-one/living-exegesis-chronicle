// Optional item collection keeps legacy saves untouched. Ownership is single-valued, never duplicated.
import type { AmnesiacState, Citation } from './amnesiac';
import { functionalName } from './naming';
import { itemKindOf, type ItemKind } from './name-banks';
import { hash } from './library';

export type ItemOwner = { kind: 'character' | 'place' | 'building'; id: string };
export interface ItemCard {
  id: string; name: string; kind: ItemKind; description: string; use: string;
  citation: Citation; owner: ItemOwner; equipped: boolean; chapter: number;
}
const USES: Record<ItemKind, string[]> = {
  weapon: ['A close-range weapon for attacks; use the wielder’s inscribed damage.', 'A weapon kept ready for defence; it grants no automatic stat bonus.'],
  armor: ['Protective equipment; armour values remain those on the character card.', 'A defensive layer that can be worn or carried, without an automatic stat bonus.'],
  tool: ['A working implement for a specific task; it does not grant an unearned skill.', 'A practical aid for work or travel; any skill must still be earned through a reading.'],
  relic: ['A keepsake or ritual focus that can serve as evidence in the story.', 'A distinctive token for recognition, bargains or remembrance.'],
  provision: ['A portable supply for a meal or a journey.', 'A stored provision that may be carried, shared or traded.'],
};

export function itemDraft(text: string, variant = 0, kind: ItemKind = itemKindOf(text)) {
  const gen = functionalName(text,'item',variant,{itemKind:kind});
  const material = /iron|steel|sword|metal/i.test(text) ? 'iron' : /stone|rock|mountain/i.test(text) ? 'stone' : /wood|tree|branch|forest/i.test(text) ? 'wood' : /gold|sun/i.test(text) ? 'brass' : /silver|moon/i.test(text) ? 'silver' : kind === 'provision' ? 'cloth and dried stores' : 'wood and worked metal';
  const detail = ['A worn edge shows where it was handled most often.', 'A small notch distinguishes it from similar pieces.', 'A braided cord is tied around its narrowest part.', 'Its surface carries the marks of repeated repairs.'][(hash(text)+variant)%4] ?? '';
  const use = USES[kind][variant%2] ?? '';
  return { title:gen.name, note:`${gen.name}: ${gen.term.toLowerCase()} fashioned from ${material}. ${detail}`, use, kind };
}
export function validOwner(s: AmnesiacState, owner: ItemOwner) {
  return owner.kind === 'character' ? s.characters.some(c => c.id === owner.id) : owner.kind === 'place' ? s.places.some(p => p.id === owner.id) : s.world?.buildings?.some(b => b.id === owner.id) ?? false;
}
export function ownedItems(s: AmnesiacState, owner: ItemOwner) {
  return (s.items ?? []).filter(i => i.owner.kind === owner.kind && i.owner.id === owner.id);
}
export function createItem(s: AmnesiacState, owner: ItemOwner, name: string, description: string, kind: ItemKind, use: string): AmnesiacState {
  if (!s.current || !validOwner(s,owner) || !name.trim() || !description.trim()) return s;
  const citation: Citation = {text:s.current.text,cite:s.current.cite,note:description.trim()};
  const item: ItemCard = {id:`item-${s.rolls}-${s.journal.length}-${s.items?.length ?? 0}`,name:name.trim(),description:description.trim(),kind,use:use.trim(),owner:{...owner},equipped:false,citation,chapter:s.chapter};
  return {...s,items:[...(s.items ?? []),item],current:null,journal:[...s.journal,{chapter:s.chapter,phase:s.phase,heading:`Found: ${item.name}`,text:`${item.description}\n\n${item.use}`,citation}]};
}
export function transferItem(s: AmnesiacState, itemId: string, owner: ItemOwner): AmnesiacState {
  const item = s.items?.find(i => i.id === itemId);
  if (!item || !validOwner(s,owner) || (item.owner.kind === owner.kind && item.owner.id === owner.id)) return s;
  return {...s,items:(s.items ?? []).map(i => i.id === itemId ? {...i,owner:{...owner},equipped:false} : i)};
}
export function toggleEquipment(s: AmnesiacState, itemId: string): AmnesiacState {
  const item = s.items?.find(i => i.id === itemId);
  if (!item || item.owner.kind !== 'character' || !validOwner(s,item.owner) || !['weapon','armor','tool','relic'].includes(item.kind)) return s;
  return {...s,items:(s.items ?? []).map(i => i.id === itemId ? {...i,equipped:!i.equipped} : i)};
}