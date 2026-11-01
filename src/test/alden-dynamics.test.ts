import { describe, expect, it } from 'vitest';
import { advanceEncounter, beginEncounter, horizonOf, speakerOf, ALDEN_NODES } from '@/lib/alden-encounter';

describe('Alden v1.0 conversation dynamics', () => {
  it('touched-node sovereignty: every topic answers the turn it is addressed', () => {
    for (const node of ALDEN_NODES) {
      const after = advanceEncounter(advanceEncounter(beginEncounter(), 'brother'), node.id);
      expect(speakerOf(after).id).toBe(node.id);
      expect(horizonOf(after)).toHaveLength(5);
    }
  });

  it('peripheral topics in each basin reach the floor from the grief well', () => {
    for (const id of ['grave', 'gate', 'sexton', 'weir', 'sluice', 'council', 'hammer']) {
      let s = beginEncounter();
      for (const t of ['mother', 'brother', 'chair']) s = advanceEncounter(s, t);
      expect(speakerOf(advanceEncounter(s, id)).id).toBe(id);
    }
  });

  it('refractory dampening: a hub that just spoke takes in less flow', () => {
    let s = advanceEncounter(beginEncounter(), 'mother');
    const spokenRecently = advanceEncounter(s, 'grave').energy['mother'] ?? 0;
    const fresh = advanceEncounter({ ...s, spoken: [] }, 'grave').energy['mother'] ?? 0;
    expect(spokenRecently).toBeLessThan(fresh);
    s = advanceEncounter(advanceEncounter(s, 'grave'), 'gate');
    expect(s.spoken).toEqual(['gate', 'grave']);
  });
});
