// Craft that is worked out, tried again and handed on (default off, `TECH.on`). A technique is a made thing's way of being made: what it is made of, how it is put together, and a few
// forms (how steep the roof, how thick the wall, how high the floor; how crowned the road, how long the span; how deep the hull, how wide the girth). Nothing is given: a person who
// meets a problem at her place that her ways do not answer (rain, cold, flood, mud, a river, a load) works out a way from the materials there and the tools her world has, tries a
// small change when the problem presses, keeps it if it answers better, and remembers successful and failed trials for that same trouble. Competitive motivation makes independent
// trials more attractive than copying, while advice remains shaped by trust and each person's epistemic lens. Where problems differ the ways drift
// apart: thatch and pitch where it rains, thick earth where it freezes, raised floors on a floodplain, snow blocks where nothing else stands, stone arches where there is stone and a gap.
// Domains: dwellings, roads, spans (bridges, fords), boats, tack (saddles, packs and harness for beasts). Fit is read from the properties of the material and the method, and from the
// forms, against the place's problems (all engine posits, bounded); the problems themselves are read from the map (rain, warmth, wind, rivers, slope, ground).
// Effects now: a dwelling's fit lifts the shelter quality of the people who built it (less exposure, safer nights). Roads, spans, boats and tack are devised, refined, copied and told, and
// their fit at each place is kept for the world to read (`techAt`), but nothing else in the world reads it yet.
// Scholarship (from memory): Arthur (technology as combinatorial evolution), Basalla (evolution of technology), Henrich (cultural accumulation, loss of skills with small populations), Boyd & Richerson,
// Rapoport (House Form and Culture), Oliver (Shelter and Society), Lave & Wenger (situated learning), Petroski (design evolution by failure), Simon (satisficing search).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { holdsSecret } from './native-scheme';
import { mindOf, rewardPower, MIND } from './native-mind';
import { ingenuity, noticing } from './native-vigilance';
import { ADV, noteMove, standings } from './native-advantage';
import { COUNSEL, noteCounsel, settleCounsel, pickAdvisor, takes, trustIn, type Counsel } from './native-counsel';
import { hash } from './library';
import { wealthOf } from './native-property';
import { juvenile } from './native-grammar';
import { lensOf } from './native-inner';
import { mapOf, LAYERS, WOODED, GRASSY, coverAt, type WorldMap } from './native-map';
import { materialsAt } from './native-shelter';
import { ringOnce } from './native-greed';
import { hazardsOf, legKey } from './native-trails';
import { waterAt, fishRel } from './native-fishing';
import { hullOf, failureOf } from './native-hull';
import { APPRAISE, appraise, type Mode } from './native-appraisal';
import { CARE } from './native-care';
import { FRAMES, pickFrame, analogyScore, credit, teach } from './native-frames';
import { RULES, guide, noteForm, noteMaterial, propScore, adopt } from './native-rules';

