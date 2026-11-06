import { describe, it, expect } from 'vitest';
import { rankNiches, type NicheContext } from '@/lib/niche';

const cap = { brawn: 1, dexterity: 1, cunning: 1, plasticity: 0, scruple: 2 } as never;
const base: NicheContext = { ground: 'river meadow wood', counts: {}, coins: 30, population: 10, resentment: 0, uses: [], crimes: 2, hunger: 0 };
const scoreOf = (ctx: NicheContext, trade: string) => rankNiches(cap, ctx, 1).find(r => r.niche.trade === trade)?.score ?? NaN;

describe('crisis magnitude pulls labour after the gate opens', () => {
  it('more crime raises the Constable score, not just eligibility', () => {
    expect(scoreOf({ ...base, crimes: 40 }, 'Constable')).toBeGreaterThan(scoreOf(base, 'Constable'));
  });
  it('the pull keeps rising in already-troubled places (no saturation cap)', () => {
    expect(scoreOf({ ...base, crimes: 400 }, 'Constable')).toBeGreaterThan(scoreOf({ ...base, crimes: 40 }, 'Constable'));
  });
  it('a hungrier share of residents raises food-gathering scores', () => {
    expect(scoreOf({ ...base, hunger: 8 }, 'Fisher')).toBeGreaterThan(scoreOf({ ...base, hunger: 1 }, 'Fisher'));
  });
  it('disorder pull is identified structurally: exactly Constable and Watch investigator carry it', () => {
    const tagged = rankNiches(cap, { ...base, crimes: 40, counts: { constable: 1 } }, 1).filter(r => r.niche.restoresOrder).map(r => r.niche.trade).sort();
    expect(tagged).toEqual(['Constable', 'Watch investigator']);
  });
  it('the pull size is unchanged by the refactor: crimes 40 vs 2 differs by 0.6·(ln41 − ln3)', () => {
    const d = scoreOf({ ...base, crimes: 40 }, 'Constable') - scoreOf(base, 'Constable');
    expect(d).toBeCloseTo(0.6 * (Math.log1p(40) - Math.log1p(2)), 10);
  });
});
});
