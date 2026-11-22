import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { migrateWorld } from '@/lib/world-migrate';
import type { NativeCivilization } from '@/lib/native-civilization';
import { wordAccount } from '@/lib/native-account';
import { eldestOf } from '@/lib/native-appearance';

const loaded = migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync('public/worlds/seed-3.world')).toString()));
if (!loaded) throw new Error('Missing saved world');
const resident = eldestOf(loaded);
if (!resident) throw new Error('Missing living resident');
const target = 'known:without-contact';

describe('word account provenance without receipts', () => {
  for (const heard of [false, true]) it(`preserves missing encounter details (heard=${heard})`, () => {
    const person = { ...resident, known: { ...resident.known, [target]: { form: ['kept-form'], receiptId: 'missing-receipt', heard } } };
    const before = JSON.stringify(person);
    const episodes = loaded.episodes;
    const account = wordAccount(loaded, person, target);
    expect(account?.first).toEqual({ how: heard ? 'told' : 'unrecorded' });
    expect(JSON.stringify(person)).toBe(before);
    expect(loaded.episodes).toBe(episodes);
  });

  it('retains a recorded direct contact and its actual partner, date and site', () => {
    const contact = loaded.episodes.find(e => e.actor === resident.id || e.listener === resident.id);
    if (!contact) throw new Error('Saved elder requires a real contact');
    const person = { ...resident, known: { ...resident.known, [contact.referent]: { form: [...contact.form], receiptId: contact.id } } };
    const account = wordAccount(loaded, person, contact.referent);
    const site = contact.siteId ?? contact.visitSiteId;
    expect(account?.first).toEqual({ how: 'met', by: contact.actor === person.id ? contact.listener : contact.actor, tick: contact.tick, ...(site ? { site } : {}) });
  });

  it('does not create an account for unknown knowledge', () => {
    expect(wordAccount(loaded, resident, target)).toBeUndefined();
    expect(resident.known[target]).toBeUndefined();
  });
});