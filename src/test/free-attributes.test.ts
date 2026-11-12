import { describe, expect, it } from 'vitest';
import { BIRTH, fillFree } from '@/lib/free-attributes';
import { cafTrial, renderTrial } from '@/lib/caf/trial';
import { readWorld } from '@/lib/caf/world-reading';
import { planetaryAffordanceOf } from '@/lib/planetary-affordance';
import { positSapientBody } from '@/lib/sapient-body';
import type { AmnesiacState } from '@/lib/amnesiac';

const history = (s: number) => { const pav = planetaryAffordanceOf({ worldSeed: s } as AmnesiacState), world = readWorld(pav); return { world, body: positSapientBody(s, world.carrying) }; };
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

describe('a telos point fills free attributes only where the history allows', () => {
  it('is deterministic', () => { for (const s of SEEDS.slice(0, 10)) expect(fillFree(s, 'hatching-order', history(s))).toEqual(fillFree(s, 'hatching-order', history(s))); });
  it('never returns a value the history contradicts', () => {
    for (const s of SEEDS) for (const t of ['hatching-order', 'marked-way', undefined]) { const h = history(s); for (const f of fillFree(s, t, h)) if (f.value) expect(BIRTH.contradicts(f.value as 'egg-clutch', h)).toBeUndefined(); }
  });
  it('takes the suggestion when nothing contradicts it, and says the source is the point', () => {
    let taken = 0;
    for (const s of SEEDS) { const h = history(s), f = fillFree(s, 'hatching-order', h)[0]!; if (!BIRTH.contradicts('egg-clutch', h)) { taken++; expect(f.value).toBe('egg-clutch'); expect(f.source).toBe('telos'); expect(f.telosRefused).toBeUndefined(); } }
    expect(taken).toBeGreaterThan(0);
  });
  it('refuses a contradicted suggestion, keeps the reason, and draws from what survives', () => {
    let refused = 0;
    for (const s of SEEDS) {
      const h = history(s), f = fillFree(s, 'hatching-order', h)[0]!, why = BIRTH.contradicts('egg-clutch', h);
      if (why) { refused++; expect(f.source).toBe('drawn'); expect(f.value).not.toBe('egg-clutch'); expect(f.telosRefused).toBe(why); expect(f.considered[0]).toMatchObject({ value: 'egg-clutch', by: 'telos', rejected: why }); }
    }
    expect(refused).toBeGreaterThan(0);
  });
  it('a point with no suggestion for this attribute changes nothing: the draw is the same with or without it', () => {
    for (const s of SEEDS.slice(0, 40)) expect(fillFree(s, 'marked-way', history(s))).toEqual(fillFree(s, undefined, history(s)));
  });
  it('the trial sheet reports egg-laying met or unmet from the filled attribute, and prints it', () => {
    let met = 0, unmet = 0;
    for (const s of SEEDS.slice(0, 120)) {
      const t = cafTrial(s, 'hatching-order'), c = t.telos!.checks.find(x => x.need === 'egg-laying')!, birth = t.free.find(f => f.id === 'birth')!;
      if (birth.source === 'telos') { met++; expect(c.status).toBe('met'); } else { unmet++; expect(c.status).toBe('unmet'); expect(c.revise).toBeTruthy(); expect(c.why).toBe(birth.telosRefused); }
      expect(renderTrial(t)).toMatch(/FREE ATTRIBUTES/);
    }
    expect(met).toBeGreaterThan(0); expect(unmet).toBeGreaterThan(0);
  });
});
