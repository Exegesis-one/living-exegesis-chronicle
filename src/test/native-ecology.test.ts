import { describe, expect, it } from 'bun:test';
import { buildEvolutionaryWorld } from '../lib/evolutionary-world';
import { emptyAmnesiac } from '../lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '../lib/native-civilization';
import { ecologyReport, biotaOf } from '../lib/native-ecology';

const found = (seed: number) => foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
const grow = (seed: number, ticks: number) => { let w = found(seed); for (let d = 0; d < ticks; d += 512) w = growNativeCivilization(w, 512, false); return w; };

describe('water, plants, animals and a living', () => {
  const w = grow(53, 3072), again = grow(53, 3072), rep = ecologyReport(w);
  it('are deterministic', () => { expect(JSON.stringify(again.eco)).toBe(JSON.stringify(w.eco)); });
  it('never mutate the world they grew from', () => {
    const base = grow(53, 1024), snap = JSON.stringify(base.eco); growNativeCivilization(base, 512, false);
    expect(JSON.stringify(base.eco)).toBe(snap);
  }, 120000);
  it('keep every site state inside its bounds', () => {
    for (const s of Object.values(w.eco!.sites)) {
      for (const k of ['soil', 'dirt', 'plants', 'herb', 'pred', 'elev'] as const) { expect(s[k]).toBeGreaterThanOrEqual(0); expect(s[k]).toBeLessThanOrEqual(1); }
      expect(s.surface).toBeGreaterThanOrEqual(0); expect(s.surface).toBeLessThanOrEqual(1.5);
    }
  });
  it('take their room for plants, grazers and hunters from the lineages near each site', () => {
    for (const s of w.sites) { const b = biotaOf(w, s.ecologyId); expect(b.prod + b.graze + b.hunt).toBeGreaterThan(0.99); expect(b.prod + b.graze + b.hunt).toBeLessThan(1.01); }
  });
  it('let people gather, hunt, go thirsty and fall ill', () => {
    expect(rep.stats!.gathers).toBeGreaterThan(100); expect(rep.stats!.hunts).toBeGreaterThan(0);
    expect(rep.stats!.thirst + rep.stats!.ill).toBeGreaterThan(0);
  });
  it('record every devised practice with its causes and the tool it needed', () => {
    const made = w.records.filter(r => r.process.startsWith('devised:') || r.process.startsWith('adopted:'));
    expect(made.length).toBeGreaterThan(0);
    for (const r of made) { expect(w.sites.some(s => s.id === r.parents[0])).toBe(true); expect(r.reason.length).toBeGreaterThan(10); }
    const need: Record<string, string> = { vessel: 'container', filter: 'interlaced', well: 'separating', channel: 'separating' };
    for (const s of Object.values(w.eco!.sites)) for (const a of s.access) if (need[a.kind]) expect(w.descent.tools.some(t => t.process.includes(need[a.kind]!) && a.parents.includes(t.id))).toBe(true);
  });
});
