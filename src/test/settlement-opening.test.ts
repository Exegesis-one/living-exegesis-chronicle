import { describe, expect, it } from 'vitest';
import { settlementOpening } from '@/lib/settlement-opening';

const map = { w: 100, h: 100, sites: [{ id: 'camp', tx: 10, ty: 10 }, { id: 'town', tx: 60, ty: 60 }], people: [] };
const building = (id: string, by: string, tx = 61) => ({ id, kind: 'house', tx, ty: 60, features: ['wall', 'roof', 'hearth'], materials: ['wood'], by: [by] });
describe('recorded settlement opening', () => {
  it('opens on built town rather than a larger undeveloped population', () => {
    const world = { people: [...Array.from({ length: 30 }, (_, i) => ({ id: `c${i}`, siteId: 'camp' })), { id: 't', siteId: 'town', home: 'house' }], shelters: { at: { house: building('house', 't') } } };
    const before = JSON.stringify(world);
    expect(settlementOpening(map, world).siteId).toBe('town');
    expect(settlementOpening(map, world).tx).toBe(61);
    expect(JSON.stringify(world)).toBe(before);
  });
  it('uses actual positive craft records to distinguish equally built sites', () => {
    const world = { people: [{ id: 'c', siteId: 'camp' }, { id: 't', siteId: 'town' }], shelters: { at: { c: building('c', 'c', 10), t: building('t', 't') } }, techSite: { town: { join: { fit: 2, name: 'retained joint', by: 't' } }, camp: { failed: { fit: 0, name: 'failed', by: 'c' } } } };
    expect(settlementOpening(map, world).siteId).toBe('town');
  });
  it('retains construction made by a deceased builder without making them a living resident', () => {
    const world = { people: [{ id: 'dead', siteId: 'town', diedAt: 20 }, { id: 'c', siteId: 'camp' }], shelters: { at: { t: building('t', 'dead') } } };
    expect(settlementOpening(map, world)).toMatchObject({ siteId: 'town', residents: 0, tx: 61 });
  });
  it('uses population only as a deterministic lightweight fallback when there are no construction records', () => {
    expect(settlementOpening({ ...map, people: [{ id: 't', site: 'town', tx: 60, ty: 60 }] }).siteId).toBe('town');
    expect(settlementOpening({ ...map, sites: [] })).toMatchObject({ tx: 50, ty: 50 });
  });
});