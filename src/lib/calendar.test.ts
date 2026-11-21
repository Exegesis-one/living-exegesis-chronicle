import { describe, it, expect, afterEach } from 'vitest';
import { CALENDAR, calendarOf, temperatureAt, SCRIPTED_YEAR } from './calendar';
import { weatherAt } from './hydrology';
import { planetaryAffordanceOf } from './planetary-affordance';
import { worldSeedOf } from './community-text';
import { emptyAmnesiac } from './amnesiac';

afterEach(() => { CALENDAR.on = false; });

describe('IAS-derived calendar', () => {
  it('is off by default and the scripted year is unchanged', () => {
    expect(CALENDAR.on).toBe(false);
    expect(weatherAt(0, 1).season).toBe('spring'); expect(weatherAt(240 * 3, 1).season).toBe('winter');
  });
  it('reads the same energy and density fields as the PAV', () => {
    for (const w of [3, 11, 42]) {
      const s = { ...emptyAmnesiac(), worldSeed: w } as any, seed = worldSeedOf(s), raw = planetaryAffordanceOf(s).raw, c = calendarOf(seed);
      expect(c.year).toBe(Math.round(SCRIPTED_YEAR * (0.6 + 0.8 * raw.energyFlux)));
      if (raw.energyFlux >= 0.75) expect(c.amp).toBeLessThan(0.06);
    }
  });
  it('worlds differ in year length and swing, and a mantle-only world has no seasons', () => {
    const cs = Array.from({ length: 200 }, (_, i) => calendarOf(i + 1));
    expect(new Set(cs.map(c => c.year)).size).toBeGreaterThan(50);
    expect(cs.some(c => c.seasonal)).toBe(true); expect(cs.some(c => !c.seasonal)).toBe(true);
    for (const c of cs) { expect(c.year).toBeGreaterThanOrEqual(0.6 * SCRIPTED_YEAR - 1); expect(c.year).toBeLessThanOrEqual(1.4 * SCRIPTED_YEAR + 1); }
  });
  it('temperature swings with the year when on, stays flat when amp ~ 0', () => {
    CALENDAR.on = true;
    const seasonal = Array.from({ length: 200 }, (_, i) => i + 1).find(s => calendarOf(s).seasonal && !calendarOf(s).flare)!;
    const flat = Array.from({ length: 200 }, (_, i) => i + 1).find(s => calendarOf(s).amp < 0.06)!;
    const c = calendarOf(seasonal), span = (s: number, y: number) => { const v = Array.from({ length: 24 }, (_, k) => temperatureAt(k * y / 24, s)); return Math.max(...v) - Math.min(...v); };
    expect(span(seasonal, c.year)).toBeGreaterThan(0.2); expect(span(flat, calendarOf(flat).year)).toBeLessThan(0.05);
    expect(weatherAt(5, seasonal).temperature).toBeGreaterThan(0);
  });
});