/** Reward for acting on what she has worked out (default off): a better way brings more home on every trip (YIELD per unit of its fit), and the moment a change bettered her way pays at once (INSIGHT: goods laid by, and the pleasure of a thing worked out for the drive that wants it). Posits. */
export const PAYOFF = { on: false, YIELD: 1.0, INSIGHT: 6, REWARD: 6 };
export const TECH = { on: false, dwell: false, EVERY: 40, TRY: 0.35, DRIFT: 0.18, SWAP: 0.3, SPREAD: 0.25, MARGIN: 0.08, MISTAKE: 0.3, MISHAP: 0.35, HGAIN: 0.6, HSAFE: 0.6, GGAIN: 0.5, GSAFE: 0.6, KEEP: 4, GAIN: 0.45, NEED: 0.15, SAY: 0.4, hearth: false, cross: false, CROSS: 0.08, WARM: 0.15, /** what working a material costs in fit (stone is the best and the dearest); 0 = free */ COST: 0, /** read each place's problems from its own ground (height above the river, local wetness, real slope) rather than from the region's mean */ local: false, /** what a person can afford limits the materials she can work: stone is for the well-off */ afford: false, A0: 0.3, A1: 0.6 };
const MATC: Record<string, number> = { stone: 0.7, clay: 0.45, gravel: 0.35, wood: 0.35, earth: 0.15, thatch: 0.1, reed: 0.1, fibre: 0.12, hide: 0.3, snow: 0.05 };
export const TSTATS = { exceeded: 0, displayed: 0, withheld: 0, misled: 0, refused: 0, far: 0, hybrid: 0, devised: 0, refined: 0, swapped: 0, copied: 0, failed: 0, slips: 0, hits: 0, substituted: 0, said: {} as Record<string, number>, crossings: 0, mishaps: {} as Record<string, number>, byDomain: {} as Record<string, number> };
export type Domain = 'hearth' | 'dwell' | 'road' | 'span' | 'boat' | 'tack' | 'hunt' | 'gather' | 'fish';
export interface Tech { id: string; domain: Domain; material: string; method: string; form: Record<string, number>; fit: number; name: string; by: string; tick: number; from?: string | undefined; gen: number; /** a way joined from this other way (crossover) */ mix?: string; /** learned from someone at another settlement */ far?: string; /** how far a dwelling is made to show (0..1), costing warmth and work */ show?: number; /** whose manner the display follows (the one who began it) */ style?: string }
const DOMAINS: Domain[] = ['hearth', 'dwell', 'road', 'span', 'boat', 'tack', 'hunt', 'gather', 'fish'];
const FORMS: Record<Domain, string[]> = { hearth: ['size', 'draw', 'mass'], dwell: ['pitch', 'thick', 'raise'], road: ['camber', 'bed', 'width'], span: ['length', 'support', 'deck'], boat: ['length', 'beam', 'freeboard', 'seal'], tack: ['pad', 'girth', 'frame'], hunt: ['reach', 'edge', 'set'], gather: ['reach', 'hold', 'sort'], fish: ['reach', 'set', 'cure', 'edge'] };
const PROBS: Record<Domain, string[]> = { hearth: ['cold', 'wind', 'fuel', 'smoke'], dwell: ['wet', 'cold', 'heat', 'wind', 'flood'], road: ['mud', 'steep', 'load'], span: ['gap', 'flood', 'load'], boat: ['water', 'rough', 'haul'], tack: ['load', 'rub', 'steep'], hunt: ['flee', 'fierce', 'thin', 'wary'], gather: ['hidden', 'toxic', 'tall', 'buried', 'tough'], fish: ['deep', 'swift', 'wary', 'spoil', 'big', 'cling'] };
/** What a boat-maker who has met a failure tries to mend, as she reads it: a form and which way (+1 more of it). The better she reads her trouble, the likelier she mends the right thing the right way; otherwise she fumbles as ever. */
const MEND: Record<string, [string, number][]> = { capsized: [['beam', 1], ['freeboard', -1]], swamped: [['freeboard', 1], ['length', 1]], leaked: [['seal', 1]], sank: [['freeboard', 1], ['length', 1], ['beam', 1]] };
const DOM_RATE: Record<Domain, number> = { hearth: 0.7, dwell: 1, road: 0.3, span: 0.25, boat: 0.3, tack: 0.3, hunt: 0.6, gather: 0.6, fish: 0.6 };
interface Mat { insul: number; dry: number; strong: number; mass: number; float: number; flex: number }
const MAT: Record<string, Mat> = {
  wood: { insul: 0.5, dry: 0.55, strong: 0.6, mass: 0.4, float: 0.8, flex: 0.6 }, stone: { insul: 0.35, dry: 0.9, strong: 0.95, mass: 0.95, float: 0, flex: 0 }, clay: { insul: 0.55, dry: 0.5, strong: 0.55, mass: 0.8, float: 0, flex: 0.1 },
  thatch: { insul: 0.7, dry: 0.65, strong: 0.25, mass: 0.2, float: 0.5, flex: 0.6 }, fibre: { insul: 0.5, dry: 0.4, strong: 0.3, mass: 0.1, float: 0.9, flex: 0.9 }, hide: { insul: 0.7, dry: 0.8, strong: 0.4, mass: 0.1, float: 0.7, flex: 0.9 },
  earth: { insul: 0.8, dry: 0.3, strong: 0.45, mass: 0.9, float: 0, flex: 0 }, snow: { insul: 0.85, dry: 0.7, strong: 0.5, mass: 0.6, float: 0, flex: 0 }, gravel: { insul: 0.2, dry: 0.9, strong: 0.7, mass: 0.8, float: 0, flex: 0 }, reed: { insul: 0.5, dry: 0.4, strong: 0.3, mass: 0.1, float: 0.9, flex: 0.8 },
};
/** Methods: which materials they take, how strong a thing they make, how much labour, what tool they need (edge = a cutting edge, bind = a way to bind or weave), and, for spans, how far they reach. */
interface Meth { warm?: number; save?: number; flue?: number; shield?: number; mats: string[]; k: number; labour: number; needs?: 'edge' | 'bind' | 'both'; reach?: number; pas?: number; proc?: number; shallow?: number; pow?: number; dig?: number; cut?: number }
const METH: Record<Domain, Record<string, Meth>> = {
  hearth: { open: { mats: ['earth', 'stone', 'gravel'], k: 0.3, labour: 0.05, warm: 0.5, save: 0.15, flue: 0, shield: 0 }, pit: { mats: ['earth', 'clay'], k: 0.4, labour: 0.3, warm: 0.4, save: 0.7, flue: 0.1, shield: 0.8 }, ring: { mats: ['stone', 'clay', 'gravel'], k: 0.6, labour: 0.4, warm: 0.6, save: 0.5, flue: 0.1, shield: 0.5 }, flue: { mats: ['clay', 'stone'], k: 0.8, labour: 0.8, needs: 'edge', warm: 0.7, save: 0.6, flue: 0.9, shield: 0.6 }, bank: { mats: ['stone', 'earth', 'clay'], k: 0.5, labour: 0.4, warm: 0.5, save: 0.9, flue: 0.3, shield: 0.4 } },
  dwell: { stack: { mats: ['stone', 'clay', 'earth', 'snow'], k: 1, labour: 0.8 }, post: { mats: ['wood', 'thatch', 'hide', 'fibre'], k: 0.8, labour: 0.6, needs: 'edge' }, weave: { mats: ['thatch', 'fibre', 'wood', 'clay', 'reed'], k: 0.6, labour: 0.5, needs: 'bind' }, pack: { mats: ['earth', 'clay', 'stone'], k: 0.7, labour: 0.5 }, hang: { mats: ['hide', 'fibre'], k: 0.4, labour: 0.2, needs: 'bind' }, pile: { mats: ['wood', 'stone', 'thatch', 'earth'], k: 0.35, labour: 0.2 } },
  road: { pack: { mats: ['earth', 'gravel', 'clay'], k: 0.5, labour: 0.3 }, pave: { mats: ['stone', 'gravel'], k: 1, labour: 0.9, needs: 'edge' }, log: { mats: ['wood'], k: 0.6, labour: 0.6, needs: 'edge' } },
  span: { lay: { mats: ['wood', 'stone'], k: 0.7, labour: 0.3, reach: 0.3 }, beam: { mats: ['wood', 'stone'], k: 0.8, labour: 0.5, needs: 'edge', reach: 0.5 }, arch: { mats: ['stone'], k: 1, labour: 0.9, needs: 'edge', reach: 1 }, hang: { mats: ['fibre', 'reed', 'wood'], k: 0.6, labour: 0.6, needs: 'bind', reach: 0.8 }, steps: { mats: ['stone'], k: 0.6, labour: 0.4, reach: 0.2 } },
  boat: { bundle: { mats: ['reed', 'fibre'], k: 0.3, labour: 0.3, needs: 'bind' }, hollow: { mats: ['wood'], k: 0.7, labour: 0.7, needs: 'edge' }, skin: { mats: ['hide'], k: 0.5, labour: 0.6, needs: 'both' }, plank: { mats: ['wood'], k: 0.9, labour: 0.9, needs: 'both' }, raft: { mats: ['wood', 'reed'], k: 0.5, labour: 0.3, needs: 'bind' } },
  hunt: { spear: { mats: ['wood'], k: 0.7, labour: 0.4, needs: 'edge', reach: 0.45 }, throw: { mats: ['wood', 'stone'], k: 0.5, labour: 0.3, reach: 0.8 }, club: { mats: ['wood', 'stone'], k: 0.6, labour: 0.15, reach: 0.1 }, snare: { mats: ['fibre', 'hide'], k: 0.4, labour: 0.3, needs: 'bind', pas: 0.8 }, net: { mats: ['fibre'], k: 0.45, labour: 0.7, needs: 'bind', reach: 0.15, pas: 0.7 }, pit: { mats: ['earth'], k: 0.5, labour: 0.8, pas: 0.9 } },
  gather: { stick: { mats: ['wood'], k: 0.5, labour: 0.15, reach: 0.4, dig: 0.9 }, hook: { mats: ['wood', 'stone'], k: 0.6, labour: 0.35, needs: 'edge', reach: 0.9, cut: 0.6 }, basket: { mats: ['reed', 'thatch', 'fibre'], k: 0.4, labour: 0.5, needs: 'bind', reach: 0.1 }, pot: { mats: ['clay'], k: 0.6, labour: 0.6, proc: 1, reach: 0 }, press: { mats: ['stone', 'wood'], k: 0.5, labour: 0.4, proc: 0.6, reach: 0.1, cut: 0.7, dig: 0.3 } },
  fish: { hand: { mats: ['earth'], k: 0.2, labour: 0.05, reach: 0.05 }, spear: { mats: ['wood'], k: 0.6, labour: 0.35, needs: 'edge', reach: 0.35 }, line: { mats: ['fibre', 'hide'], k: 0.4, labour: 0.4, needs: 'bind', reach: 0.8 }, net: { mats: ['fibre'], k: 0.45, labour: 0.7, needs: 'bind', reach: 0.35, pas: 0.6 }, harpoon: { mats: ['wood'], k: 0.6, labour: 0.4, needs: 'edge', reach: 0.5, pow: 1 }, rake: { mats: ['wood', 'stone'], k: 0.5, labour: 0.2, reach: 0.1, dig: 1 }, weir: { mats: ['stone', 'wood', 'reed'], k: 0.65, labour: 0.85, pas: 0.95, shallow: 1 }, trap: { mats: ['reed', 'thatch', 'wood'], k: 0.45, labour: 0.5, needs: 'bind', reach: 0.15, pas: 0.8, shallow: 0.5 } },
  tack: { pad: { mats: ['hide', 'fibre'], k: 0.4, labour: 0.2 }, frame: { mats: ['wood', 'hide'], k: 0.8, labour: 0.7, needs: 'edge' }, strap: { mats: ['hide', 'fibre'], k: 0.6, labour: 0.4, needs: 'bind' } },
};
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:tech:${k.join(':')}`) % 100000) / 100000;
const yieldOf = (w: NativeCivilization, part: string) => w.descent.tools.find(t => t.process.includes(part))?.values['yield'] ?? 0;
const tools = (w: NativeCivilization) => ({ edge: yieldOf(w, 'separating') >= 0.2, bind: yieldOf(w, 'interlaced') >= 0.2 });
const can = (w: NativeCivilization, m: Meth) => { const t = tools(w); return !m.needs || (m.needs === 'edge' ? t.edge : m.needs === 'bind' ? t.bind : t.edge && t.bind); };

/** How well a way answers the place's problems, 0..1, with its strength and labour counted. */
export function fitOf(t: Pick<Tech, 'domain' | 'material' | 'method' | 'form'>, pr: Record<string, number>): number {
  const m = MAT[t.material], me = METH[t.domain][t.method]; if (!m || !me) return 0; const f = t.form, F = (k: string) => f[k] ?? 0.5, d = t.domain;
  const sat: Record<string, number> = {};
  if (d === 'dwell') { sat['wet'] = m.dry * (0.45 + 0.55 * F('pitch')); sat['cold'] = m.insul * (0.35 + 0.65 * F('thick')); sat['heat'] = m.mass * (0.3 + 0.7 * F('thick')) * 0.8 + 0.2; sat['wind'] = (0.4 + 0.6 * F('thick')) * (0.3 + 0.7 * m.strong) * (1 - 0.4 * F('pitch')); sat['flood'] = 0.15 + 0.85 * F('raise') * (0.5 + 0.5 * m.strong); }
  else if (d === 'hearth') { const wm = me.warm ?? 0, sv = me.save ?? 0, fl = me.flue ?? 0, sh = me.shield ?? 0; sat['cold'] = c01(0.1 + 0.65 * wm * (0.4 + 0.6 * F('size')) + 0.35 * m.mass * F('mass')); sat['wind'] = c01(0.2 + 0.7 * sh); sat['fuel'] = c01(0.1 + 0.8 * sv * (0.5 + 0.5 * F('mass')) - 0.25 * F('size') * (1 - sv)); sat['smoke'] = c01(0.1 + 0.85 * fl * (0.4 + 0.6 * F('draw'))); }
  else if (d === 'road') { sat['mud'] = m.dry * (0.4 + 0.6 * F('camber')) * (0.4 + 0.6 * F('bed')); sat['steep'] = m.strong * (0.4 + 0.6 * F('bed')) * (1 - 0.4 * F('width')); sat['load'] = m.strong * (0.5 + 0.5 * F('bed')) * (0.5 + 0.5 * F('width')); }
  else if (d === 'span') { const cap = m.strong * (me.reach ?? 0.3) * (0.4 + 0.6 * F('support')) * (0.5 + 0.5 * F('length')); sat['gap'] = c01(cap / (0.15 + (pr['gap'] ?? 0.3))); sat['flood'] = 0.2 + 0.8 * F('deck'); sat['load'] = m.strong * (0.5 + 0.5 * F('support')); }
  else if (d === 'boat') { const h = hullOf(t.material, t.method, F, pr); if (h) { sat['water'] = (1 - h.pSink) * (1 - h.pFill * h.seamShare); sat['rough'] = (1 - h.pCap) * (1 - h.pFill * (1 - h.seamShare)); sat['haul'] = (1 - h.pSink) * c01(h.speed / 3.5) * (1 - h.wash); } }
  else if (d === 'hunt') { const rch = me.reach ?? 0, pas = me.pas ?? 0, kill = 0.55 + 0.45 * F('edge') * (0.5 + 0.5 * m.strong); sat['flee'] = c01(0.15 + 0.6 * rch * (0.4 + 0.6 * F('reach')) + 0.65 * pas * (0.4 + 0.6 * F('set'))) * kill; sat['fierce'] = c01(0.1 + 0.7 * rch * (0.5 + 0.5 * F('reach')) + 0.6 * pas) * kill; sat['thin'] = c01(0.2 + 0.7 * pas * (0.5 + 0.5 * F('set')) + 0.1 * rch) * kill; sat['wary'] = c01(0.1 + 0.7 * pas * (0.4 + 0.6 * F('set')) + 0.3 * rch * F('reach')) * kill; }
  else if (d === 'fish') { const rch = me.reach ?? 0, pas = me.pas ?? 0, sh = me.shallow ?? 0; sat['deep'] = c01(0.05 + 0.9 * rch * (0.4 + 0.6 * F('reach'))); sat['swift'] = c01(0.1 + 0.5 * pas * (0.4 + 0.6 * F('set')) + 0.5 * sh); sat['wary'] = c01(0.15 + 0.6 * pas * (0.4 + 0.6 * F('set')) + 0.3 * rch * F('reach')); sat['spoil'] = c01(0.08 + 0.9 * F('cure') * (0.5 + 0.5 * m.dry)); sat['big'] = c01(0.04 + 0.9 * (me.pow ?? 0) * (0.4 + 0.6 * F('edge')) * (0.5 + 0.5 * F('reach'))); sat['cling'] = c01(0.1 + 0.85 * (me.dig ?? 0) * (0.5 + 0.5 * F('set')) + 0.2 * (me.pas ?? 0) * (me.shallow ?? 0)); }
  else if (d === 'gather') { const rch = me.reach ?? 0, prc = me.proc ?? 0; sat['hidden'] = c01(0.2 + 0.75 * rch * (0.4 + 0.6 * F('reach')) + 0.25 * F('hold') * (me.mats.includes('reed') ? 1 : 0.4)); sat['toxic'] = c01(0.12 + 0.85 * prc * (0.4 + 0.6 * F('sort'))); sat['tall'] = c01(0.1 + 0.85 * rch * (0.4 + 0.6 * F('reach'))); sat['buried'] = c01(0.1 + 0.85 * (me.dig ?? 0) * (0.4 + 0.6 * F('hold'))); sat['tough'] = c01(0.1 + 0.8 * (me.cut ?? 0) * (0.4 + 0.6 * F('sort')) + 0.3 * prc); }
  else { sat['load'] = m.strong * (0.4 + 0.6 * F('frame')) * (0.5 + 0.5 * F('girth')); sat['rub'] = F('pad') * (0.4 + 0.6 * m.flex); sat['steep'] = F('girth') * (0.5 + 0.5 * F('frame')); }
  let num = 0, den = 0; for (const k of PROBS[d]) { const i = pr[k] ?? 0; num += i * c01(sat[k] ?? 0); den += i; }
  const answer = den > 0 ? num / den : 0.5, durable = c01(m.strong * me.k), labour = 1 - 0.15 * me.labour * (0.4 + 0.6 * (d === 'boat' ? F('length') + F('seal') + F('beam') : F('thick') + F('bed') + F('length')) / 3);
  return c01((answer * (0.7 + 0.3 * durable) - 0.15) / 0.7) * labour * (1 - TECH.COST * (MATC[t.material] ?? 0.3));
}
const WATER = (m: WorldMap, i: number) => !!(m.sea[i] || m.river[i]);
/** The same ground can arrive as a worker snapshot or typed simulation map. */
export interface ConstructionGround {
  w: number; h: number; height: ArrayLike<number>; rain: ArrayLike<number>;
  temp: ArrayLike<number>; wet: ArrayLike<number>; sea: ArrayLike<number>;
  river: ArrayLike<number>; strata: ArrayLike<number>; cover: ArrayLike<number>;
  covers: readonly string[]; climate?: { dir: { x: number; y: number } }; windDeg?: number;
}
const groundWooded = (m: ConstructionGround, i: number) => ['forest', 'boreal', 'rainforest'].includes(m.covers[m.cover[i] ?? 0] ?? '');
/** How hard the prevailing wind reaches a place: it falls off with what stands upwind (woods, higher ground) and rises with open water upwind and with standing proud of the land around. */
function windAt(m: ConstructionGround, tx: number, ty: number): number {
  if (!m.climate && m.windDeg === undefined) return 0; // A display snapshot without wind cannot fabricate exposure.
  const angle = ((m.windDeg ?? 0) + 180) * Math.PI / 180;
  const d = m.climate?.dir ?? { x: Math.sin(angle), y: -Math.cos(angle) }, h0 = m.height[ty * m.w + tx] ?? 0; let block = 0, sea = 0, n = 0, around = 0, na = 0;
  for (let k = 1; k <= 8; k++) { const x = Math.round(tx - d.x * k), y = Math.round(ty - d.y * k); if (x < 0 || y < 0 || x >= m.w || y >= m.h) break; const j = y * m.w + x; n++; if (m.sea[j]) sea++; else if (groundWooded(m, j)) block += 1 / (1 + 0.15 * k); else if ((m.height[j] ?? 0) > h0 + 0.03) block += 1 / (1 + 0.1 * k); }
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue; around += m.height[y * m.w + x] ?? 0; na++; }
  const proud = na ? Math.max(0, h0 - around / na) : 0, shelter = n ? Math.min(1, block / Math.max(1, n * 0.5)) : 0, fetch = n ? sea / n : 0;
  return c01(0.15 + 0.55 * (1 - shelter) + 0.25 * fetch + 3 * proud);
}
/** What hunting and gathering have actually run into at a place, kept as running tallies that fade (the ecology reports each outcome). Problems are read from these: nobody is told what is hard. */
export interface Ledger { gt: number; gb: number; gw: number; hw: number; fb: number; fc: number; f: number; fm: number; h: number; esc: number; hurt: number; mob: number; size: number; seen: number; g: number; miss: number; sick: number }
const LED = new WeakMap<object, Record<string, Ledger>>();
const ledOf = (w: NativeCivilization, id: string): Ledger => { const all = LED.get(w) ?? LED.set(w, {}).get(w)!; return all[id] ??= { gt: 0, gb: 0, gw: 0, hw: 0, fb: 0, fc: 0, f: 0, fm: 0, h: 0, esc: 0, hurt: 0, mob: 0, size: 0, seen: 0, g: 0, miss: 0, sick: 0 }; };
export function noteHunt(w: NativeCivilization, site: string, o: { escaped: boolean; hurt: boolean; mob: number; size: number; seen: number; wary?: boolean }) { if (!TECH.on) return; const l = ledOf(w, site); l.h++; if (o.wary) l.hw++; if (o.escaped) l.esc++; if (o.hurt) l.hurt++; l.mob += o.mob; l.size += o.size; l.seen += o.seen; }
export function noteFish(w: NativeCivilization, site: string, miss: boolean, kind: '' | 'big' | 'cling' = '') { if (!TECH.on) return; const l = ledOf(w, site); l.f++; if (miss) l.fm++; if (kind === 'big') l.fb++; else if (kind === 'cling') l.fc++; }
/** Her best way of this kind against only some of the place's problems (what this particular catch asks). */
export function kitAgainst(w: NativeCivilization, p: NativePerson, d: Domain, keys: string[]): number { if (!TECH.on || !p.tech?.length) return 0; const pr = PRS.get(w)?.[p.siteId]; if (!pr) return 0; const sub: Record<string, number> = {}; for (const k of keys) sub[k] = Math.max(0.2, pr[k] ?? 0); let b = 0; for (const t of p.tech) if (t.domain === d) b = Math.max(b, fitOf(t, sub)); return b; }
export function noteGather(w: NativeCivilization, site: string, o: { miss: boolean; sick: boolean; tall?: boolean; stored?: boolean; woody?: boolean }) { if (!TECH.on) return; const l = ledOf(w, site); l.g++; if (o.miss) l.miss++; if (o.sick) l.sick++; if (o.tall) l.gt++; if (o.stored) l.gb++; if (o.woody) l.gw++; }
const PRS = new WeakMap<object, Record<string, Record<string, number>>>();
export const probsOf = (w: NativeCivilization) => PRS.get(w) ?? {};
/** How well her best way of this kind answers what this place has actually put in her way (0 if she has none or craft is off). */
export function kitOf(w: NativeCivilization, p: NativePerson, d: Domain): number { if (!TECH.on || !p.tech?.length) return 0; const pr = PRS.get(w)?.[p.siteId]; if (!pr) return 0; return best(p, d, pr)?.f ?? 0; }
/** What a place asks of its builders, read from the map around her tile. */
export function problemsAt(m: ConstructionGround, tx: number, ty: number): Record<string, number> {
  const i = ty * m.w + tx, rain = m.rain[i] ?? 0.3, temp = m.temp[i] ?? 0.5; let river = 99, sea = 99, grav = 0, n = 0, slope = 0, open = 0;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue; const j = y * m.w + x, d = Math.max(Math.abs(dx), Math.abs(dy)); if (m.river[j]) river = Math.min(river, d); if (m.sea[j]) sea = Math.min(sea, d); if (d <= 2) { n++; if (LAYERS[m.strata[j] ?? 0] === 'gravel') grav++; slope = Math.max(slope, Math.abs((m.height[j] ?? 0) - (m.height[i] ?? 0))); if (!groundWooded(m, j)) open++; } }
  const wet = c01(rain * 1.2), flood = c01(river <= 2 || sea <= 2 ? 0.7 : (m.wet[i] ?? 0) > 0.7 ? 0.5 : (m.wet[i] ?? 0) * 0.3), gravF = n ? grav / n : 0, near = Math.min(river, sea);
  if (TECH.local) { let rh = Infinity; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue; const j = y * m.w + x; if (m.river[j] || m.sea[j]) rh = Math.min(rh, m.height[j] ?? 0); }
    const above = rh === Infinity ? 1 : Math.max(0, (m.height[i] ?? 0) - rh), fl = rh === Infinity ? c01((m.wet[i] ?? 0) * 0.3) : c01(0.95 - above * 3.2), wl = c01(rain * 1.2 + ((m.wet[i] ?? 0.5) - 0.5) * 0.7), dry = c01(1 - temp * 1.2);
    return { wet: wl, cold: c01(dry + (m.height[i] ?? 0) * 0.25 - 0.1), heat: c01((temp - 0.55) * 2.2), wind: windAt(m, tx, ty), flood: fl, mud: c01(wl * (1 - gravF)), steep: c01(slope * 3), load: 0.5, gap: near <= 4 ? c01(0.3 + 0.1 * (4 - near)) : 0, water: 0, rough: 0, haul: 0, rub: 0.5 }; }
  return { wet, cold: c01(1 - temp * 1.2), heat: c01((temp - 0.55) * 2.2), wind: windAt(m, tx, ty), flood, mud: c01(wet * (1 - gravF)), steep: c01(slope * 10), load: 0.5, gap: near <= 4 ? c01(0.3 + 0.1 * (4 - near)) : 0, water: 0, rough: 0, haul: 0, rub: 0.5 };
}

/** What the water between two sites asks of whoever must cross it: how much of the leg is water for these bodies (their gait decides), how wild it is (open sea under the wind, not a river), and how long the haul. */
const legMemo = new WeakMap<object, Map<string, Record<string, number>>>();
export function legWater(w: NativeCivilization, a: string, b: string): Record<string, number> {
  const m = mapOf(w), c = legMemo.get(m) ?? legMemo.set(m, new Map()).get(m)!, key = legKey(a, b), hit = c.get(key); if (hit) return hit;
  const A = m.sites.find(s => s.id === a), B = m.sites.find(s => s.id === b), out = { water: 0, rough: 0, haul: 0 }; if (!A || !B) return out;
  const hz = hazardsOf(w, a, b), n = Math.max(2, Math.ceil(Math.hypot(A.tx - B.tx, A.ty - B.ty))); let sea = 0, riv = 0, wsum = 0;
  for (let k = 0; k <= n; k++) { const x = Math.round(A.tx + (B.tx - A.tx) * k / n), y = Math.round(A.ty + (B.ty - A.ty) * k / n), i = y * m.w + x; if (m.sea[i]) { sea++; wsum += windAt(m, x, y); } else if (m.river[i]) riv++; }
  out.water = c01(hz.water + hz.river); if (sea + riv) { out.rough = c01((sea * (wsum / Math.max(1, sea)) + riv * 0.15) / (sea + riv) * (0.5 + sea / (sea + riv))); out.haul = c01(0.15 + (sea + riv) / Math.max(4, 0.25 * m.w)); }
  c.set(key, out); return out;
}

const FORMW: Record<string, [string, string]> = { pitch: ['flat-roofed', 'steep-roofed'], thick: ['thin-walled', 'thick-walled'], raise: ['set low', 'raised off the ground'], camber: ['flat', 'crowned'], bed: ['shallow-bedded', 'deep-bedded'], width: ['narrow', 'broad'], length: ['short', 'long'], support: ['unpropped', 'well propped'], deck: ['low-decked', 'high-decked'], beam: ['narrow in the beam', 'broad in the beam'], freeboard: ['low-sided', 'high-sided'], seal: ['left unsealed at the seams', 'sealed at every seam'], reach: ['short-reached', 'long-reached'], edge: ['blunt', 'keen-edged'], set: ['held in the hand', 'set to work unattended'], hold: ['small', 'deep'], sort: ['unsorted', 'carefully sorted'], cure: ['eaten fresh', 'dried and smoked'], pad: ['thinly padded', 'thickly padded'], girth: ['slack', 'tight-girthed'], frame: ['soft-framed', 'stiff-framed'] };
const MISH: Record<string, string[]> = { sank: ['went down with it and came ashore with nothing', 'watched it fill and go under, and swam'], capsized: ['was rolled out of it by the water', 'went over in it, too narrow for that sea'], leaked: ['bailed the whole way, for it let the water in at the seams', 'crossed half sunk, with it weeping at every join'], swamped: ['took the sea over its side until it sat too low', 'shipped the waves and was lucky to land'] };
/** What she can say of her craft, from what is true of it: what she made and against what, what shape it ended in, whose way it was, how it serves, and what the water did to her. */
export function craftLines(w: NativeCivilization, p: NativePerson, pick: (k: string, n: number) => number): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = []; const own = (p.tech ?? []).filter(t => t.by === p.id), got = (p.tech ?? []).filter(t => t.by !== p.id);
  const mine = [...own].sort((a, b) => b.tick - a.tick)[0], theirs = [...got].sort((a, b) => b.tick - a.tick)[0];
  const shape = (t: Tech) => Object.entries(t.form).filter(([k, v]) => FORMW[k] && (v < 0.25 || v > 0.75)).map(([k, v]) => FORMW[k]![v > 0.5 ? 1 : 0]!).filter(x => !t.name.includes(x.split(' ')[0]!)).slice(0, 2);
  const verdict = (t: Tech) => t.fit > 0.7 ? 'It serves us well.' : t.fit > 0.45 ? 'It does what it must, and no more.' : 'It serves poorly, and I know it.';
  if (mine) { const sh = shape(mine), the = sh.length ? `${sh.join(', ')} ` : ''; out.push({ id: `craft:${mine.id}`, text: [`I made the ${the}${mine.name} myself. ${verdict(mine)}`, `The ${mine.name} is my making${sh.length ? ', ' + sh.join(' and ') : ''}. ${verdict(mine)}`][pick('cm', 2)]! }); }
  if (theirs) { const who = w.people.find(x => x.id === (theirs.from ?? theirs.by)), sh = shape(theirs); out.push({ id: `craft:${theirs.id}:learned`, text: `${who ? `${who.name} showed me` : 'I learned'} the ${theirs.name}${sh.length ? ', ' + sh.join(' and ') : ''}. ${theirs.gen > 1 ? 'It has passed through several hands, and it is not quite what it was. ' : ''}${verdict(theirs)}` }); }
  if (p.mish && w.ticks - p.mish.tick < 2400) { const m = MISH[p.mish.mode] ?? MISH['swamped']!; out.push({ id: `craft:mish:${p.id}`, text: `On the water I ${m[pick('mi', m.length)]}${p.mish.boat ? `, in the ${p.mish.boat}` : ''}. I do not cross as I did.` }); }
  return out;
}
/** A crossing in her own best boat: how it would fare against what that very crossing asks (null if she has none, or the water is the easier way). */
export function boatTrip(w: NativeCivilization, p: NativePerson, a: string, b: string) {
  if (!TECH.on || !p.tech?.length) return undefined; const pr: Record<string, number> = { ...legWater(w, a, b), pitch: pitchOf(w, a) }; if ((pr['water'] ?? 0) <= 0) return undefined; let bt: Tech | undefined, bf = -1;
  for (const t of p.tech) if (t.domain === 'boat') { const f = fitOf(t, pr); if (f > bf) { bf = f; bt = t; } } if (!bt) return undefined;
  const h = hullOf(bt.material, bt.method, k => bt!.form[k] ?? 0.5, pr); if (!h) return undefined; const S = (1 - h.pSink) * (1 - h.pCap) * (1 - h.pFill); return { boat: bt, hull: h, S, pr };
}
/** A walked leg that is a crossing: she takes her boat if it is a safer way than the water for her body, and may meet what a boat meets (it sinks, tips, fills). Returns the harm and what befell her. */
export function crossBoat(w: NativeCivilization, p: NativePerson, a: string, b: string, swim: number, r: () => number, tick: number) {
  const x = boatTrip(w, p, a, b); if (!x || (1 - x.S) * 1.5 >= swim) return undefined; TSTATS.crossings++;
  const mode = r() < (1 - x.S) * TECH.MISHAP ? failureOf(x.hull, r() * (1 - x.S)) ?? 'swamped' : undefined; if (!mode) return { harm: 0 };
  TSTATS.mishaps[mode] = (TSTATS.mishaps[mode] ?? 0) + 1; p.mish = { mode, tick, boat: x.boat.name }; note(p, tick, 'mishap', x.boat.name, mode);
  return { harm: { sank: 0.7, capsized: 0.45, leaked: 0.15, swamped: 0.2 }[mode] * (0.5 + r()), mode };
}
/** Whether pitch or resin is to be had near a site: seams can only be sealed as well as that allows (1 where conifers or forest stand near, less elsewhere). */
function pitchOf(w: NativeCivilization, id: string): number { const m = mapOf(w), s = m.sites.find(x => x.id === id); if (!s) return 0; let n = 0, k = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = s.tx + dx, y = s.ty + dy; if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue; k++; const c = coverAt(m, y * m.w + x); if (c === 'boreal') n += 1.5; else if (c === 'forest' || c === 'rainforest') n += 0.7; } return c01(n / Math.max(1, k) * 3); }
/** What can be had at a place for building: the ground's own, snow where it is cold, hide where there is hunting, reed by water, earth and gravel. */
function stuffAt(w: NativeCivilization, m: WorldMap, tx: number, ty: number, here: NativePerson[]): string[] {
  const out = new Set(materialsAt(m, tx, ty)), i = ty * m.w + tx; out.add('earth'); if ((m.temp[i] ?? 0.5) < 0.28) out.add('snow');
  let water = false, grav = false; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue; const j = y * m.w + x; if (WATER(m, j)) water = true; if (LAYERS[m.strata[j]!] === 'gravel') grav = true; if (GRASSY.has(coverAt(m, j)) && (m.wet[j] ?? 0) > 0.5) out.add('reed'); }
  if (water) out.add('reed'); if (grav) out.add('gravel'); if (here.some(p => (p.work?.['hunt'] ?? 0) >= 3 || (p.lore?.['hunt']?.length ?? 0) > 0 || Object.values(p.lore ?? {}).some(ds => ds.some(d => d.parts.some(a => a.k === 'beast'))))) out.add('hide');
  return [...out];
}
const nameOf = (t: Pick<Tech, 'domain' | 'material' | 'method' | 'form'>) => {
  const f = t.form, F = (k: string) => f[k] ?? 0.5, d = t.domain, mat = t.material;
  if (d === 'hearth') return `${{ open: 'open fire', pit: mat === 'clay' ? 'clay-lined fire-pit' : 'fire-pit', ring: `${mat}-ringed hearth`, flue: `${mat} hearth with a flue`, bank: 'banked common fire' }[t.method]}`;
  if (d === 'dwell') { const q = [F('thick') > 0.7 ? 'thick-walled' : F('thick') < 0.25 ? 'thin-walled' : '', F('pitch') > 0.7 ? 'steep-roofed' : F('pitch') < 0.25 && !['stack', 'pack'].includes(t.method) ? 'flat-roofed' : '', F('raise') > 0.6 ? 'raised' : ''].filter(Boolean), how = { stack: 'laid', post: 'post-built', weave: 'woven', pack: 'rammed', hang: 'hung', pile: 'piled' }[t.method] ?? t.method; return `${q.join(', ')}${q.length ? ' ' : ''}${how} ${mat} ${mat === 'snow' ? 'shelter' : 'house'}`; }
  if (d === 'road') return `${{ pack: 'beaten', pave: 'paved', log: 'log-laid' }[t.method]} ${F('camber') > 0.6 ? 'crowned ' : ''}${mat === 'gravel' || mat === 'earth' ? '' : mat + ' '}road`.replace('  ', ' ');
  if (d === 'span') return `${{ lay: 'laid', beam: 'beamed', arch: 'arched', hang: 'hung', steps: 'stepping-stone' }[t.method]} ${mat} ${t.method === 'steps' ? 'crossing' : 'bridge'}`;
  if (d === 'boat') return `${mat} ${{ bundle: 'bundle-boat', hollow: 'dugout', skin: 'skin boat', plank: 'plank boat', raft: 'raft' }[t.method]}`;
  if (d === 'hunt') return `${F('edge') > 0.7 ? 'keen ' : F('reach') > 0.7 && ['spear', 'throw'].includes(t.method) ? 'long ' : ''}${mat === 'earth' ? '' : mat + ' '}${{ spear: 'spear', throw: 'throwing stick', club: 'club', snare: 'snare', net: 'net', pit: 'pit-trap' }[t.method]}`;
  if (d === 'fish') return `${F('cure') > 0.7 ? 'curing ' : ''}${mat === 'earth' ? '' : mat + ' '}${{ hand: 'hand-catching', spear: 'fish-spear', harpoon: 'harpoon', rake: 'shell-rake', line: 'fishing line', net: 'fish net', weir: 'fish weir', trap: 'fish trap' }[t.method]}`.replace('  ', ' ');
  if (d === 'gather') return `${mat} ${{ stick: 'digging stick', hook: 'reaching hook', basket: 'basket', pot: 'cooking pot', press: 'pressing stone' }[t.method]}`;
  return `${{ pad: 'padded', frame: 'framed', strap: 'strapped' }[t.method]} ${mat} saddle`;
};
const named = (w: NativeCivilization, t: Pick<Tech, 'domain' | 'material' | 'method' | 'form' | 'show' | 'style'>) => nameOf(t) + ((t.show ?? 0) > 0.3 && t.style ? `, in ${w.people.find(x => x.id === t.style)?.name ?? 'an old'}'s manner` : '');
const NOUN: Record<Domain, string> = { hearth: 'a way of keeping fire', fish: 'a way of taking fish', hunt: 'a way of taking game', gather: 'a way of gathering', dwell: 'a way of building', road: 'a way of making roads', span: 'a way of crossing water', boat: 'a way of making boats', tack: 'a way of fitting a beast to a load' };
const AGAINST: Record<string, string> = { fuel: 'the fuel it ate', smoke: 'the smoke', wet: 'the rain', cold: 'the cold', heat: 'the heat', wind: 'the wind', flood: 'the flood water', mud: 'the mud', steep: 'the steep ground', load: 'the weight', haul: 'the long haul', gap: 'the river', water: 'the water', rough: 'the rough water', rub: 'the chafing', flee: 'the game that runs', fierce: 'the beast that turns', thin: 'the thin game', hidden: 'the food out of reach', toxic: 'the food that sickens', deep: 'the deep water', swift: 'the fast current', spoil: 'the rot', big: 'the great sea beasts', cling: 'what clings in the shallows', wary: 'the game that learns', tall: 'the fruit out of reach', buried: 'the food under the ground', tough: 'the tough food' };
export const techNoun = (d: string) => NOUN[d as Domain] ?? 'a way of working';
export const againstWord = (k: string) => AGAINST[k] ?? 'the trouble';
const note = (p: NativePerson, tick: number, kind: string, src: string, obj: string, withId?: string) => { ringOnce(p, tick, kind, withId ?? p.id); const r = p.dayRing; const x = r?.[r.length - 1]; if (x && x.kind === kind && x.t === tick) { x.src = src; x.obj = obj; } TSTATS.said[kind] = (TSTATS.said[kind] ?? 0) + 1; };
const best = (p: NativePerson, d: Domain, pr: Record<string, number>) => (p.tech ?? []).filter(t => t.domain === d).map(t => ({ t, f: fitOf(t, pr) })).sort((a, b) => b.f - a.f)[0];
/** The best way each domain has at a place, read from those who live there (kept for the world to read). */
export const techAt = (w: NativeCivilization, siteId: string, d: Domain) => w.techSite?.[siteId]?.[d];
const draw = (w: NativeCivilization, p: NativePerson, d: Domain, pr: Record<string, number>, stuff: string[], tick: number): Tech | undefined => {
  const need = PROBS[d].map(k => [k, pr[k] ?? 0] as const).sort((a, b) => b[1] - a[1])[0]![0]; const opts: { m: string; me: Meth; mat: string; s: number }[] = [];
  for (const [m, me] of Object.entries(METH[d])) { if (!can(w, me)) continue; for (const mat of me.mats) if (stuff.includes(mat)) { const probe = { domain: d, material: mat, method: m, form: Object.fromEntries(FORMS[d].map(k => [k, 0.5])) }; opts.push({ m, me, mat, s: fitOf(probe, pr) + 0.15 * u(w, 'o', p.id, m, mat, tick) + 0.5 * propScore(p, need, d, MAT[mat] as unknown as Record<string, number>) }); } }
  if (!opts.length) return undefined; const o = opts.sort((a, b) => b.s - a.s)[0]!, form = Object.fromEntries(FORMS[d].map(k => [k, c01(0.2 + 0.6 * u(w, 'f', p.id, d, k, tick))])), t = { domain: d, material: o.mat, method: o.m, form };
  void need; return { id: `${d}:${p.id}:${tick}`, ...t, fit: fitOf(t, pr), name: named(w, t), by: p.id, tick, gen: 0 };
};
export function rememberedAdjustment(p: NativePerson, d: Domain, problem: string, retention: number, reflexivity: number, chance: number) {
  const prior = [...(p.dayRing ?? [])].reverse().find(x => (x.kind === 'refine' || x.kind === 'refine-fail') && x.src?.startsWith(`${d}:`));
  if (!prior || prior.obj !== problem || chance >= 0.2 + 0.6 * retention * reflexivity) return undefined;
  const [domain, field, direction] = prior.src?.split(':') ?? [];
  if (domain !== d || !FORMS[d].includes(field ?? '')) return undefined;
  return { field: field!, direction: (direction === 'up' ? 1 : -1) * (prior.kind === 'refine-fail' ? -1 : 1) };
}
export function stepTechnique(w: NativeCivilization, tick: number) {
  if ((!TECH.on && !TECH.dwell) || tick % TECH.EVERY || !w.sites.length) return; const domains: Domain[] = (TECH.on ? DOMAINS : ['dwell'] as Domain[]).filter(d => d !== 'hearth' || TECH.hearth); const m = mapOf(w), live = w.people.filter(p => p.diedAt === undefined), bySite = new Map<string, NativePerson[]>(); for (const p of live) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  const probs: Record<string, Record<string, number>> = {}, stuff: Record<string, string[]> = {};
  for (const s of w.sites) { const ms = m.sites.find(x => x.id === s.id); if (!ms) continue; probs[s.id] = problemsAt(m, ms.tx, ms.ty); { let wb: Record<string, number> | undefined; for (const t of w.sites) if (t.id !== s.id) { const lw = legWater(w, s.id, t.id); if (!wb || (lw['water'] ?? 0) > (wb['water'] ?? 0)) wb = lw; } if (wb) Object.assign(probs[s.id]!, wb); probs[s.id]!['pitch'] = pitchOf(w, s.id); } { const l = ledOf(w, s.id), P = probs[s.id]!; P['flee'] = c01(l.esc / (l.h + 4) * (0.5 + l.mob / Math.max(1, l.h))); P['fierce'] = c01(l.hurt / (l.h + 4) * 4 * (0.5 + l.size / Math.max(1, l.h))); P['thin'] = c01(1 - l.seen / Math.max(1, l.h)) * Math.min(1, l.h / 10); P['hidden'] = c01(l.miss / (l.g + 4)); P['toxic'] = c01(l.sick / (l.g + 4) * 5); P['tall'] = c01(l.gt / (l.g + 4) * 2.5); P['buried'] = c01(l.gb / (l.g + 4) * 2.5); P['tough'] = c01(l.gw / (l.g + 4) * 2.5); P['wary'] = c01(l.hw / (l.h + 4) * 2.5); { const wa = waterAt(w, s.id), act = Math.min(1, l.f / 5); P['deep'] = c01(wa.deep * 1.1) * act; P['swift'] = c01(wa.river * 1.5) * act; P['wary'] = c01((1 - fishRel(w, s.id)) * 1.3) * act; P['big'] = c01(l.fb / (l.f + 4) * 3) * act; P['cling'] = c01(l.fc / (l.f + 4) * 2.5) * act; P['spoil'] = c01((wa.temp - 0.35) * 1.6) * 0.8 * act; } for (const k of ['gt', 'gb', 'gw', 'hw', 'fb', 'fc', 'f', 'fm', 'h', 'esc', 'hurt', 'mob', 'size', 'seen', 'g', 'miss', 'sick'] as const) l[k] *= 0.9; } stuff[s.id] = stuffAt(w, m, ms.tx, ms.ty, bySite.get(s.id) ?? []); }
  for (const s of w.sites) { const P = probs[s.id]; if (!P) continue; P['fuel'] = stuff[s.id]?.includes('wood') ? 0.25 : 0.7; P['smoke'] = 0.5; }
  PRS.set(w, probs); const stand = ADV.on ? standings(w, bySite) : undefined;
  const means = new Map<string, number>(); if (TECH.afford) { const ranked = live.map(q => [q.id, wealthOf(w, q)] as const).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])); ranked.forEach(([id], i) => means.set(id, ranked.length > 1 ? i / (ranked.length - 1) : 0.5)); }
  for (const p of live) {
    if (juvenile(p, tick) || !probs[p.siteId]) continue; const my = TECH.afford ? stuff[p.siteId]!.filter(m => (MATC[m] ?? 0.3) <= TECH.A0 + TECH.A1 * (means.get(p.id) ?? 0.5)) : stuff[p.siteId]!; const pr = probs[p.siteId]!, here = (bySite.get(p.siteId) ?? []).filter(q => q.id !== p.id && !juvenile(q, tick)), L = lensOf(w, p), keen = 0.4 + 0.6 * (L.acuity ?? 0.5) + 0.3 * (L.reflexivity ?? 0.5) + 0.5 * (p.tr?.cre ?? 0);
    const mine = (p.tech ??= []), aff = (w.affinity ??= {}), st = stand?.get(p.id), mind = st ? mindOf(w, p) : undefined;
    const initiative = st ? c01(st.want * (0.4 + 0.6 * (mind?.drive.ach ?? 0.5)) * (0.5 + 0.5 * (L.openness ?? 0.5)) * (0.5 + 0.5 * (L.reflexivity ?? 0.5)) * (0.5 + 0.5 * (p.tr?.cre ?? 0.5))) : 0;
    for (const d of domains) {
      const need = noticing(p) * (d === 'boat' ? (pr['water'] ?? 0) : d === 'tack' ? (Object.values(p.lore ?? {}).some(ds => ds.some(x => x.parts.some(a => a.k === 'beast'))) ? 0.6 : 0) : PROBS[d].reduce((t, k) => Math.max(t, pr[k] ?? 0), 0) * (d === 'span' ? (pr['gap'] ? 1 : 0) : 1));
      if (d === 'hearth' && !w.eco?.sites[p.siteId]?.access.some(a => a.kind === 'fire')) continue;
      if (need < TECH.NEED) continue; const cur = best(p, d, pr), fit = cur?.f ?? 0;
      let ap: { mode: Mode; drive: number } | undefined;
      if (APPRAISE.on) { const wp = PROBS[d].reduce((x, k) => (pr[k] ?? 0) > (pr[x] ?? 0) ? k : x, PROBS[d][0]!); let top = fit; for (const q of here) { const f = q.tech ? best(q, d, pr)?.f ?? 0 : 0; if (f > top) top = f; }
        const curMat = cur && MAT[cur.t.material] ? propScore(p, wp, d, MAT[cur.t.material] as unknown as Record<string, number>) : 0; let bestMat = curMat; for (const mt of my) { if (!MAT[mt]) continue; const sc = propScore(p, wp, d, MAT[mt] as unknown as Record<string, number>); if (sc > bestMat) bestMat = sc; }
        const rl = (p.rules ?? []).filter(r => r.p === wp && r.k.startsWith(`f:${d}:`)).reduce((m, r) => Math.max(m, Math.abs(r.s) * Math.min(1, r.n / 3)), 0);
        const gaps = CARE.on ? here.map(q => fit - (q.tech ? best(q, d, pr)?.f ?? 0 : 0)).filter(g => g > TECH.MARGIN).sort((a, b) => b - a).slice(0, 3) : [];
        ap = appraise(w, p, { teachGain: gaps.length ? gaps.reduce((a, b) => a + b, 0) / 3 : 0, fit, copyGain: top - fit - TECH.MARGIN * 0.5, copyP: 0.4 + 0.4 * (L.openness ?? 0.5), swapGain: 0.5 * (bestMat - curMat) + 0.03, swapP: 0.3 + 0.2 * (L.acuity ?? 0.5), mendGain: 0.12 * rl + 0.03 * (1.1 - fit), mendP: 0.3 + 0.5 * rl, rival: st?.want ?? 0.3 }, `${d}`, tick); }
      if (ADV.on && d === 'dwell' && cur && st && cur.f >= ADV.COMFORT && u(w, 'sh', p.id, tick) < ADV.SHOW * (0.3 + st.want) * keen * (0.4 + (mind?.drive.pow ?? 0.5))) { const base = cur.t, near = here.filter(q => Math.abs((stand!.get(q.id)?.rank ?? 0.5) - st.rank) <= 0.4).map(q => ({ q, t: best(q, 'dwell', pr)?.t })).filter(x => x.t && (x.t.show ?? 0) > 0).sort((a, b) => (b.t!.show ?? 0) - (a.t!.show ?? 0)), top = near[0], target = Math.min(ADV.MAXSHOW, Math.max(base.show ?? 0, top?.t?.show ?? 0) + 0.03 + 0.05 * u(w, 'shs', p.id, tick)), afford = 0.1 + 0.6 * st.rank;
        if (target <= afford && target > (base.show ?? 0) + 0.02) { const copyStyle = top && u(w, 'shc', p.id, tick) < 0.7, v: Tech = { ...base, form: { ...base.form }, id: `${d}:${p.id}:${tick}`, by: p.id, tick, from: base.id, gen: base.gen + 1, show: target, style: copyStyle ? (top!.t!.style ?? top!.q.id) : p.id }; v.name = named(w, v); mine.splice(mine.indexOf(base), 1, v); TSTATS.displayed++; noteMove(w, { t: tick, site: p.siteId, who: p.id, kind: 'display', ...(top ? { vs: top.q.id } : {}), domain: d, name: v.name, level: Math.round(target * 100) / 100 }); continue; } }
      if (ap?.mode === 'teach' && cur) { const tg = here.map(q => ({ q, f: q.tech ? best(q, d, pr)?.f ?? 0 : 0 })).filter(x => fit - x.f > TECH.MARGIN).sort((a, b) => a.f - b.f)[0];
        if (tg && my.includes(cur.t.material)) { const T = { ...cur.t, form: { ...cur.t.form } }, qm = (tg.q.tech ??= []); qm.push({ ...T, id: `${d}:${tg.q.id}:${tick}`, fit: fitOf(T, pr), from: cur.t.id, by: tg.q.id, tick, gen: cur.t.gen + 1, name: named(w, T) }); prune(qm, d, pr); aff[`${tg.q.id}>${p.id}`] = c01((aff[`${tg.q.id}>${p.id}`] ?? 0) + CARE.THANKS); CARE.STATS.taught++; continue; } }
      // from another settlement (kin, friends, those who visited), and the joining of two ways into one
      if (TECH.cross && u(w, 'cx', p.id, d, tick) < TECH.CROSS) { const pool = [...here, ...live.filter(q => q.siteId !== p.siteId && (aff[`${p.id}>${q.id}`] ?? 0) > 0.12)].filter(q => q.tech?.some(t => t.domain === d)), q = pool[Math.floor(u(w, 'cy', p.id, d, tick) * pool.length)];
        if (q) { const far = q.siteId !== p.siteId, cand = (q.tech ?? []).filter(t => t.domain === d).map(t => ({ t, f: fitOf(t, pr) })).sort((a, b) => b.f - a.f)[0];
          if (cand) { const T = cand.t, same = !!cur && cur.t.method === T.method && cur.t.material === T.material;
            if (!cur && far && (my.includes(T.material) || METH[d][T.method]!.mats.some(x => my.includes(x)))) { const mat = my.includes(T.material) ? T.material : METH[d][T.method]!.mats.find(x => my.includes(x))!, t = { ...T, material: mat, form: { ...T.form } }; if (can(w, METH[d][t.method]!)) { const f2 = fitOf(t, pr); mine.push({ ...t, id: `${d}:${p.id}:${tick}`, fit: f2, from: T.id, far: q.id, by: p.id, tick, gen: T.gen + 1, name: named(w, t) }); TSTATS.far++; note(p, tick, 'far', t.name, q.siteId); continue; } }
            if (cur && !same) { const a = u(w, 'cz', p.id, d, tick) < 0.5, method = a ? T.method : cur.t.method, material = a ? cur.t.material : T.material, me = METH[d][method];
              if (me && can(w, me) && me.mats.includes(material) && my.includes(material)) { const form = Object.fromEntries(FORMS[d].map(k => [k, c01(((cur.t.form[k] ?? 0.5) + (T.form[k] ?? 0.5)) / 2 + (u(w, 'cj', p.id, k, tick) - 0.5) * 0.08)])), t = { domain: d, material, method, form }, f2 = fitOf(t, pr);
                if (f2 > fit + 0.01) { mine.push({ ...t, id: `${d}:${p.id}:${tick}`, fit: f2, from: cur.t.id, mix: T.id, ...(far ? { far: q.id } : {}), by: p.id, tick, gen: Math.max(cur.t.gen, T.gen) + 1, name: named(w, t) }); prune(mine, d, pr); TSTATS.hybrid++; if (far) TSTATS.far++; noteCounsel(w, { t: tick, site: p.siteId, asker: p.id, advisor: q.id, domain: d, problem: PROBS[d].reduce((a, k) => (pr[k] ?? 0) > (pr[a] ?? 0) ? k : a, PROBS[d][0]!), outcome: 'joined', offered: T.id, name: named(w, t), trust: Math.round(trustIn(w, p.id, q.id) * 100) / 100, result: 'better' }); note(p, tick, 'cross', nameOf(t), q.siteId); continue; } } } } } }
      // learn from those near her whose way answers this place clearly better than hers; a copy is seldom exact
      if (here.length && u(w, 'cp', p.id, d, tick) < TECH.SPREAD * (1 - ADV.EXCEED * initiative) * (ap ? (ap.mode === 'copy' ? 1.8 : 0.4) : 1)) { const q0 = here[Math.floor(u(w, 'cq', p.id, d, tick) * here.length)]!, q = COUNSEL.on ? pickAdvisor(w, p, here, x => (x.tech ? best(x, d, pr)?.f : 0) ?? 0, fit, u(w, 'cq', p.id, d, tick)) ?? q0 : q0, theirs = q.tech ? best(q, d, pr) : undefined;
        if (theirs && theirs.f > fit + TECH.MARGIN) { let adv: Counsel | undefined, refused = false;
          if (COUNSEL.on) { const problem = PROBS[d].reduce((a, k) => (pr[k] ?? 0) > (pr[a] ?? 0) ? k : a, PROBS[d][0]!), rec: Counsel = { t: tick, site: p.siteId, asker: p.id, advisor: q.id, domain: d, problem, outcome: 'took', offered: theirs.t.id, name: theirs.t.name, trust: Math.round(trustIn(w, p.id, q.id) * 100) / 100 }; if (!takes(w, p, q, u(w, 'ct', p.id, d, tick), L)) { rec.outcome = 'refused'; noteCounsel(w, rec); TSTATS.refused++; refused = true; } else adv = rec; }
          let misled = false; if (ADV.on && COUNSEL.on && !refused && adv && st) { const sq = stand!.get(q.id), rival = sq ? Math.max(0, st.rank - sq.rank + 0.35) : 0.35, pw0 = ADV.WITHHOLD * rival * (1 - Math.min(1, aff[`${q.id}>${p.id}`] ?? 0)) * (0.5 + 0.5 * (1 - (q.attach ?? 0.6))), pw = holdsSecret(w, q.id, d) ? 0.95 : pw0;
            if (u(w, 'wh', p.id, q.id, d, tick) < pw) { if (u(w, 'wm', p.id, q.id, d, tick) < ADV.MISLEAD) { misled = true; adv.outcome = 'misled'; TSTATS.misled++; noteMove(w, { t: tick, site: p.siteId, who: q.id, kind: 'misled', vs: p.id, domain: d, name: theirs.t.name }); } else { adv.outcome = 'withheld'; noteCounsel(w, adv); aff[`${p.id}>${q.id}`] = c01((aff[`${p.id}>${q.id}`] ?? 0) - 0.03); TSTATS.withheld++; noteMove(w, { t: tick, site: p.siteId, who: q.id, kind: 'withheld', vs: p.id, domain: d, name: theirs.t.name }); adv = undefined; refused = true; } } }
          if (!refused) {
          const t = { ...theirs.t, form: { ...theirs.t.form } }, me = METH[d][t.method], hard = me ? me.labour : 0.5, slip = TECH.MISTAKE * (1.3 - (L.acuity ?? 0.5)) * (0.5 + hard) * (1 - 0.5 * Math.min(1, (aff[`${p.id}>${q.id}`] ?? 0))); let blunder = '';
          for (const k of Object.keys(t.form)) t.form[k] = c01(t.form[k]! + (u(w, 'ce', p.id, k, tick) - 0.5) * 0.06);
          if (!my.includes(t.material)) { const alt = (me?.mats ?? []).filter(x => my.includes(x)); if (alt.length) { t.material = alt[Math.floor(u(w, 'cm', p.id, d, tick) * alt.length)]!; TSTATS.substituted++; blunder = 'material'; } else continue; }
          if (u(w, 'ms', p.id, d, tick) < slip) { if (u(w, 'mt', p.id, d, tick) < 0.2) { const alts = Object.entries(METH[d]).filter(([mm, mx]) => mm !== t.method && can(w, mx) && mx.mats.includes(t.material)); if (alts.length) { t.method = alts[Math.floor(u(w, 'mm', p.id, d, tick) * alts.length)]![0]; blunder = 'method'; } } else { const k = FORMS[d][Math.floor(u(w, 'mk', p.id, d, tick) * FORMS[d].length)]!; t.form[k] = c01(t.form[k]! + (u(w, 'mj', p.id, d, tick) - 0.5) * 0.8); blunder = k; } }
          if (misled) { const k = Object.keys(t.form)[Math.floor(u(w, 'wk', p.id, d, tick) * Object.keys(t.form).length)]!; t.form[k] = c01((t.form[k] ?? 0.5) + (u(w, 'wj', p.id, d, tick) < 0.5 ? -0.35 : 0.35)); blunder = k; }
          let exceeded = false; if (ADV.on && !misled && st && u(w, 'ex', p.id, d, tick) < ADV.EXCEED * (0.4 + st.want) * keen * (0.5 + (mind?.drive.ach ?? 0.5))) { const ks = Object.keys(t.form); let bf = fitOf(t, pr); for (let i = 0; i < 3 && ks.length; i++) { const k = ks[Math.floor(u(w, 'exk', p.id, d, tick, i) * ks.length)]!, nv = c01((t.form[k] ?? 0.5) + (u(w, 'exs', p.id, d, tick, i) - 0.5) * 0.3), ff = fitOf({ ...t, form: { ...t.form, [k]: nv } }, pr); if (ff > bf + 0.005) { bf = ff; t.form[k] = nv; exceeded = true; } } }
          const f2 = fitOf(t, pr); if (exceeded && f2 > theirs.f + 0.005) { TSTATS.exceeded++; noteMove(w, { t: tick, site: p.siteId, who: p.id, kind: 'exceed', vs: q.id, domain: d, name: theirs.t.name, level: Math.round((f2 - theirs.f) * 100) / 100 }); }
          mine.push({ ...t, id: `${d}:${p.id}:${tick}`, fit: f2, from: q.id, by: p.id, tick, gen: theirs.t.gen + 1, name: named(w, t) }); TSTATS.copied++; adopt(w, p, q, trustIn(w, p.id, q.id), tick); teach(w, p, q, trustIn(w, p.id, q.id), tick);
          if (blunder && blunder !== 'material') { const better = f2 > theirs.f + 0.01; if (better) TSTATS.hits++; else if (f2 < theirs.f - 0.05) TSTATS.slips++; if (better || f2 < theirs.f - 0.05) note(p, tick, 'copyerr', `${theirs.t.name}`, better ? 'better' : 'worse', q.id); }
          prune(mine, d, pr); if (adv) { settleCounsel(w, adv, blunder && blunder !== 'material' && f2 < theirs.f - 0.05 ? 'misread' : f2 > fit + 0.02 ? 'better' : f2 < fit - 0.02 ? 'worse' : 'same'); noteCounsel(w, adv); } continue; } } }
      if (u(w, 'try', p.id, d, tick) > TECH.TRY * DOM_RATE[d] * need * (1.1 - fit) * (ap ? (ap.mode === 'rest' ? 0.3 : 0.8 + 2 * ap.drive) : 1) * (RULES.on && p.rules?.some(r => r.p === PROBS[d].reduce((x, k) => (pr[k] ?? 0) > (pr[x] ?? 0) ? k : x, PROBS[d][0]!) && Math.abs(r.s) * Math.min(1, r.n / 4) >= RULES.MINCONF) ? 1.3 : 1) * keen * (st ? 0.6 + 0.8 * st.want : 1) * (1 + 0.5 * initiative) * ingenuity(p)) continue;
      if (!cur) { const t = draw(w, p, d, pr, my, tick); if (!t) continue; mine.push(t); TSTATS.devised++; TSTATS.byDomain[d] = (TSTATS.byDomain[d] ?? 0) + 1; note(p, tick, 'devise', t.name, PROBS[d].map(k => [k, pr[k] ?? 0] as const).sort((a, b) => b[1] - a[1])[0]![0]); continue; }
      // a small change to her best way: a form moved, or, now and then, another material or method
      const base = cur.t, v: Tech = { ...base, form: { ...base.form }, id: `${d}:${p.id}:${tick}`, by: p.id, tick, from: base.id, gen: base.gen + 1 }, worst = PROBS[d].map(k => [k, pr[k] ?? 0] as const).sort((a, b) => b[1] - a[1])[0]![0]; let what = '', dir = '', guided = false, fr: import('./native-frames').Frame | undefined, bore = false;
      if (u(w, 'sw', p.id, d, tick) < (ap ? (ap.mode === 'swap' ? 0.7 : 0.08) : TECH.SWAP * (1 + initiative * (L.openness ?? 0.5)))) { const alts = Object.entries(METH[d]).flatMap(([mm, me]) => can(w, me) ? me.mats.filter(x => my.includes(x)).map(x => [mm, x] as const) : []).filter(([mm, x]) => mm !== base.method || x !== base.material); if (alts.length) { fr = FRAMES.on ? pickFrame(w, p, worst, tick) : undefined; const sc = (x: readonly [string, string]) => propScore(p, worst, d, MAT[x[1]] as unknown as Record<string, number>) + analogyScore(p, worst, fr, MAT[x[1]] as unknown as Record<string, number>); const ranked = RULES.on && p.rules?.length && u(w, 'sr', p.id, d, tick) < 0.6 ? [...alts].sort((x, y) => sc(y) - sc(x))[0] : undefined, a = ranked ?? alts[Math.floor(u(w, 'sa', p.id, d, tick) * alts.length)]!; v.method = a[0]; v.material = a[1]; what = 'material'; dir = 'swap'; bore = !!fr && Math.abs(analogyScore(p, worst, fr, MAT[a[1]] as unknown as Record<string, number>)) > 0.02; } }
      if (!what) {
        const ms = d === 'boat' && p.mish && tick - p.mish.tick < 600 ? MEND[p.mish.mode] : undefined;
        const sure = ms && u(w, 'mq', p.id, tick) < 0.3 + 0.6 * (L.acuity ?? 0.5);
        const rule = !sure ? guide(w, p, d, worst, tick) : undefined; guided = !!rule;
        const memory = rememberedAdjustment(p, d, worst, L.retention ?? 0.5, L.reflexivity ?? 0.5, u(w, 'remember-refinement', p.id, d, tick));
        const k = sure ? ms![Math.floor(u(w, 'mp', p.id, tick) * ms!.length)]![0] : rule?.field ?? memory?.field ?? FORMS[d][Math.floor(u(w, 'fk', p.id, d, tick) * FORMS[d].length)]!;
        const step = sure
          ? (u(w, 'mu', p.id, tick) < 0.3 + 0.6 * (L.acuity ?? 0.5) ? 1 : -1) * ms!.find(q => q[0] === k)![1] * (0.4 + 0.6 * u(w, 'fd', p.id, d, tick)) * TECH.DRIFT
          : rule
            ? rule.dir * TECH.DRIFT * (0.5 + 0.8 * rule.conf) * (0.5 + 0.5 * u(w, 'rd', p.id, d, tick))
            : memory
            ? memory.direction * TECH.DRIFT * (0.4 + 0.6 * (L.acuity ?? 0.5))
            : (u(w, 'fd', p.id, d, tick) - 0.5) * 2 * TECH.DRIFT;
        v.form[k] = c01((v.form[k] ?? 0.5) + step); what = k; dir = step > 0 ? 'up' : 'down';
      }
      v.fit = fitOf(v, pr); v.name = named(w, v);
      if (RULES.on) { const ok = v.fit > fit + 0.01; if (bore && fr) credit(w, p, fr, worst, ok, tick); if (dir === 'swap' && !bore) { FRAMES.STATS.plain++; if (ok) FRAMES.STATS.plainWins++; } if (dir === 'swap') noteMaterial(w, p, d, worst, MAT[base.material] as unknown as Record<string, number>, MAT[v.material] as unknown as Record<string, number>, ok, tick); else if (what) noteForm(w, p, d, worst, what, dir === 'up' ? 1 : -1, ok, guided, tick); }
      if (v.fit > fit + 0.01) { if (PAYOFF.on) { const g = v.fit - fit; p.store = Math.min(8, (p.store ?? 0.4) + PAYOFF.INSIGHT * g * 0.1); if (MIND.on) { const m = mindOf(w, p); rewardPower(p, m, PAYOFF.REWARD * g); m.drive.ach = c01(m.drive.ach + MIND.LEARN * Math.min(1.5, PAYOFF.REWARD * g)); } } mine.push(v); prune(mine, d, pr); TSTATS.refined++; if (dir === 'swap') TSTATS.swapped++; note(p, tick, 'refine', `${d}:${what}:${dir}`, worst); } else { TSTATS.failed++; note(p, tick, 'refine-fail', `${d}:${what}:${dir}`, worst); }
    }
  }
  // what each place has, and what each dwelling is worth to those who live in it
  const ts = (w.techSite ??= {}); for (const s of w.sites) { const row: Record<string, { fit: number; name: string; by: string }> = (ts[s.id] = {}); for (const d of domains) { let b: { fit: number; name: string; by: string } | undefined; for (const p of bySite.get(s.id) ?? []) { const x = p.tech ? best(p, d, probs[s.id] ?? {}) : undefined; if (x && (!b || x.f > b.fit)) b = { fit: x.f, name: x.t.name, by: p.id }; } if (b) row[d] = b; } }
  for (const sh of Object.values(w.shelters?.at ?? {})) { const occ = live.filter(p => p.home === sh.id); let q = 0; for (const p of occ) { const x = p.tech ? best(p, 'dwell', probs[p.siteId] ?? {}) : undefined; if (x) q = Math.max(q, Math.max(0, x.f - (ADV.on ? ADV.SHOWCOST * (x.t.show ?? 0) : 0))); } let h = 0; for (const p of occ) { const x = p.tech ? best(p, 'hearth', probs[p.siteId] ?? {}) : undefined; if (x) h = Math.max(h, x.f); } sh.tq = q; sh.hq = h; }
}
function prune(mine: Tech[], d: Domain, pr: Record<string, number>) { const of = mine.filter(t => t.domain === d).sort((a, b) => fitOf(b, pr) - fitOf(a, pr)); for (const t of of.slice(TECH.KEEP)) mine.splice(mine.indexOf(t), 1); }
