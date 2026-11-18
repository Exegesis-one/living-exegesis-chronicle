import { describe, it, expect } from 'bun:test';
import { readFileSync } from 'fs'; import { gunzipSync } from 'zlib';
import { unpackWorld } from './world-pack';
import { basinsOf } from './native-basins';
describe('basins', () => {
  it('describes places from what happened, and leaves the world alone', () => {
    const w: any = unpackWorld(JSON.parse(gunzipSync(readFileSync('public/worlds/seed-3.world')).toString())), before = JSON.stringify(w.sites);
    const b = basinsOf(w), again = basinsOf(w);
    expect(JSON.stringify(b)).toBe(JSON.stringify(again)); expect(JSON.stringify(w.sites)).toBe(before);
    for (const id of Object.keys(b)) expect(w.sites.some((s: any) => s.id === id)).toBe(true);
  });
});
