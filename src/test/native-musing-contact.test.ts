import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { migrateWorld } from '@/lib/world-migrate';
import type { NativeCivilization } from '@/lib/native-civilization';
import { musing } from '@/lib/native-musing';
import { eldestOf } from '@/lib/native-appearance';

const loaded = migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync('public/worlds/seed-3.world')).toString()));
if (!loaded) throw new Error('Missing saved world');
const resident = eldestOf(loaded);
if (!resident) throw new Error('Missing living resident');
const living = new Set(loaded.descent.radiation.nodes.filter(n => n.extinctAt === undefined).map(n => n.id));
const contact = loaded.episodes.find(e => e.referent.startsWith('life:') && living.has(e.referent) && (e.actor === resident.id || e.listener === resident.id) && e.actor !== e.listener && (resident.ledger?.[e.referent]?.work ?? 0) + (resident.ledger?.[e.referent]?.fed ?? 0) >= 2);
if (!contact) throw new Error('Requires a real contact about a handled living thing');

describe('musing contact provenance', () => {
  it('does not substitute a nearby encounter about another referent', () => {
    const world = { ...loaded, episodes: [{ ...contact, referent: 'other:referent' }] };
    const before = JSON.stringify(resident);
    const reply = musing(world, resident, contact.referent);
    expect(reply).toBeDefined();
    expect(reply?.clauses).not.toContain('first');
    expect(reply?.clauses).not.toContain('contact');
    expect(reply?.links).not.toContain(contact.id);
    expect(JSON.stringify(resident)).toBe(before);
  });
  it('cites retained exact-referent work without promoting it to first learning', () => {
    const world = { ...loaded, episodes: [contact] };
    const reply = musing(world, resident, contact.referent);
    expect(reply?.clauses).toContain('contact');
    expect(reply?.clauses).not.toContain('first');
    expect(reply?.links).toContain(contact.id);
    expect(reply?.links).toContain(contact.actor === resident.id ? contact.listener : contact.actor);
  });
});