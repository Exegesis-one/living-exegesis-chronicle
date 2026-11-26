// Pure motion and reveal rules shared by the WebGL shader and tests. Nothing here is saved or used as evidence.
import { canvasState } from './world-canvas';

/** How much of each layer of the recorded world is shown: land relief, its water, plants, animals and settlements (0..1). */
export interface Reveal { land: number; water: number; plants: number; animals: number; settle: number }
export const FULL_REVEAL: Reveal = { land: 1, water: 1, plants: 1, animals: 1, settle: 1 };
const c01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => { const x = c01(v); return x * x * (3 - 2 * x); };

/** The opening shows the world in the order its records reach: ground rises and water gathers, then evolved growers spread,
 *  then eaters move among them, and only once residents are recorded do their homes and people appear. */
export function openingReveal(frames: readonly { id: string; epoch: string }[], index: number): Reveal {
  if (!frames.length) return { land: 0, water: 0, plants: 0, animals: 0, settle: 0 };
  if (index >= frames.length - 1) return FULL_REVEAL;
  const s = canvasState(frames as { id: string; epoch: string }[], index);
  if (s.stage === 'land') { const land = ease(0.15 + 0.85 * s.land); return { land, water: ease((s.land - 0.35) / 0.65), plants: 0, animals: 0, settle: 0 }; }
  const eco = frames.filter(f => f.epoch === 'Ecological radiation').length, seen = frames.slice(0, index + 1).filter(f => f.epoch === 'Ecological radiation').length;
  const p = eco ? seen / eco : 1;
  if (s.stage === 'life') return { land: 1, water: 1, plants: ease(p * 1.6), animals: ease((p - 0.45) / 0.55), settle: 0 };
  const rest = frames.length - 1 - frames.findIndex((f, i) => i <= index && !['Physical descent', 'Origin of life', 'Common ancestry', 'Ecological radiation'].includes(f.epoch));
  const later = frames.slice(0, index + 1).filter(f => !['Physical descent', 'Origin of life', 'Common ancestry', 'Ecological radiation'].includes(f.epoch)).length;
  return { land: 1, water: 1, plants: 1, animals: 1, settle: ease(0.25 + 0.75 * later / Math.max(1, rest)) };
}

/** Walk cycle constants (also written into the shader). Kind 2 = roaming beast, 3 = ambling person, 4 = person at work (steps in place, no stride). */
export const WALK = { beast: { leg: 0.9, stride: 0.42, cadence: 5.5 }, person: { leg: 1.5, stride: 0.34, cadence: 4.2 } } as const;
/** How far a vertex at height `h` above the feet on side `side` (+1/-1) moves along the walking direction at time t. Upper body never strides. */
export function strideOffset(kind: number, h: number, side: number, t: number, phase: number): number {
  if (kind < 1.5 || kind > 3.5) return 0;
  const w = kind < 2.5 ? WALK.beast : WALK.person, f = Math.max(0, 1 - h / w.leg);
  return Math.sin(t * w.cadence + phase + (side >= 0 ? 0 : Math.PI)) * w.stride * f;
}
