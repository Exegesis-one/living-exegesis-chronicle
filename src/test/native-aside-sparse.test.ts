import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { migrateWorld } from '@/lib/world-migrate';
import type { NativeCivilization } from '@/lib/native-civilization';
import { nativeAside } from '@/lib/native-voice';
import { nativeConcepts } from '@/lib/native-civilization';
import { eldestOf } from '@/lib/native-appearance';
import { knotSpeech } from '@/lib/native-knots';

const loaded = migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync('public/worlds/seed-3.world')).toString()));
if (!loaded) throw new Error('Missing saved world');
const resident = eldestOf(loaded);
if (!resident) throw new Error('Missing living resident');
const target = 'known:without-contact';

describe('sparse native inquiry', () => {
  it('retains received provenance when the teller and episode cannot be resolved', () => {
    const concept = [...nativeConcepts(loaded).values()].find(c => c.kind === 'organism' && c.siteIds.includes(resident.siteId));
    const source = resident.stories[0];
    if (!concept || !source) throw new Error('Requires a local organism and held story');
    const story = { ...source, kind: 'received' as const, referent: concept.id, fromId: 'missing-teller', episodeId: 'missing-episode' };
    const person = { ...resident, known: {}, stories: [story] };
    const before = JSON.stringify(person);
    expect(knotSpeech(loaded, person, concept.id)?.sourceIds).toEqual([concept.id, 'missing-episode']);
    expect(JSON.stringify(person)).toBe(before);
  });
  it('answers a real held concept without direct contacts in the populated saved world', () => {
    const direct = new Set(loaded.episodes.filter(e => e.actor === resident.id || e.listener === resident.id).map(e => e.referent));
    const concepts = nativeConcepts(loaded);
    const id = Object.keys(resident.known).find(id => concepts.has(id) && !direct.has(id) && !resident.known[id]?.heard);
    if (!id) throw new Error('Saved elder must retain a concept without direct contact');
    const reply = nativeAside(loaded, resident, id);
    expect(reply.text.length).toBeGreaterThan(0);
    expect(id).toBe('life:32701');
    expect(reply.sourceIds).toEqual([id]);
  });
  for (const heard of [false, true]) it(`keeps known form without inventing a first contact (heard=${heard})`, () => {
    const person = { ...resident, known: { ...resident.known, [target]: { form: ['kept-form'], receiptId: 'missing-receipt', heard } } };
    const world = { ...loaded, people: loaded.people.map(p => p.id === person.id ? person : p) };
    const before = JSON.stringify(world);
    const reply = nativeAside(world, person, target);
    expect(reply.text.length).toBeGreaterThan(0);
    expect(reply.sourceIds).toEqual([target]);
    expect(reply.segments.filter(s => s.target).every(s => s.target === target)).toBe(true);
    expect(JSON.stringify(world)).toBe(before);
    expect(nativeAside(world, person, target)).toEqual(reply);
  });
  it('unknown subjects do not acquire contact or knowledge records', () => {
    const reply = nativeAside(loaded, resident, 'unknown:without-contact');
    expect(reply.sourceIds).toEqual(['unknown:without-contact']);
    expect(resident.known['unknown:without-contact']).toBeUndefined();
    expect(loaded.episodes.some(e => e.referent === 'unknown:without-contact')).toBe(false);
  });
});