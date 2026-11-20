import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { migrateWorld } from '@/lib/world-migrate';
import type { NativeCivilization } from '@/lib/native-civilization';
import { livedOpening, livedInquiry, ownContacts, personalAccounts } from '@/lib/native-lived-speech';
import { nativeAside } from '@/lib/native-voice';
import { openingOf } from '@/lib/native-opening';
import { CONCEPTS, sensedAxes, symbolOf, AXES, conceptFeeling } from '@/lib/native-concepts';
import { eldestOf } from '@/lib/native-appearance';

const loaded = migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync('public/worlds/seed-15.world')).toString()));
if (!loaded) throw new Error('Seed 15 must load');
const w = loaded;
const elder = eldestOf(w);
if (!elder) throw new Error('Seed 15 must have a living elder');
const p = elder;

describe('lived speech evidence planning', () => {
  it('opening selects an actual personal stake before a contact and keeps inquiry links', () => {
    const accounts = personalAccounts(w, p), a = livedOpening(w, p);
    expect(accounts.length).toBeGreaterThan(0);
    expect(a?.sourceIds).toContain(accounts[0]?.id);
    expect(a?.segments.some(s => s.target)).toBe(true);
    expect(openingOf(w, p).topic).toBe('lived');
  });
  it('partner inquiry cites only their shared contact or a relevant personal stake', () => {
    const e = ownContacts(w, p).at(-1);
    if (!e) throw new Error('Elder must have a contact');
    const partner = e.actor === p.id ? e.listener : e.actor;
    const a = nativeAside(w, p, partner);
    expect(a.sourceIds.length).toBeGreaterThan(0);
    for (const id of a.sourceIds) {
      const contact = w.episodes.find(x => x.id === id);
      if (contact) {
        expect([contact.actor, contact.listener]).toContain(p.id);
        expect([contact.actor, contact.listener]).toContain(partner);
      } else expect(personalAccounts(w, p).some(x => x.id === id)).toBe(true);
    }
    expect(nativeAside(w, p, partner)).toEqual(a);
  });
  it('an unknown subject retrieves no unrelated stake or concept', () => {
    expect(livedInquiry(w, p, 'never-met:unknown')).toBeUndefined();
    expect(conceptFeeling(w, p, ['never-met:unknown'])).toBeUndefined();
  });
  it('unrevealed doer deeds cannot lead an opening', () => {
    const d = w.mores?.deeds[0];
    if (!d || !w.mores) throw new Error('Seed 15 must retain deeds');
    const { hidden: _hidden, ...publicDeed } = d;
    const hidden = { ...w, mores: { ...w.mores, deeds: [{ ...publicDeed, actor: p.id, found: false }] } };
    expect(personalAccounts(hidden, p).some(a => a.id === d.id)).toBe(false);
  });
  it('concepts are active and impossible light qualities are excluded', () => {
    expect(CONCEPTS.on).toBe(true);
    const { body: _body, ...descent } = w.descent;
    const dark = { ...w, descent: { ...descent, radiation: { ...descent.radiation, nodes: [...descent.radiation.nodes] }, pav: { ...w.descent.pav, energyFlux: 'low-geothermal' as const } } };
    expect(sensedAxes(dark, p)[AXES.indexOf('light')]).toBe(false);
    expect(symbolOf(dark, p, 'self').q[AXES.indexOf('light')]).toBe(0);
  });
  it('projecting multiple tellings never mutates saved history', () => {
    const before = JSON.stringify(w);
    for (let n = 0; n < 4; n++) livedOpening(w, p, n);
    expect(JSON.stringify(w)).toBe(before);
  });
});