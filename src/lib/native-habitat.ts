// Where a lineage lives: a kind placed on a water tile of the map is a creature of the sea or a river, read off its own placement (nothing assigned). Fishing (native-fishing.ts) is switched here
// so that land foraging and fishing can each look only at their own kinds without importing one another.
import type { NativeCivilization } from './native-civilization';
import { mapOf } from './native-map';
/** `TAKE` is the share of one kind's local stock a catch removes; `RECOVER` the share of the gap it closes in a day (a day is one turn of everyone, as long as the population is large); `HEADROOM`: how far the world's ceiling rises with healthy sea stocks (0 leaves the ceiling as it was). */
export const FISH = { on: false, SHARE: 0.5, RANGE: 6, TAKE: 0.2, RECOVER: 0.1, HEADROOM: 1, START: 0.8, HURT: 0.04, BIGHURT: 0.08 };
const memo = new WeakMap<object, Map<string, 'sea' | 'river' | undefined>>();
export function aquaticOf(w: NativeCivilization, id: string): 'sea' | 'river' | undefined {
  const m = mapOf(w), c = memo.get(m) ?? memo.set(m, new Map()).get(m)!; if (c.has(id)) return c.get(id);
  const k = m.kinds.find(x => x.id === id), i = k ? k.ty * m.w + k.tx : -1, v = i < 0 ? undefined : m.sea[i] ? 'sea' : m.river[i] ? 'river' : undefined; c.set(id, v); return v;
}
