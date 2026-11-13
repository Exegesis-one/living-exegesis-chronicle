import { describe, expect, it } from 'vitest';
import { postGoal } from '../lib/caf/narrative-grammar';
import { NEED_DEMAND, synthesizeTelos } from '../lib/telos-synthesis';
import { planetaryAffordanceOf } from '../lib/planetary-affordance';
import { labReport } from '../lib/caf/lab-report';

describe('generated telos goals', () => {
  it('are deterministic and do not depend on the IAS', () => {
    expect(postGoal('k', 1)).toEqual(postGoal('k', 1));
    const a = planetaryAffordanceOf({ worldSeed: 1 } as never, true), b = planetaryAffordanceOf({ worldSeed: 2 } as never, true);
    expect(synthesizeTelos('same', a).goals).toEqual(synthesizeTelos('same', b).goals);
  });
  it('diverge: hundreds of distinct goals, every need mapped to a demand', () => {
    const goals = new Set<string>(), needs = new Set<string>();
    for (let i = 0; i < 150; i++) for (let j = 0; j < 3; j++) { const g = postGoal(`s${i}`, j); goals.add(g.statement); g.needs.forEach(n => needs.add(n)); }
    expect(goals.size).toBeGreaterThan(200);
    for (const n of needs) expect(Object.keys(NEED_DEMAND[n as keyof typeof NEED_DEMAND]).length).toBeGreaterThan(0);
  });
  it('the lab prints the native world and says where its own posit differs', () => {
    const r = labReport(5), native = r.find(s => s.id === 'native')!;
    expect(native.text).toContain('HIDDEN TELOS'); expect(native.text).toContain('LAB POSIT vs NATIVE');
    expect(r[0]!.id).toBe('native');
  }, 60000);
});
