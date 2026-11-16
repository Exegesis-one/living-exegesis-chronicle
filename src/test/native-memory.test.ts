import { describe, expect, it } from 'bun:test';
import { buildEvolutionaryWorld } from '../lib/evolutionary-world';
import { emptyAmnesiac } from '../lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '../lib/native-civilization';
import { activation, budgetOf } from '../lib/native-memory';

const grow = (seed: number, ticks: number) => { let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)); for (let d = 0; d < ticks; d += 512) w = growNativeCivilization(w, 512, false); return w; };

describe('knowledge as a budgeted associative network', () => {
  const w = grow(13, 3584), again = grow(13, 3584);
  const lapses = (w.lifeEvents ?? []).filter(l => l.kind === 'lapse');
  it('is deterministic', () => { expect(JSON.stringify(again.people.map(p => p.mem))).toBe(JSON.stringify(w.people.map(p => p.mem))); });
  it('keeps a trace and links for what people know', () => {
    const p = w.people.find(q => q.diedAt === undefined && Object.keys(q.known).length > 50)!;
    const traced = Object.keys(p.known).filter(r => p.mem?.t[r]);
    expect(traced.length).toBeGreaterThan(Object.keys(p.known).length * 0.5);
    expect(Object.keys(p.mem!.link).length).toBeGreaterThan(0);
    for (const r of traced.slice(0, 20)) expect(Number.isFinite(activation(w, p, r))).toBe(true);
  });
  it('lets words be forgotten, each lapse a recorded life event on a referent', () => {
    expect(lapses.length).toBeGreaterThan(10);
    for (const l of lapses.slice(0, 50)) { expect(l.ref).toBeTruthy(); expect(w.descent.radiation.nodes.some(n => n.id === l.ref) || w.descent.lexicon.some(x => x.referent === l.ref)).toBe(true); }
  });
  it('bounds how much anyone holds near their budget', () => {
    for (const p of w.people.filter(q => q.diedAt === undefined)) expect(Object.keys(p.known).length).toBeLessThanOrEqual(budgetOf(w, p) + 60);
  });
  it('never mutates the world it grew from', () => {
    const base = grow(13, 1024), snap = JSON.stringify(base.people.map(p => [p.mem, Object.keys(p.known).length])); growNativeCivilization(base, 512, false);
    expect(JSON.stringify(base.people.map(p => [p.mem, Object.keys(p.known).length]))).toBe(snap);
  }, 120000);
});
