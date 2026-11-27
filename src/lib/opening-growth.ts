import type { Reveal } from './territory-motion';

/** Presentation seconds, not simulated years. Bound growth even when loaded records jump straight to the last frame. */
export const GROWTH_SECONDS = { water: 5, plants: 7, animals: 4, settle: 8 } as const;
export const BARE_GROUND: Reveal = { land: 1, water: 0, plants: 0, animals: 0, settle: 0 };
export function growOpening(current: Reveal, target: Reveal, seconds: number): Reveal {
  const dt = Math.max(0, Math.min(seconds, 0.25));
  const advance = (key: keyof typeof GROWTH_SECONDS) => Math.max(current[key], Math.min(target[key], current[key] + dt / GROWTH_SECONDS[key]));
  const water = advance('water');
  const plants = current.water >= 0.7 ? advance('plants') : current.plants;
  const animals = current.plants >= 0.5 ? advance('animals') : current.animals;
  const settle = current.plants >= 0.9 && current.animals >= 0.8 ? advance('settle') : current.settle;
  return { land: 1, water, plants, animals, settle };
}