/** Full-screen play is a reading of the recorded world, not a second clock.
 * Ordinary play never advances history. Only an explicit rest or sleep does. */
export const PLAY_TICKS = { walk: 0, talk: 0, pause: 0, rest: 24, sleep: 100 } as const;
export type PlayActivity = keyof typeof PLAY_TICKS;

export function ticksFor(activity: PlayActivity): number {
  return PLAY_TICKS[activity];
}

/** A conversation or open pause folio captures input; the walker stays put. */
export function canWalk(activity: 'walk' | 'talk' | 'pause' | 'rest' | 'sleep'): boolean {
  return activity === 'walk';
}
