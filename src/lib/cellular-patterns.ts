import { hash, rng } from './library';
import type { PartKind } from './body-parts';

/**
 * World-varying cellular ornament. Each body part belongs to one of four structural systems; each world's seeded physics
 * (the same draws planetary-affordance.ts makes) picks the visual tradition its cells are drawn in. Pure, derived, never saved:
 * the ornament expresses how cells pack under that world's chemistry, it never adds anatomy or history.
 */
export type StructuralSystem = 'support' | 'vascular' | 'exchange' | 'growth';
export type Tradition = 'ukiyo-e' | 'arabesque' | 'insular' | 'byzantine';
export type Ink = 'ink' | 'indigo' | 'vermilion' | 'paper';

export const SYSTEM_OF: Record<PartKind, StructuralSystem> = {
  trunk: 'support', segment: 'support', stalk: 'support', limb: 'support', envelope: 'support', graft: 'support',
  branch: 'vascular', root: 'vascular', filament: 'vascular', arm: 'vascular', finger: 'vascular', twig: 'vascular',
  leaf: 'exchange', lobe: 'exchange', module: 'exchange', mouth: 'exchange', bead: 'exchange',
  crown: 'growth', head: 'growth', eye: 'growth', spore: 'growth', nucleus: 'growth',
  ornament: 'exchange', lure: 'exchange', store: 'support', cloud: 'growth', bud: 'growth',
};

const raw = (seed: number, field: string) => rng(hash(`${seed}:pav:${field}`))();

/** Mineral chemistry and fluid regime decide how cells lock: crystal tilings, fibrous bundles, elastic scales or walled compartments. */
export function traditionOf(seed: number): { tradition: Tradition; why: string } {
  const mineral = Math.floor(raw(seed, 'mineralPrecipitation') * 4), fluid = Math.floor(raw(seed, 'fluidMedium') * 4), decay = Math.floor(raw(seed, 'dissipationRate') * 3);
  if (mineral === 1 || mineral === 3) return { tradition: 'arabesque', why: 'silica or brine precipitates: cell walls crystallise into polygonal star tilings' };
  if (fluid === 1) return { tradition: 'insular', why: 'a viscous solvent: cells grow as long interlaced fibre bundles' };
  if (mineral === 2 || decay === 2) return { tradition: 'byzantine', why: 'iron-alkaline or glass-static ground: cells wall themselves into hard compartments' };
  return { tradition: 'ukiyo-e', why: 'fast water and surface tension: cells meet as elastic overlapping scales' };
}

export interface Stroke { d: string; ink: Ink; fill?: boolean; w?: number }
export interface Motif { system: StructuralSystem; name: string; size: number; base?: number; strokes: Stroke[] }

const poly = (cx: number, cy: number, r: number, n: number, rot = 0) => Array.from({ length: n }, (_, i) => { const a = rot + i * 2 * Math.PI / n; return `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`; }).join(' ') + 'Z';
const star = (cx: number, cy: number, r1: number, r2: number, n: number) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r2 : r1, a = i * Math.PI / n - Math.PI / 2; return `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`; }).join(' ') + 'Z';
const arc = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`;
const rings = (cx: number, cy: number, rs: number[]) => rs.map(r => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`).join(' ');
/** Golden-angle spiral points (Vogel phyllotaxis): θ = n·137.508°, r = c√n. */
export const phyllotaxis = (n: number, c: number) => Array.from({ length: n }, (_, i) => { const a = i * 2.39996323, r = c * Math.sqrt(i); return { x: r * Math.cos(a), y: r * Math.sin(a) }; });
/** Murray's law: a parent radius splits into children whose cubes sum to its cube. */
export const murrayChild = (parent: number, share: number) => parent * Math.cbrt(share);
const tendril = (s: number) => { const r1 = murrayChild(1.2, 0.5); return [`M0 ${s} C${s * 0.3} ${s * 0.6} ${s * 0.2} ${s * 0.3} ${s / 2} ${s / 2} S${s} 0 ${s} 0`, `M${s / 2} ${s / 2} q${s * 0.2} ${s * 0.1} ${s * 0.15} ${s * 0.35}`].map((d, i) => ({ d, ink: 'indigo' as Ink, w: i ? r1 * 0.4 : 0.5 })); };
const spiralDots = (s: number) => phyllotaxis(13, s / 9).map(p => rings(s / 2 + p.x, s / 2 + p.y, [0.35])).join(' ');

