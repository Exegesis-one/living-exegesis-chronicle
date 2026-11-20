import { describe, expect, it } from 'vitest';
import { portraitState } from '../lib/native-portrait-state';
import { APPEAR, looksOf, lookAt } from '../lib/native-appearance';
import { portraitPairOf } from '../lib/portrait-view';
import type { NativePerson, NativeCivilization } from '../lib/native-civilization';
import type { BodyPlan } from '../lib/native-bodyplan';

const person: NativePerson = { id: 'p', name: 'P', siteId: 'site', ancestorId: 'a', nameParents: [], originEpisodeId: 'o', known: {}, stories: [], games: [], bornAt: 0 };
const world = (p = person): NativeCivilization => ({ descent: { seed: 19, radiation: { nodes: [] } }, people: [p], sites: [], ticks: 2000, lifeEvents: [], records: [] } as unknown as NativeCivilization);
const plan: BodyPlan = { nodeId: 'a', trunk: 2, head: true, limbs: 3, joints: 2, arms: 3, fingers: 4, eyes: 5, mouth: 'jaw', grafts: [], ornaments: 0, stores: 0, buds: 0, size: .5, mobility: .5, sensing: .5, manipulation: .5, cohesion: .5, ingestion: .5, darkSight: false, hue: 100, sat: .3, inherited: 1, why: [] };
describe('causal portrait inputs', () => {
  it('allows real grooming and clothing adoption on active ticks', () => {
    expect(APPEAR.on).toBe(true);
  });
  it('expresses inherited build in facial landmarks, not a random face assigned by name', () => {
    const app = lookAt(person, { pigment: .5, coat: 0, curl: .5, tone: .5, stature: .2, girth: .2, reach: .2 }, 2000);
    const show = { display: 0, investment: 0, female: false, aged: 0 };
    const narrow = portraitPairOf('p', plan, app, show);
    const broad = portraitPairOf('p', plan, { ...app, girth: .8, stature: .8, reach: .8 }, show);
    expect(broad.face?.pos).not.toEqual(narrow.face?.pos);
    expect((broad.face?.max[0] ?? 0) - (broad.face?.min[0] ?? 0)).toBeGreaterThan((narrow.face?.max[0] ?? 0) - (narrow.face?.min[0] ?? 0));
    expect(portraitPairOf('another-name', plan, app, show).face?.pos).toEqual(narrow.face?.pos);
  });
  it('caps every scene at its displayed tick before reading harms or possessions', () => {
    expect(portraitState(world(), person, 500).age).toBe(15);
    expect(portraitState(world(), { ...person, diedAt: 300 }, 500).at).toBe(300);
  });
  it('uses actual birth and freezes age at death', () => {
    expect(portraitState(world(), person).age).toBe(60);
    expect(portraitState(world(), { ...person, diedAt: 1000 }).age).toBe(30);
    expect(portraitState(world(), { ...person, bornAt: 1500 }).aged).toBe(0);
  });
  it('does not convert inherited hardship into a personal wound or invented tattoo', () => {
    const p = { ...person, scars: .3 };
    expect(portraitState(world(p), p).wounds).toEqual([]);
  });
  it('retrieves only this person’s recorded harms up to the displayed tick', () => {
    const w = world(); w.lifeEvents = [
      { id: 'real', tick: 100, kind: 'wound', personId: 'p', siteId: 'site', value: .4 },
      { id: 'other', tick: 100, kind: 'wound', personId: 'q', siteId: 'site', value: .4 },
      { id: 'future', tick: 2100, kind: 'wound', personId: 'p', siteId: 'site', value: .4 }];
    expect(portraitState(w, person).wounds.map(e => e.id)).toEqual(['real']);
  });
  it('knowledge alone never supplies a carried tool', () => {
    expect(portraitState(world(), { ...person, known: { 'tool:1': { form: ['a'], receiptId: 'heard' } } }).tool).toBeUndefined();
  });
  it('requires a used, usable artifact actually held by the person', () => {
    const w = world(); const tool = { id: 't', siteId: 'site', maker: 'q', holder: 'p', tick: 10, need: 'hunt' as const, material: 'stone', traits: { hold: .1, edge: .8, reach: .7, bind: .1 }, uses: 9, worn: .2 };
    w.works = { artifacts: [{ ...tool, id: 'unheld', holder: 'q', uses: 100 }, { ...tool, id: 'untried', uses: 0 }, { ...tool, id: 'broken', worn: 1 }, tool], places: [], seq: 4, best: {} };
    expect(portraitState(w, person).tool?.id).toBe('t');
  });
  it('reads personal parent inheritance and ignores unrelated people', () => {
    const a = { ...person, id: 'mother' }, b = { ...person, id: 'father' }, c = { ...person, id: 'child', parentIds: ['mother', 'father'] };
    const w = world(c); w.people = [a, b, c];
    const climate = { w: 1, temp: [.5], sites: [{ id: 'site', tx: 0, ty: 0 }] };
    const first = looksOf(w, climate).get(c.id);
    w.people.push({ ...person, id: 'unrelated' });
    expect(looksOf(w, climate).get(c.id)).toEqual(first);
    expect(portraitState(w, c).parents.map(p => p.id)).toEqual(['mother', 'father']);
  });
  it('shows adopted clothing and paint only after adoption, not a generic costume', () => {
    const p = { ...person, groom: { wear: { what: 'woven mantle', at: 100 }, paint: { what: 'red clay', at: 200 } } };
    expect(lookAt(person, undefined, 300).wear).toBeUndefined();
    expect(lookAt(p, undefined, 99).wear).toBeUndefined();
    expect(lookAt(p, undefined, 150).wear).toBe('woven mantle');
    expect(lookAt(p, undefined, 150).paint).toBeUndefined();
    expect(lookAt(p, undefined, 200).paint).toBe('red clay');
  });
  it('shares body anatomy with a finite detailed face and changes with age without changing history', () => {
    const before = JSON.stringify(plan), app = lookAt(person, undefined, 2000);
    const young = portraitPairOf('p', plan, app, { display: 0, investment: 0, female: false, aged: 0 });
    const old = portraitPairOf('p', plan, app, { display: 0, investment: 0, female: false, aged: 1 });
    expect(young.face?.n).toBeGreaterThan(0);
    expect(young.body.n).toBeGreaterThan(young.face?.n ?? 0);
    expect(Array.from(old.face?.pos ?? []).every(Number.isFinite)).toBe(true);
    expect(old.face?.pos).not.toEqual(young.face?.pos);
    expect(JSON.stringify(plan)).toBe(before);
    expect(portraitPairOf('p', { ...plan, head: false }, app, { display: 0, investment: 0, female: false }).face).toBeNull();
  });
});