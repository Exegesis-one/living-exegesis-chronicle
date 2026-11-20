import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildModels } from '@/lib/territory-models';
import { homeOf, isCivic, type Shelter } from '@/lib/native-shelter';
import type { NativeCivilization } from '@/lib/native-civilization';
import type { Territory } from '@/lib/native-territory';
import { migrateWorld } from '@/lib/world-migrate';
import { bodyPlanOf } from '@/lib/native-bodyplan';

const territory: Territory = { n: 64, span: 4, S: 16, x0: 0, y0: 0, seaLevel: 0,
  height: new Float32Array(4096).fill(1), sea: new Uint8Array(4096), river: new Uint8Array(4096),
  cliff: new Uint8Array(4096), cover: new Uint8Array(4096), covers: ['rock'], water: new Float32Array(4096).fill(NaN) };
const shelter = (kind: Shelter['kind'], features: string[]): Shelter => ({ id: 'recorded-place', kind,
  tx: 1, ty: 1, room: 4, quality: 0.5, opening: 1, materials: ['stone', 'thatch'], features, by: [], since: 100 });
const draw = (s: Shelter) => buildModels(territory, [{ shelter: s, features: s.features }], [], () => 4, 0, () => [128, 124, 118]);

describe('recorded construction reaches the territory mesh', () => {
  it('draws the real 3D ancestral creature in terrain while keeping its selectable identity', () => {
    const w=migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync('public/worlds/seed-26.world')).toString()));
    const ancestor=w?.descent.radiation.sapientId;if(!w||!ancestor)throw new Error('Missing real ancestry');
    const plan=bodyPlanOf(w,ancestor);if(!plan)throw new Error('Missing plan');
    const person={id:'resident',name:'R',tx:1,ty:1,plan};
    const solid=buildModels(territory,[],[person],()=>4,0,()=>[128,124,118]);
    const flat=buildModels(territory,[],[{...person,planar:true}],()=>4,0,()=>[128,124,118]);
    expect(solid.people).toEqual(flat.people);
    expect(solid.count).toBeGreaterThan(flat.count+100);
    expect(Array.from(solid.pos).every(Number.isFinite)).toBe(true);
  });
  it('keeps a planar resident’s real selectable anchor without creating a second 3D body', () => {
    const resident = { id: 'resident', name: 'R', tx: 1, ty: 1 };
    const flat = buildModels(territory, [], [{ ...resident, planar: true }], () => 4, 0, () => [128,124,118]);
    const solid = buildModels(territory, [], [resident], () => 4, 0, () => [128,124,118]);
    expect(flat.people).toEqual(solid.people);
    expect(flat.people.map(p=>p.id)).toEqual(['resident']);
    expect(flat.count).toBeLessThan(solid.count);
  });
  for (const kind of ['built', 'workshop', 'hall'] as const) it(`${kind} creates visible construction, not just a hit target`, () => {
    const model = draw(shelter(kind, ['wall', 'roof']));
    expect(model.places.map(p => p.id)).toEqual(['recorded-place']);
    expect(model.count).toBeGreaterThan(100);
    expect([...model.pos].every(Number.isFinite)).toBe(true);
  });
  it('older cave histories retain and display their recorded additions', () => {
    expect(draw(shelter('cave', ['wall', 'roof', 'work:hall'])).count).toBeGreaterThan(draw(shelter('cave', [])).count);
  });
  it('civic buildings are not assigned as sleeping homes', () => {
    const s = shelter('workshop', []);
    const w = { shelters: { at: { [s.id]: s } } } as NativeCivilization;
    expect(isCivic(s)).toBe(true);
    expect(homeOf(w, { home: s.id } as NativeCivilization['people'][number])).toBeUndefined();
  });
  it('shipped world 19 retains the approved houses, workshops and halls', () => {
    const w = JSON.parse(gunzipSync(readFileSync('public/worlds/seed-19.world')).toString()) as NativeCivilization;
    const all = Object.values(w.shelters?.at ?? {});
    expect(all.filter(s => s.kind === 'built')).toHaveLength(7);
    expect(all.filter(s => s.kind === 'workshop')).toHaveLength(11);
    expect(all.filter(s => s.kind === 'hall')).toHaveLength(6);
  });
});