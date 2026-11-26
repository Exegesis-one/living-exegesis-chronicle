/** Tended plots, derived at read time and never saved. A home grows plots only
 * when its own site actually practises tending (a living knower holds it); one
 * plot per resident (engine posit), on the nearest dry cells. A plot on a slope
 * is a terrace; one beside water, or at a site that also holds channels, gets a
 * ditch. No tending, no fields. */
export interface Plot { i: number; j: number; terrace: boolean; ditch: boolean }
export function plotsAround(homes: readonly { cell: [number, number]; residents: number; tends: boolean; channels: boolean }[], n: number,
  height: (i: number, j: number) => number, wet: (i: number, j: number) => boolean, taken: (i: number, j: number) => boolean, terrace: number): Plot[] {
  const out: Plot[] = [], used = new Set<string>();
  for (const h of homes) {
    if (!h.tends) continue;
    let left = h.residents;
    for (let r = 1; r <= 4 && left > 0; r++) for (let dj = -r; dj <= r && left > 0; dj++) for (let di = -r; di <= r && left > 0; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const i = h.cell[0] + di, j = h.cell[1] + dj, key = `${i}:${j}`;
      if (i < 0 || j < 0 || i >= n || j >= n || used.has(key) || wet(i, j) || taken(i, j)) continue;
      const z = height(i, j), slope = Math.max(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => Math.abs(height(i + a!, j + b!) - z)));
      if (slope > 3 * terrace) continue; // too steep to hold soil
      const nearWater = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => wet(i + a!, j + b!));
      used.add(key); out.push({ i, j, terrace: slope >= terrace, ditch: nearWater || h.channels }); left--;
    }
  }
  return out;
}
