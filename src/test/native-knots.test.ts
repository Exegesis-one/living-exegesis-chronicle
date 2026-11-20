import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { migrateWorld } from '@/lib/world-migrate';
import type { NativeCivilization } from '@/lib/native-civilization';
import { nativeAside } from '@/lib/native-voice';

const w = migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync('public/worlds/seed-19.world')).toString()))!;
const living = w.people.filter(p => p.diedAt === undefined);
const p = living.find(q => q.home && w.shelters?.at[q.home])!;

describe('map of knots answers clicked things and people', () => {
  it('a resident speaks of their own home and who shares it', () => {
    const r = nativeAside(w, p, p.home!, 0);
    expect(r.text).toContain('where I sleep');
  });
  it('a work fixture at their own place is known', () => {
    const r = nativeAside(w, p, `${p.siteId}:fire:0`, 0);
    expect(r.text).toContain('fire ring');
  });
  it('a housemate is known by the shared roof even without shared work', () => {
    const mate = living.find(q => q.id !== p.id && q.home === p.home);
    if (!mate) return;
    expect(nativeAside(w, p, mate.id, 0).text).toMatch(/same roof|came from|my own child|share a parent|bound/);
  });
});