const MOTIFS: Record<Tradition, Record<StructuralSystem, () => Motif>> = {
  'ukiyo-e': {
    support: () => ({ system: 'support', name: 'Kikkō', size: 8, strokes: [{ d: poly(4, 4, 3.6, 6, Math.PI / 6), ink: 'ink', w: 0.4 }] }),
    vascular: () => ({ system: 'vascular', name: 'Karakusa', size: 10, strokes: tendril(10) }),
    exchange: () => ({ system: 'exchange', name: 'Seigaiha', size: 8, strokes: [1, 2.3, 3.6].map(r => ({ d: arc(4, 8, r), ink: 'indigo' as Ink, w: 0.4 })) }),
    growth: () => ({ system: 'growth', name: 'Asanoha', size: 10, strokes: [{ d: star(5, 5, 4.6, 1.4, 6), ink: 'vermilion', w: 0.35 }] }),
  },
  arabesque: {
    support: () => ({ system: 'support', name: 'Khatam', size: 10, strokes: [{ d: star(5, 5, 4.8, 2.4, 8), ink: 'ink', w: 0.35 }, { d: poly(5, 5, 1.6, 8), ink: 'indigo', w: 0.3 }] }),
    vascular: () => ({ system: 'vascular', name: 'Islimi', size: 10, strokes: [{ d: 'M0 5 C2.5 0 7.5 10 10 5 M5 5 c1 -2 3 -2 3 0 c0 1 -1.5 1.5 -2 0.5', ink: 'indigo', w: 0.45 }] }),
    exchange: () => ({ system: 'exchange', name: 'Rumi', size: 8, strokes: [{ d: 'M4 1 C7 3 7 6 4 7 C1 6 1 3 4 1 M4 1 L4 7', ink: 'indigo', w: 0.35 }] }),
    growth: () => ({ system: 'growth', name: 'Shams', size: 10, strokes: [{ d: star(5, 5, 4.8, 2, 12), ink: 'vermilion', w: 0.3 }, { d: rings(5, 5, [1.2]), ink: 'vermilion', w: 0.3 }] }),
  },
  insular: {
    support: () => ({ system: 'support', name: 'Chevron strut', size: 8, strokes: [{ d: 'M0 6 L4 2 L8 6 M0 8 L4 4 L8 8', ink: 'ink', w: 0.45 }] }),
    vascular: () => ({ system: 'vascular', name: 'Knotwork', size: 10, strokes: [{ d: 'M0 2 C5 2 5 8 10 8 M0 8 C5 8 5 2 10 2', ink: 'indigo', w: 0.7 }, { d: 'M0 2 C5 2 5 8 10 8', ink: 'paper', w: 0.25 }] }),
    exchange: () => ({ system: 'exchange', name: 'Acanthus', size: 8, strokes: [{ d: 'M1 7 Q2 3 4 1 Q6 3 7 7 M2 5 L3 5.6 M6 5 L5 5.6 M4 1 L4 7', ink: 'indigo', w: 0.35 }] }),
    growth: () => ({ system: 'growth', name: 'Whirligig', size: 10, strokes: [{ d: spiralDots(10), ink: 'vermilion', w: 0.3 }] }),
  },
  byzantine: {
    support: () => ({ system: 'support', name: 'Tesserae', size: 6, strokes: [{ d: 'M0.4 0.4 h2.4 v2.4 h-2.4Z M3.2 3.2 h2.4 v2.4 h-2.4Z', ink: 'ink', w: 0.3 }] }),
    vascular: () => ({ system: 'vascular', name: 'Cloisonné', size: 8, strokes: [{ d: 'M0 4 C2 1 6 7 8 4 M0 6 C2 3 6 9 8 6', ink: 'indigo', w: 0.4 }] }),
    exchange: () => ({ system: 'exchange', name: 'Imbrication', size: 6, strokes: [{ d: 'M0 3 A3 3 0 0 0 6 3 M-3 6 A3 3 0 0 0 3 6 M3 6 A3 3 0 0 0 9 6', ink: 'indigo', w: 0.35 }] }),
    growth: () => ({ system: 'growth', name: 'Nimbus', size: 8, strokes: [{ d: rings(4, 4, [1, 2.2, 3.4]), ink: 'vermilion', w: 0.3 }] }),
  },
};

const cache = new Map<number, Record<StructuralSystem, Motif>>();
/** The four motifs this world draws its cells in, each scaled a little by its own seeded growth pitch. */
export function motifsOf(seed: number): Record<StructuralSystem, Motif> {
  const hit = cache.get(seed); if (hit) return hit;
  const t = traditionOf(seed).tradition, set = MOTIFS[t];
  const out = Object.fromEntries((['support', 'vascular', 'exchange', 'growth'] as const).map(s => { const m = set[s](); return [s, { ...m, base: m.size, size: m.size * (0.8 + 0.4 * raw(seed, `motif:${s}`)) }]; })) as Record<StructuralSystem, Motif>;
  cache.set(seed, out); return out;
}
