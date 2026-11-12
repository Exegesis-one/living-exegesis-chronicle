import { describe, expect, it } from 'vitest';
import { CAFS, GLOBS, cafOf } from '@/lib/caf/registry';
import { TELOS_POINTS } from '@/lib/caf/telos';
import { cafTrial, renderTrial, surveyWorlds } from '@/lib/caf/trial';
import { TRIAL_LOG, recurringFaults, type TrialRecord } from '@/lib/caf/trial-log';
import { channelCarries } from '@/lib/signal-channels';

const ABYSS = 1976082691; // the world of trial-001

describe('CAF trial sheet', () => {
  it('lists every CAF once, in registry order', () => {
    expect(new Set(CAFS.map(c => c.id)).size).toBe(CAFS.length);
    expect(cafTrial(ABYSS).rows.map(r => r.caf)).toEqual(CAFS.map(c => c.id));
  });
  it('is the same sheet every time for the same seed', () => {
    expect(renderTrial(cafTrial(ABYSS, 'hatching-order'))).toBe(renderTrial(cafTrial(ABYSS, 'hatching-order')));
    expect(surveyWorlds(1, 20)).toEqual(surveyWorlds(1, 20));
  });
  it('only warns about an assumption the registry lists for that CAF', () => {
    for (let seed = 0; seed < 400; seed++) for (const row of cafTrial(seed).rows) for (const w of row.warnings) {
      const quoted = /^"([^"]+)"/.exec(w)?.[1];
      expect(quoted, `${row.caf}: ${w}`).toBeDefined();
      expect(cafOf(row.caf).assumes, `${row.caf}: ${w}`).toContain(quoted);
    }
  });
  it('never gives a body a channel its world cannot carry, and always leaves it one', () => {
    for (let seed = 0; seed < 400; seed++) {
      const t = cafTrial(seed);
      expect(t.body.settled).toBe(true);
      expect(t.body.channels.length).toBeGreaterThan(0);
      for (const c of t.body.channels) expect(channelCarries(c, t.world.carrying, t.body)).toBe(true);
      expect(t.english === 'spoken aloud').toBe(t.body.channels.includes('voice'));
    }
  });
  it('finds the yearly hatching rite unreachable in a world without seasons, and says how to revise it', () => {
    const t = cafTrial(ABYSS, 'hatching-order');
    expect(t.world.cycle.value).toBe('none');
    expect(t.telos?.reachable).toBe('unmet');
    expect(t.telos?.checks.find(c => c.need === 'regular-cycle')?.status).toBe('unmet');
    expect(cafTrial(ABYSS, 'no-such-point').telos).toBeUndefined();
  });
  it('gives every unmet need a suggested revision, for every point in every world tried', () => {
    for (const p of TELOS_POINTS) for (let seed = 0; seed < 200; seed++) {
      const t = cafTrial(seed, p.id);
      expect(t.telos?.checks.map(c => c.need)).toEqual([...p.needs]);
      for (const c of t.telos?.checks ?? []) if (c.status === 'unmet') expect(c.revise, `${p.id}/${c.need}`).toBeTruthy();
    }
  });
});

describe('globs', () => {
  it('are each made of at least two real CAFs and act back on at least one', () => {
    const cafs = new Set<string>(CAFS.map(c => c.id));
    expect(new Set(GLOBS.map(g => g.id)).size).toBe(GLOBS.length);
    for (const g of GLOBS) {
      expect(cafs.has(g.id)).toBe(false);
      expect(new Set(g.madeOf).size).toBe(g.madeOf.length);
      expect(g.madeOf.length).toBeGreaterThanOrEqual(2);
      expect(g.feedsBack.length).toBeGreaterThan(0);
      for (const c of g.madeOf) expect(cafs.has(c), `${g.id} made of ${c}`).toBe(true);
      for (const f of g.feedsBack) expect(cafs.has(f.to), `${g.id} acts back on ${f.to}`).toBe(true);
    }
  });
  it('appear on every sheet, strained exactly where a CAF they are made of carries a warning', () => {
    for (let seed = 0; seed < 300; seed++) {
      const t = cafTrial(seed), warned = new Set(t.rows.filter(r => r.warnings.length).map(r => r.caf));
      expect(t.globs.map(g => g.glob)).toEqual(GLOBS.map(g => g.id));
      for (const g of t.globs) expect(g.strained).toEqual(g.madeOf.filter(c => warned.has(c)));
    }
  });
});

describe('CAF trial log', () => {
  it('has unique trial ids and only real CAFs', () => {
    expect(new Set(TRIAL_LOG.map(t => t.id)).size).toBe(TRIAL_LOG.length);
    const ids = new Set<string>([...CAFS.map(c => c.id), ...GLOBS.map(g => g.id), 'premise']);
    for (const t of TRIAL_LOG) for (const f of t.faults) expect(ids.has(f.caf)).toBe(true);
  });
  it('counts a fault by the distinct worlds it was found in, widest first', () => {
    const mk = (id: string, worldSeed: number, faults: string[]): TrialRecord => ({ id, date: '2026-01-01', worldSeed, by: 'test', summary: '', faults: faults.map(fault => ({ caf: 'tools', kind: 'atom-too-narrow', fault, resolution: 'open' })) });
    const out = recurringFaults([mk('a', 1, ['assumes fire', 'assumes hands']), mk('b', 2, ['assumes fire']), mk('c', 2, ['assumes fire'])]);
    expect(out[0]).toMatchObject({ fault: 'assumes fire', worlds: 2, trials: ['a', 'b', 'c'], unresolved: true });
    expect(out[1]).toMatchObject({ fault: 'assumes hands', worlds: 1 });
  });
});

describe('a people sees by what its world gives', () => {
  it('a lightless world makes a dark-sighted body, so a seen sign still carries there; a lit world does not', () => {
    let dark = 0, lit = 0;
    for (let s = 1; s <= 200; s++) {
      const t = cafTrial(s);
      if (!t.world.carrying.sight) { dark++; expect(t.body.darkSight).toBe(true); expect(t.body.channels).toContain('sign'); expect(t.body.sightBy).toMatch(/sees by what is left/); }
      else { lit++; expect(t.body.darkSight).toBe(false); }
    }
    expect(dark).toBeGreaterThan(0); expect(lit).toBeGreaterThan(0);
  });
});
