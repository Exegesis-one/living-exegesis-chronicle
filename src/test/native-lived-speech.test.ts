import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { migrateWorld } from '@/lib/world-migrate';
import type { NativeCivilization } from '@/lib/native-civilization';
import { livedOpening, livedInquiry, ownContacts, personalAccounts } from '@/lib/native-lived-speech';
import { becauseOf } from '@/lib/native-because';
import { disclosureOf, nativeAside } from '@/lib/native-voice';
import { attentionHorizon, openingOf } from '@/lib/native-opening';
import { CONCEPTS, sensedAxes, symbolOf, AXES, conceptFeeling } from '@/lib/native-concepts';
import { eldestOf } from '@/lib/native-appearance';
import { desireAccount } from '@/lib/native-deed-testimony';
import { receiptOf } from '@/lib/native-account';

const loaded = migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync('public/worlds/seed-15.world')).toString()));
if (!loaded) throw new Error('Seed 15 must load');
const w = loaded;
const elder = eldestOf(w);
if (!elder) throw new Error('Seed 15 must have a living elder');
const p = elder;

describe('lived speech evidence planning', () => {
  it('starts from a bounded, source-backed attention horizon', () => {
    const horizon = attentionHorizon(w, p), opening = openingOf(w, p);
    expect(horizon.length).toBeLessThanOrEqual(5);
    if (horizon.length) {
      expect(opening.sourceIds).toEqual(horizon[0]?.sourceIds);
      expect(opening.segments.some(segment => segment.target)).toBe(true);
    } else expect(opening.skipped).toBe(true);
  });
  it('opening selects an actual personal stake before a contact and keeps inquiry links', () => {
    const accounts = personalAccounts(w, p), a = livedOpening(w, p);
    expect(accounts.length).toBeGreaterThan(0);
    expect(a?.sourceIds).toEqual(expect.arrayContaining(accounts[0]?.sourceIds ?? [accounts[0]?.id]));
    expect(a?.segments.some(s => s.target)).toBe(true);
    expect(openingOf(w, p).topic).toBe('lived');
  });
  it('projects every desire through a bounded, cited personal thread', () => {
    const contact = ownContacts(w, p).at(-1);
    if (!contact) throw new Error('Elder must have a contact');
    const other = contact.actor === p.id ? contact.listener : contact.actor;
    const speaker = { ...p, grudge: { ...p.grudge, [other]: 0.4 } };
    const grievance = {
      id: 'life:desire-grievance-test', tick: w.ticks, kind: 'grievance' as const, personId: p.id,
      siteId: p.siteId, other, ref: contact.id, value: 0.2,
    };
    const world = { ...w, people: w.people.map(q => q.id === p.id ? speaker : q), lifeEvents: [...(w.lifeEvents ?? []), grievance] };
    for (const desire of ['mate', 'goods', 'revenge', 'standing', 'belong'] as const) {
      const account = desireAccount(world, speaker, desire);
      if (!account) throw new Error(`Seed 15 must support a ${desire} testimony`);
      expect(account.desire).toBe(desire);
      expect(account.text).not.toContain('that is what I would have');
      expect(account.text).not.toContain('to be among them and not put out');
      expect(account.sourceIds?.length).toBeGreaterThan(0);
      expect(account.sourceIds?.length).toBeLessThanOrEqual(3);
      for (const id of account.sourceIds ?? []) {
        const receipt = world.episodes.find(e => e.id === id);
        const event = world.lifeEvents?.find(e => e.id === id);
        const deed = world.mores?.deeds.some(d => d.id === id);
        expect(receipt ? [receipt.actor, receipt.listener].includes(p.id) : event?.personId === p.id || deed).toBe(true);
      }
    }
  });
  it('compresses repeated contacts into a changing thread shaped by the lens', () => {
    const account = personalAccounts(w, p).find(a => a.desire);
    const sourceId = account?.sourceIds?.find(id => w.episodes.some(e => e.id === id));
    const source = sourceId ? w.episodes.find(e => e.id === sourceId) : undefined;
    const story = source ? p.stories.find(s => s.episodeId === source.id) : undefined;
    if (!account?.desire || !source || !story) throw new Error('Seed 15 must retain a sourced desire thread');
    const added = {
      ...source, id: 'desire-thread-added', tick: w.ticks, actor: p.id,
      listener: source.actor === p.id ? source.listener : source.actor,
      success: !source.success, outcome: source.outcome > 0 ? -1 : 1,
    };
    const speaker = {
      ...p, film: { ...p.film, retention: 1, skepticism: 1, reflexivity: 1 },
      stories: [...p.stories, { ...story, id: 'desire-thread-memory', episodeId: added.id }],
    };
    const extended = { ...w, people: w.people.map(q => q.id === p.id ? speaker : q), episodes: [...w.episodes, added] };
    const changed = desireAccount(extended, speaker, account.desire);
    expect(changed?.sourceIds).toContain(added.id);
    expect(changed?.text).toContain('first,');
    expect(changed?.text).toContain('later,');
    expect(changed?.text).toContain('I cannot say what');
    expect(changed?.text).not.toBe(account.text);
  });
  it('updates the shared receipt index when the history ledger grows', () => {
    const episodes = [...w.episodes], world = { ...w, episodes }, newReceipt = { ...episodes[0]!, id: 'later-receipt-index-test' };
    expect(receiptOf(world, newReceipt.id)).toBeUndefined();
    episodes.push(newReceipt);
    expect(receiptOf(world, newReceipt.id)).toBe(newReceipt);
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
  it('rapport can improve disclosure while a guarded answer withholds the account', () => {
    const order = { guarded: 0, measured: 1, open: 2 } as const;
    const neutral = disclosureOf(w, p, p.siteId);
    const warmed = disclosureOf(w, p, p.siteId, { openness: 1, topics: { [p.siteId]: 1 } });
    expect(order[warmed]).toBeGreaterThanOrEqual(order[neutral]);

    const event = ownContacts(w, p).at(-1);
    if (!event) throw new Error('Elder must have a contact');
    const full = nativeAside(w, p, event.id);
    const measured = nativeAside(w, p, event.id, 0, undefined, 'measured');
    expect(measured.text.length).toBeLessThanOrEqual(full.text.length);
    expect(measured.sourceIds).toEqual(full.sourceIds);
    expect(measured.segments.map(segment => segment.text).join('')).toBe(measured.text);
    const guarded = nativeAside(w, p, event.id, 0, undefined, 'guarded');
    expect(guarded.text).toBe('I remember the work you ask about, but I will not go further into it just now.');
    expect(guarded.sourceIds).toContain(event.id);
  });
  it("grounds a food plea in the speaker's remembered relationship and contested inheritance", () => {
    const contact = ownContacts(w, p)[0];
    const deceased = w.people.find(q => q.id !== p.id);
    const heir = w.people.find(q => q.id !== p.id && q.id !== deceased?.id);
    if (!contact || !deceased || !heir) throw new Error('Fixture must include contacts and three people');
    const deathTick = Math.max(w.ticks - 1, (p.bornAt ?? 0) + 3);
    const speaker = { ...p, bornAt: 0, parentIds: [deceased.id], stories: [], grudge: { ...p.grudge, [heir.id]: 0.2 } };
    const mother = { ...deceased, sex: 'female' as const, diedAt: deathTick, siteId: p.siteId };
    const sibling = { ...heir, parentIds: [deceased.id], siteId: p.siteId };
    const history = [true, false].map((success, i) => ({
      ...contact, id: `inheritance-contact:${i}`, tick: deathTick - 2 + i, actor: speaker.id, listener: mother.id,
      success, outcome: success ? 1 : -1,
    }));
    const memories = history.map((event, i) => ({
      id: `inheritance-memory:${i}`, episodeId: event.id, fromId: mother.id, parentIds: [],
      kind: 'witnessed' as const, retainedForm: event.form, explanationHeld: true, referent: event.referent,
    }));
    const estate = {
      id: 'estate:inheritance-test', tick: deathTick, from: mother.id, siteId: p.siteId, store: 1.5, goods: 0,
      heirs: [{ id: sibling.id, share: 1 }], ground: 'carer' as const, contested: [speaker.id],
    };
    const grievance = {
      id: 'life:inheritance-grievance', tick: deathTick, kind: 'grievance' as const, personId: speaker.id,
      siteId: p.siteId, other: sibling.id, ref: estate.id, value: 0.2,
    };
    const world = {
      ...w,
      people: w.people.map(q => q.id === speaker.id ? { ...speaker, stories: memories }
        : q.id === mother.id ? mother : q.id === sibling.id ? sibling : q),
      episodes: [...w.episodes, ...history],
      ticks: Math.max(w.ticks, deathTick),
      property: {
        custom: w.property?.custom ?? {},
        estates: [...(w.property?.estates ?? []).filter(e => e.from !== mother.id), estate],
      },
      lifeEvents: [...(w.lifeEvents ?? []), grievance],
    };

    const recordedSpeaker = world.people.find(q => q.id === speaker.id)!;
    const account = becauseOf(world, recordedSpeaker, 'food');

    expect(account?.text).toContain(`When my mother ${mother.name} died`);
    expect(account?.text).toContain(`went to my sibling ${sibling.name}, not to me`);
    expect(account?.text).toContain('worked together 2 times: our first effort held, and the last went wrong');
    expect(account?.text).toContain('The custom here favored the one who cared for her.');
    expect(account?.text).toContain(`I still hold ${sibling.name} to that choice.`);
    expect(account?.ids).toEqual(expect.arrayContaining([estate.id, history[0]!.id, history[1]!.id, grievance.id]));
    expect(account?.who).toEqual(sibling);

    const withoutRememberedWork = becauseOf(world, { ...recordedSpeaker, stories: [] }, 'food');
    expect(withoutRememberedWork?.text).not.toContain('worked together');
    expect(withoutRememberedWork?.ids).not.toEqual(expect.arrayContaining(history.map(e => e.id)));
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