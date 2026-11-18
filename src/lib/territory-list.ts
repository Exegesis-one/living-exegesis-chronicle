import type { Snap } from '../components/exegesis/IsoTerrain';
// The world's land cut into a grid of territories, the same cut the fine pieces use, each described from the map alone.
const G = 8, COMPASS_V = ['far north', 'north', 'north', 'middle', 'middle', 'south', 'south', 'far south'], COMPASS_U = ['west', 'west', 'west', 'centre', 'centre', 'east', 'east', 'east'];
export interface Territory { key: string; label: string; tx: number; ty: number; sites: string[]; land: number }
export function territoriesOf(m: Snap): Territory[] {
  const out: Territory[] = [], cw = m.w / G, ch = m.h / G;
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    const x0 = Math.floor(gx * cw), x1 = Math.floor((gx + 1) * cw), y0 = Math.floor(gy * ch), y1 = Math.floor((gy + 1) * ch), count: Record<string, number> = {};
    let land = 0, rivers = 0, cliffs = 0, sx = 0, sy = 0, hi = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * m.w + x; if (m.sea[i]) continue; land++; sx += x; sy += y; const c = m.covers[m.cover[i]!] ?? 'rock'; count[c] = (count[c] ?? 0) + 1; if (m.river[i]) rivers++; if (m.cliff[i]) cliffs++; hi = Math.max(hi, m.height[i]!); }
    if (land < (x1 - x0) * (y1 - y0) * 0.12) continue;
    const sites = m.sites.filter(s => s.tx >= x0 && s.tx < x1 && s.ty >= y0 && s.ty < y1), top = Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'rock';
    const first = sites[0], tx = first ? first.tx : Math.round(sx / land), ty = first ? first.ty : Math.round(sy / land);
    const traits = [top, rivers > land * 0.08 ? 'rivers' : '', cliffs > land * 0.25 ? 'cliffs' : '', land < (x1 - x0) * (y1 - y0) * 0.6 ? 'coast' : ''].filter(Boolean).join(', ');
    out.push({ key: `${gx}:${gy}`, label: `${"ABCDEFGH"[gx]}${gy + 1} · ${COMPASS_V[gy]} ${COMPASS_U[gx]} · ${traits}`, tx, ty, sites: sites.map(s => s.name ?? s.id), land });
  }
  return out.sort((a, b) => b.sites.length - a.sites.length || b.land - a.land);
}
