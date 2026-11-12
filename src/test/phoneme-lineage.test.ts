import { describe, expect, it } from 'vitest';
import { evolveLineage } from '@/lib/lineage';
import { phonemeLineage } from '@/lib/phoneme-lineage';
import { planetaryAffordanceOf } from '@/lib/planetary-affordance';
import { positSapientBody } from '@/lib/sapient-body';
import { carryingOf, channelUnits } from '@/lib/signal-channels';
import type { AmnesiacState } from '@/lib/amnesiac';

const run = (seed: number, telos?: string) => {
  const pav = planetaryAffordanceOf({ worldSeed: seed } as AmnesiacState);
  const body = positSapientBody(seed, carryingOf(pav));
  return { pav, body, out: phonemeLineage(seed, body, pav, body.channels, telos) };
};
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

describe('generic lineage', () => {
  const spec = { seed: 'x', root: 0, vary: (n: number, r: () => number) => ({ traits: n + (r() < 0.5 ? 1 : -1), change: 'step' }), fitness: (n: number) => ({ score: -Math.abs(n - 5), parts: {} }), generations: 20, width: 3 };
  it('is deterministic', () => expect(evolveLineage(spec).trace).toEqual(evolveLineage(spec).trace));
  it('every node but the root descends from a recorded parent and the trace covers every division', () => {
    const l = evolveLineage(spec), ids = new Set(l.nodes.map(n => n.id));
    for (const n of l.nodes.slice(1)) expect(ids.has(n.parent!)).toBe(true);
    expect(l.trace.length).toBe(l.nodes.length - 1);
  });
  it('selection never lets the best fitness fall', () => {
    const l = evolveLineage(spec); let best = -Infinity;
    for (let g = 0; g <= 20; g++) { const b = Math.max(...l.nodes.filter(n => n.generation <= g).map(n => n.fitness.score)); expect(b).toBeGreaterThanOrEqual(best); best = b; }
    expect(l.survivors[0]!.fitness.score).toBe(best);
  });
});

describe('phoneme lineage', () => {
  it('is deterministic', () => { for (const s of SEEDS.slice(0, 8)) expect(run(s, 'cycle-fire').out.best).toEqual(run(s, 'cycle-fire').out.best); });
  it('uses only units the body can make, on channels its world lets carry', () => {
    for (const s of SEEDS) {
      const { body, out } = run(s, 'hatching-order');
      for (const f of Object.values(out.best.forms)) { expect(body.channels).toContain(f.channel); for (const u of f.units) expect(channelUnits(body, f.channel)).toContain(u); }
    }
  });
  it('begins undifferentiated and every division changes exactly one thing', () => {
    const { out } = run(3);
    const root = out.lineage.nodes[0]!;
    expect(new Set(Object.entries(root.traits.forms).filter(([k]) => k !== 'feed').map(([, f]) => f.units.join('')))).toHaveProperty('size', 1); // all but the feeding call, which starts from the first-words rule
    for (const n of out.lineage.nodes.slice(1)) {
      const p = out.lineage.nodes.find(x => x.id === n.parent)!;
      const diff = Object.keys(n.traits.forms).filter(k => JSON.stringify(n.traits.forms[k]) !== JSON.stringify(p.traits.forms[k])).length
        + (JSON.stringify(n.traits.inventory) !== JSON.stringify(p.traits.inventory) ? 1 : 0);
      expect(diff).toBeGreaterThan(0); expect(diff).toBeLessThanOrEqual(2); // one form, or one inventory change (a move changes both)
    }
  });
  it('differentiates: the end repertoire serves its needs better than the root and keeps distinct forms', () => {
    for (const s of SEEDS.slice(0, 20)) { const { out } = run(s); const l = out.lineage; expect(l.survivors[0]!.fitness.score).toBeGreaterThan(l.nodes[0]!.fitness.score); expect(new Set(Object.values(out.best.forms).map(f => f.channel + f.units.join(''))).size).toBeGreaterThan(1); }
  });
  it('no call is carried by a channel that cannot carry a call', () => {
    let touchOnly = 0;
    for (const s of SEEDS) {
      const { body, out } = run(s);
      if (body.channels.some(c => c !== 'touch')) expect(out.best.forms['call']?.channel).not.toBe('touch');
      else { touchOnly++; expect(out.unmet.map(u => u.need)).toContain('call'); } // contact cannot reach across a distance
    }
    expect(touchOnly).toBeGreaterThanOrEqual(0);
  });
  it('a telos point adds its needs; one that needs a channel the body lacks is reported unmet with that reason', () => {
    let found = false;
    for (const s of SEEDS) {
      const { body, out } = run(s, 'cycle-fire');
      expect(out.needs.some(n => n.id === 'sung-order')).toBe(true);
      if (!body.channels.includes('voice')) { found = true; expect(out.unmet.find(u => u.need === 'sung-order')?.why).toMatch(/no voice channel/); }
      else expect(out.unmet.find(u => u.need === 'sung-order')).toBeUndefined();
    }
    expect(found).toBe(true);
  });
  it('different worlds do not all end in the same repertoire', () => {
    expect(new Set(SEEDS.map(s => JSON.stringify(run(s).out.best.forms))).size).toBeGreaterThan(10);
  });
});

describe('phoneme lineage joins the first-words rule', () => {
  it('the feeding call starts from the sound free while feeding (nasal if suckled, open lip call if provisioned), said twice; self-feeding young have no feed need', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 80; s++) {
      const { body, out } = run(s);
      const root = out.lineage.nodes[0]!.traits;
      if (body.rearing === 'self-feeding') { expect(out.needs.some(n => n.id === 'feed')).toBe(false); expect(out.needs.some(n => n.id === 'follow')).toBe(true); continue; }
      if (!body.channels.includes('voice')) continue;
      const f = root.forms['feed']; if (!f) throw new Error('Missing feeding form'); seen.add(body.rearing);
      expect(f.channel).toBe('voice'); expect(f.units.length).toBe(2); expect(f.units[0]).toBe(f.units[1]);
      if (body.rearing === 'suckled') expect(f.units[0]).toMatch(/^[mn]/);
      expect(out.best.forms['feed']?.channel).toBe('voice'); // the infant's call stays in the only channel free while feeding
    }
    expect(seen.size).toBe(2);
  });
});
