// What a thing is worth to a people before they have lived with it: the weight that decides which of the things at a place they turn to naming first. A person's own record (native-ledger.ts worthOf) takes over
// as it builds up; this is the prior it starts from, read from what the thing is in the world and nothing assigned per place: what feeds (a plant's or a grub's yield, a hunted animal's size), what threatens
// (a toxin, a rival lineage, a hunter's speed), what is worked (a tool's yield), and who is near (names of people and places). Pure, read-time, no random draws.
// Engine posits (stated): the weights below, the 0..1.5 scale.
import type { NativeCivilization } from './native-civilization';
import { roleOf } from './native-foraging';
import { qualityOf } from './native-preparation';

/** on: the prior counts in what is picked to be named, shown or worked first (off: the worlds as first baked); W: how much against a thing's own record. */
export const IMPORT = { on: false, W: 1.2 };
export function importanceOf(w: NativeCivilization, id: string): number {
  if (id.startsWith('name:')) return 0.4;
  if (id.startsWith('tool:')) return 0.2 + 1.2 * (w.descent.tools.find(t => t.id === id)?.values['yield'] ?? 0.2);
  if (id.startsWith('body:')) return 0.3;
  if (id.startsWith('ground:')) return 0.15;
  const n = w.descent.radiation.nodes.find(x => x.id === id.replace(/^remains:/, '')); if (!n) return 0.1;
  const role = roleOf(w, n.id), q = qualityOf(w, n.id), t = n.traits;
  if (id.startsWith('remains:')) return 0.1;
  const food = role === 'plant' ? 0.4 + 0.6 * t.harvest : role === 'grub' ? 0.55 : role === 'game' ? 0.4 + 0.5 * t.size : 0;
  const danger = (role === 'rival' ? 0.9 : 0) + (role === 'game' ? 0.6 * t.ingestion * t.mobility * (0.3 + t.size) : 0) + 1.5 * q.toxin;
  return Math.min(1.5, food + danger);
}
