import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { gunzipSync } from 'zlib';
import { migrateWorld } from '@/lib/world-migrate';
import { enableSystems } from '@/lib/native-systems';
import { deedAccounts } from '@/lib/native-deed-testimony';
import type { NativeCivilization } from '@/lib/native-civilization';

describe('concepts are spoken, not explained', () => {
  it('testimony never prints engine glosses or bracketed translations', () => {
    const w = migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync('public/worlds/seed-26.world')).toString()))!;
    if (w.systems) enableSystems();
    let concepts = 0;
    for (const p of w.people.filter(q => q.diedAt === undefined)) for (const a of deedAccounts(w, p)) {
      expect(a.text).not.toMatch(/That is how I hold it|\[she means|I no longer say it in full|what has fed me|the trouble I keep meeting/);
      if (a.id.startsWith('concept:')) concepts++;
    }
    expect(concepts).toBeGreaterThan(0);
  }, 300000);
});
