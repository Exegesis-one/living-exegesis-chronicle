// Varieties: a lineage is not the same everywhere. The loci that most move its chemistry, and its size loci, are taken to be segregating, and each has a frequency at each site that
// varies smoothly over the map (kin far apart differ more: isolation by distance; three plane waves per locus, set by the locus), is nudged
// by what the site's eaters press on (graze presses toward whatever the locus does to poison), and carries the site's own drift. The site's
// variety is the lineage's genome with those loci's weights scaled by the local frequency, grown the same way as the lineage itself, so a
// valley's plant really is sweeter, darker or poorer in poison, for causes that can be traced. Read-time and deterministic; no stored state.
import { hash } from './library';
import type { NativeCivilization } from './native-civilization';
import { biotaOf } from './native-ecology';
import { growPhenotype, genesOf, locusKey, phenotypeOf, centre, compoundsOf, type Phenotype } from './organism-phenotype';

const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
export const VARIETY = { LOCI: 24, WAVELENGTH: 260, SPREAD: 0.5, GRAZE: 0.5, DRIFT: 0.12, TEND: 0.6, TEND_SCALE: 60 };
const cache = new WeakMap<object, Map<string, Phenotype>>();
/** Frequency of the local allele at a locus at a site, 0..1. */
function freq(w: NativeCivilization, key: string, site: { id: string; x: number; y: number; ecologyId?: string }, graze: number, dTox: number): number {
  const sd = w.descent.seed; let f = 0;
  for (let k = 0; k < 3; k++) { const ang = u(sd, key, 'ang', k) * 6.283, fr = 0.6 + 0.8 * u(sd, key, 'fr', k); f += Math.cos(6.283 * fr * (Math.cos(ang) * site.x + Math.sin(ang) * site.y) / VARIETY.WAVELENGTH + u(sd, key, 'ph', k) * 6.283); }
  return Math.max(0, Math.min(1, 0.5 + VARIETY.SPREAD * f / 3 + VARIETY.GRAZE * graze * dTox + VARIETY.DRIFT * (u(sd, key, site.id, 'drift') - 0.5)));
}
export function varietyOf(w: NativeCivilization, id: string, siteId: string): Phenotype | undefined {
  const n = w.descent.radiation.nodes.find(x => x.id === id), base = phenotypeOf(w, id), site = w.sites.find(x => x.id === siteId) as { id: string; x: number; y: number; ecologyId?: string } | undefined;
  if (!n || !base || !site) return base;
  let m = cache.get(w.descent.radiation.nodes); if (!m) cache.set(w.descent.radiation.nodes, m = new Map());
  const td = w.eco?.sites[siteId]?.tend?.[id], ck = `${id}@${siteId}:${td ? `${Math.round(td.e / 8)}:${Math.round(td.h / Math.max(1, td.e) * 20)}` : ''}`, hit = m.get(ck); if (hit) return hit;
  const genes = genesOf(n), sd = w.descent.seed, cs = compoundsOf(w), all = [...new Set(genes.map(g => locusKey(g, genes)))], ends = (k: string) => { const a = Math.floor(u(sd, k, 'from') * 24), b0 = Math.floor(u(sd, k, 'to') * 24), b = b0 === a ? (b0 + 1) % 24 : b0; return [a, b] as const; },
    mattering = (k: string) => { const [a, b] = ends(k); return Math.abs(cs[b]!.toxic - cs[a]!.toxic) + Math.abs(cs[b]!.bitter - cs[a]!.bitter) + Math.abs(cs[b]!.sweet - cs[a]!.sweet) + Math.abs(cs[b]!.nutrient - cs[a]!.nutrient) + Math.abs(cs[b]!.pigment - cs[a]!.pigment); },
    sizeKeys = new Set(genes.filter(g => g.family === 'size').map(g => locusKey(g, genes))), keys = [...new Set([...all.sort((a, b) => mattering(b) - mattering(a)).slice(0, VARIETY.LOCI), ...sizeKeys])];
  const graze = site.ecologyId ? biotaOf(w, site.ecologyId).graze : 0.3, q = new Map<string, number>();
  // Tending: what people have gone on taking here and what has sickened them select the local frequencies. They keep what feeds them and
  // spare themselves what harms them, and (since they take the biggest) favour size. The more is tended, the stronger it is.
  const harm = td ? td.h / Math.max(1, td.e) : 0, inten = td ? 1 - Math.exp(-td.e / VARIETY.TEND_SCALE) : 0;
  for (const k of keys) {
    const [a, b] = ends(k), d = (f: 'toxic' | 'bitter' | 'sweet' | 'nutrient') => cs[b]![f] - cs[a]![f];
    const v = 0.5 * (d('nutrient') + d('sweet')) - 3 * harm * d('toxic') - 0.5 * d('bitter') + (sizeKeys.has(k) ? 0.3 : 0);
    q.set(k, Math.max(0, Math.min(1, freq(w, k, site, graze, d('toxic')) + VARIETY.TEND * inten * Math.max(-1, Math.min(1, v)))));
  }
  const local = genes.map(g => { const f = q.get(locusKey(g, genes)); return f === undefined ? g : { ...g, w: g.w * (0.2 + 1.6 * f) }; });
  const sz = (gs: typeof genes) => gs.filter(g => g.family === 'size').reduce((a, g) => a + g.w, 0), ratio = Math.max(0.5, Math.min(2, (sz(local) || 1) / (sz(genes) || 1)));
  const grown = growPhenotype(w, n, local, base), v = centre(w, { ...grown, length: grown.length * ratio }); m.set(ck, v); return v;
}
/** How a variety differs from another in what a person could tell: what it tastes, how it harms, what it smells and looks like, its size and season. */
export interface Diff { what: 'bitter' | 'sweet' | 'toxic' | 'scent' | 'hue' | 'size' | 'window' | 'nourish'; by: number; here: string; there: string }
export function varietyDiff(a: Phenotype, b: Phenotype): Diff[] {
  const out: Diff[] = [], ca = a.chem, cb = b.chem;
  if (ca && cb) {
    for (const k of ['bitter', 'sweet', 'toxic'] as const) if (Math.abs(ca[k] - cb[k]) > 0.2) out.push({ what: k, by: Math.abs(ca[k] - cb[k]), here: ca[k] > cb[k] ? 'more' : 'less', there: cb[k] > ca[k] ? 'more' : 'less' });
    if (Math.abs(ca.nutrient - cb.nutrient) > 0.3) out.push({ what: 'nourish', by: Math.abs(ca.nutrient - cb.nutrient), here: ca.nutrient > cb.nutrient ? 'more' : 'less', there: '' });
    if (ca.scent !== cb.scent) out.push({ what: 'scent', by: 0.5, here: ca.scent, there: cb.scent });
  }
  if (a.s.hue !== b.s.hue) out.push({ what: 'hue', by: 0.5, here: a.palette[['a', 'b', 'c', 'd', 'e'].indexOf(a.s.hue)] ?? '', there: b.palette[['a', 'b', 'c', 'd', 'e'].indexOf(b.s.hue)] ?? '' });
  const r = a.length / Math.max(1e-6, b.length); if (r > 1.8 || r < 1 / 1.8) out.push({ what: 'size', by: Math.abs(Math.log(r)), here: r > 1 ? 'larger' : 'smaller', there: '' });
  if (Math.abs(a.window - b.window) > 0.08) out.push({ what: 'window', by: Math.abs(a.window - b.window) * 3, here: a.window > b.window ? 'longer' : 'shorter', there: '' });
  return out.sort((x, y) => y.by - x.by);
}
