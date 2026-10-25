// The protagonist wakes carrying what their forgotten life left them: 8–10 cited, barterable items.
// Pure and seeded by the awakening passage and memory, so the same book always yields the same pack.
import type { Citation } from './amnesiac';
import { hash } from './library';
import { itemDraft, type ItemCard } from './inventory';
import type { ItemKind } from './name-banks';

interface Slot { kind: ItemKind; origin: string }
const SLOTS: Slot[] = [
  { kind: 'provision', origin: 'Hard bread and cured strips wrapped against the road' },
  { kind: 'provision', origin: 'A small store of salt, the kind every household will trade for' },
  { kind: 'tool', origin: 'A working implement whose grip fits your hand better than your memory does' },
  { kind: 'tool', origin: 'Flint, steel and a tinder roll, kept dry in oiled cloth' },
  { kind: 'weapon', origin: 'A blade carried long enough to have a nick you do not remember making' },
  { kind: 'armor', origin: 'A patched coat that has kept off weather and worse' },
  { kind: 'relic', origin: 'A token sewn into your hem — someone meant you to keep it' },
  { kind: 'relic', origin: 'A folded leaf of writing in a hand that may be your own' },
  { kind: 'tool', origin: 'A length of cord and a hook, the kit of someone used to living rough' },
  { kind: 'provision', origin: 'A flask of strong drink, half full' },
];

/** 8–10 items grounded in the awakening passage and the protagonist's remembered past. */
export function starterKit(heroId: string, reading: { text: string; cite: string }, memory: string, chapter: number): ItemCard[] {
  const seed = hash(`${reading.cite}:${memory}:kit`) >>> 0;
  const count = 8 + (seed % 3);
  return SLOTS.slice(0, count).map((slot, i) => {
    const d = itemDraft(`${reading.text} ${memory}`, i, slot.kind);
    const description = `${slot.origin}. ${d.note}`;
    const citation: Citation = { text: reading.text, cite: reading.cite, note: description };
    return { id: `item-start-${heroId}-${i}`, name: d.title, kind: slot.kind, description, use: d.use, citation, owner: { kind: 'character', id: heroId }, equipped: false, chapter };
  });
}
