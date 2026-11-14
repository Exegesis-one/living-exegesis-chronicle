import { describe, it, expect } from 'vitest';
import { cohortsOf } from '@/lib/controversy-network';
import type { NativePerson } from '@/lib/native-civilization';

describe('controversy network cohorts', () => {
  it('founders have no birth record; born people split by birth tick', () => {
    const p = (id: string, bornAt?: number) => ({ id, ...(bornAt === undefined ? {} : { bornAt }) }) as NativePerson;
    const c = cohortsOf([p('f'), p('a', 10), p('b', 20), p('c', 30)]);
    expect(c.get('f')).toBe('Founders');
    expect(c.get('a')).toBe('Early-born');
    expect(c.get('b')).toBe('Middle-born');
    expect(c.get('c')).toBe('Late-born');
  });
});
