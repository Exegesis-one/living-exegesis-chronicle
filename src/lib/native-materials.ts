// Non-living kinds with properties no one can see until something is done to them. A world has a few of its own, drawn from its seed and tilted by its mineral
// chemistry (native-materials is never a list of named stones): each has a look (hue, sheen, density) that anyone can sense, and latent properties that show
// only in an interaction: how much heat it gives when burned, how hard an edge it takes, whether it holds heat, and whether it pulls other things.
// A pull is a pairing: some materials carry a pole and some carry a pullable; a pole draws the pullable ones it is set near, and nothing else. It is rare,
// by chance of the world's draw, and nothing shows it but setting the two close. Each material lies on some ground layers, so a place has the stuff its ground has.
// Default off: nothing reads this until a hunch system does.
import { hash } from './library';
import type { NativeCivilization } from './native-civilization';
import { LAYERS, mapOf, type Layer } from './native-map';

export const MATERIALS = { on: false, K: 12 };
export interface Latent { /** heat given when burned */ burns: number; /** hardness of an edge it can take */ edge: number; /** keeps heat once warmed */ keeps: number; /** carries a pole: draws pullable things set near it */ pole: boolean; /** can be drawn by a pole */ pullable: boolean }
export interface Percept { hue: number; sheen: number; density: number; /** how crumbly or smooth it feels */ grain: number }
export interface Material { id: string; percept: Percept; latent: Latent; layers: Layer[] }
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
const cache = new WeakMap<object, Material[]>();
/** The materials of a world. Mineral chemistry tilts what is common: iron-rich worlds have more pullable stuff and more that burns in the furnace sense; silica worlds take harder edges. */
export function materialsOf(w: NativeCivilization): Material[] {
  const key = w.descent.pav; let c = cache.get(key); if (c) return c; const sd = w.descent.seed, m = key.mineralPrecipitation;
  const edgeTilt = m === 'silica-heavy' ? 0.25 : 0, ferrous = m === 'ferrous-alkaline' ? 0.2 : 0, salt = m === 'evaporite-brine' ? 0.2 : 0;
  c = Array.from({ length: MATERIALS.K }, (_, i) => {
    const dense = u(sd, 'mat', i, 'den'), shine = u(sd, 'mat', i, 'shn');
    // properties the eye cannot see are partly tied to what it can (metals shine and are heavy) and partly not, so a likeness is a hint, not a proof
    const pullable = u(sd, 'mat', i, 'pbl') < 0.12 + ferrous && dense > 0.5, pole = !pullable && u(sd, 'mat', i, 'pol') < 0.1 + 0.5 * ferrous && dense > 0.45;
    const latent: Latent = { burns: u(sd, 'mat', i, 'brn') ** 2 * (dense < 0.5 ? 1 : 0.3) * (1 - salt), edge: Math.min(1, u(sd, 'mat', i, 'edg') * 0.8 + edgeTilt) * (dense > 0.3 ? 1 : 0.3), keeps: dense * 0.7 + 0.3 * u(sd, 'mat', i, 'kee'), pole, pullable };
    const layers = [LAYERS[Math.floor(u(sd, 'mat', i, 'l0') * LAYERS.length)]!]; if (u(sd, 'mat', i, 'l1') < 0.5) layers.push(LAYERS[Math.floor(u(sd, 'mat', i, 'l1b') * LAYERS.length)]!);
    return { id: `mat:${i}`, percept: { hue: u(sd, 'mat', i, 'hue'), sheen: pullable || pole ? Math.min(1, shine * 0.6 + 0.4) : shine, density: dense, grain: u(sd, 'mat', i, 'grn') }, latent, layers: [...new Set(layers)] };
  });
  cache.set(key, c); return c;
}
/** The materials lying where a settlement stands (by the top layer of its tile, and the layer under it where rock shows). */
export function materialsHere(w: NativeCivilization, siteId: string): Material[] {
  const m = mapOf(w), s = m.sites.find(x => x.id === siteId); if (!s) return []; const here = LAYERS[m.strata[s.ty * m.w + s.tx]!];
  return materialsOf(w).filter(x => here !== undefined && x.layers.includes(here));
}
