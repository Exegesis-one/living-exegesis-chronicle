import { describe, it, expect } from 'vitest';
import { gunzipSync } from 'zlib'; import { readFileSync } from 'fs';
import { migrateWorld } from '@/lib/world-migrate';
import { enableSystems } from '@/lib/native-systems';
import { communalLore } from '@/lib/native-lore';
import { describeShelter, isCivic, type Shelter } from '@/lib/native-shelter';
import { juvenile } from '@/lib/native-grammar';

const sh = (kind: Shelter['kind'], features: string[] = []): Shelter => ({ id: 'x', kind, tx: 0, ty: 0, quality: 0.5, room: 0, opening: 1, features, materials: ['stone', 'thatch'], by: [], since: 0 });

describe('buildings', () => {
  it('workshops and halls are civic and named for their work', () => {
    expect(isCivic(sh('workshop'))).toBe(true);
    expect(isCivic(sh('cave'))).toBe(false);
    expect(describeShelter(sh('workshop', ['wall', 'roof', 'work:hunt']))).toBe('stone-walled thatch-roofed workshop for hunt');
    expect(describeShelter(sh('hall', ['wall']))).toBe('stone-walled gathering hall');
  });
});

describe('communal lore', () => {
  enableSystems();
  const w = migrateWorld(JSON.parse(gunzipSync(readFileSync('public/worlds/seed-15.world')).toString())) as never as import('@/lib/native-civilization').NativeCivilization;
  const live = w.people.filter(p => p.diedAt === undefined);
  it('children carry no settlement lore', () => {
    for (const p of live.filter(p => juvenile(p, w.ticks))) expect(communalLore(w, p)).toBeUndefined();
  });
  it('every lore line cites a real record', () => {
    const known = new Set([...(w.mores?.deeds ?? []).map(d => d.id), ...(w.mores?.norms ?? []).map(n => n.id), ...(w.fixations ?? []).map(f => f.id), ...w.people.map(p => p.id)]);
    const told = live.map(p => communalLore(w, p)).filter(Boolean);
    expect(told.length).toBeGreaterThan(0);
    for (const l of told) for (const id of l!.ids) expect(known.has(id)).toBe(true);
  });
});
