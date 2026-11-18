import { describe, expect, it } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { NATIVE_CONCEPT_FLOOR, canEnterNativeWorld, foundNativeCivilization, growUntilReady, nativeAccount, nativeConcepts, nativeReadiness, personConcepts } from '@/lib/native-civilization';
import { nativeGenesisHistory, nativeEncounterFrames } from '@/lib/native-genesis';
import { playbackDecision } from '@/lib/genesis-playback';
import { loadNativeWorld, saveNativeWorld } from '@/lib/native-storage';
import 'fake-indexeddb/auto';

function execute(seed: number) {
  return growUntilReady(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)), 24000);
}

describe('native civilization entry and historical webs', { timeout: 240000 }, () => {
  const w = execute(11), founders = w.people.filter(p => p.bornAt === undefined && p.diedAt === undefined); // children born during growth are still learning
  it('requires every NPC to have individual contacted stories and at least two practiced games', () => {
    console.log('EXECUTED NATIVE WORLD', JSON.stringify({ seed: w.descent.seed, people: w.people.map(p => ({ name: p.name, stories: p.stories.length, games: p.games.length })), episodes: w.episodes.length, readiness: nativeReadiness(w) }));
    expect(nativeReadiness(w).ready).toBe(true);
    expect(w.people.filter(p => p.bornAt === undefined)).toHaveLength(8);
    for (const p of founders) {
      expect(p.stories.length).toBeGreaterThanOrEqual(3);
      expect(p.games.filter(id => w.practices.some(g => g.id === id && g.successes >= 2)).length).toBeGreaterThanOrEqual(2);
    }
    const subject = founders[0]; expect(subject).toBeDefined();
    const impoverished = { ...w, people: w.people.map(p => p.id !== subject?.id ? p : { ...p, stories: [] }) };
    expect(nativeReadiness(impoverished).ready).toBe(false);
    expect(nativeReadiness(impoverished).unready).toContain(subject?.id);
  });
  it('never enters before full replay and never enters a stalled world', () => {
    expect(canEnterNativeWorld(w)).toBe(false);
    expect(canEnterNativeWorld({ ...w, replayComplete: true })).toBe(true);
    expect(canEnterNativeWorld({ ...execute(451383), replayComplete: true })).toBe(false);
    expect(playbackDecision(0, 3, false, true, false)).toBe('advance');
    expect(playbackDecision(2, 3, false, true, false)).toBe('enter');
    expect(playbackDecision(2, 3, false, true, true)).toBe('wait');
    expect(playbackDecision(2, 3, true, true, false)).toBe('wait');
    expect(playbackDecision(2, 3, false, true, false, new Set(['last']), ['first', 'middle', 'last'])).toBe('wait');
    expect(playbackDecision(2, 3, false, true, false, new Set(['first', 'middle', 'last']), ['first', 'middle', 'last'])).toBe('enter');
  });
  it('uses only seeded IAS addresses and identifies people through descended signal units', () => {
    expect(Object.values(w.descent.pav.citation).every(c => c.cite.startsWith('ias:11:'))).toBe(true);
    expect(new Set([...w.people.map(p => p.name), ...w.sites.map(s => s.name)]).size).toBe(w.people.length + w.sites.length);
    for (const p of founders) {
      expect(w.descent.episodes.some(e => e.id === p.originEpisodeId && (e.actor === p.id || e.listener === p.id))).toBe(true);
      expect(w.descent.lexicon.find(l => l.referent === `name:${p.id}`)?.form.units.join(' ')).toBe(p.name);
    }
  });
  it('keeps contacts local, preserves exact fallible receipts and retains independent personal webs', () => {
    // People can later move to live among one another (a bond), so homes are only checked for those who never moved.
    const movers = new Set([...(w.bonds ?? []).flatMap(b => b.moved ? [b.moved] : []), ...w.records.filter(r => r.process === 'daughter settlement founded').flatMap(r => r.parents)]); // and those who left to found a daughter settlement
    for (const e of w.episodes.filter(x => !movers.has(x.actor) && !movers.has(x.listener))) {
      // Co-present: at the actor's home, or at a site the actor explicitly walked to.
      const actor = w.people.find(p => p.id === e.actor);
      expect(e.visitSiteId ?? actor?.siteId).toBe(w.people.find(p => p.id === e.listener)?.siteId);
      if (e.visitSiteId) expect(e.visitSiteId).not.toBe(actor?.siteId);
      expect(e.actor).not.toBe(e.listener);
    }
    expect(w.episodes.some(e => e.form.join('|') !== e.received.join('|'))).toBe(true);
    expect(new Set(founders.map(p => p.stories.map(s => s.id).join('|'))).size).toBe(founders.length);
    for (const p of founders) for (const s of p.stories) {
      const e = w.episodes.find(e => e.id === s.episodeId);
      expect(e).toBeDefined();
      if (s.kind === 'witnessed') expect([e?.actor, e?.listener]).toContain(p.id);
      else expect(w.people.some(p => p.stories.some(parent => s.parentIds.includes(parent.id)))).toBe(true);
      expect(nativeAccount(w, p, s)?.episode.id).toBe(s.episodeId);
    }
  });
  it('retains every evolutionary record and every contact in visible replay', () => {
    const frames = nativeGenesisHistory(w).frames, ids = new Set(frames.flatMap(f => f.sourceIds));
    for (const r of w.descent.records) expect(ids.has(r.id), r.id).toBe(true);
    // Every contact stays saved; the camera visits a bounded selection of pivotal ones, in order.
    const shown = nativeEncounterFrames(w).map(f => f.id), order = w.episodes.map(e => e.id);
    expect(shown.length).toBeGreaterThan(20); expect(shown.length).toBeLessThanOrEqual(160);
    expect(shown).toEqual(order.filter(id => shown.includes(id)));
    const selfReport = w.people.flatMap(p => (p.posits ?? []).filter(x => x.aboutId === p.id).map(x => x.episodeId));
    expect(selfReport.some(id => shown.includes(id))).toBe(true);
    const generations = frames.filter(f => f.epoch === 'Ecological radiation').map(f => Number(f.id.split(':').at(-1)));
    expect(generations[0]).toBe(0);
    expect(generations).toEqual([...generations].sort((a, b) => a - b));
  });
  it('saves native testimony separately and restores the exact world', async () => {
    const saved = { ...w, replayComplete: true, notebook: [{ personId: w.people[0]?.id ?? '', storyId: w.people[0]?.stories[0]?.id ?? '' }] };
    await saveNativeWorld(saved);
    expect(await loadNativeWorld()).toEqual({ ...saved, format: 2 });
  });
  it('is deterministic and different physical histories produce different native communities', () => {
    expect(execute(11)).toEqual(w);
    const other = execute(23);
    expect(nativeReadiness(other).ready).toBe(true);
    expect(other.people.map(p => p.name)).not.toEqual(w.people.map(p => p.name));
  }, 300000);
  it('holds entry until every inhabitant has grounded beliefs about others, heard stories and invented explanations', () => {
    for (const p of founders) {
      expect((p.posits ?? []).filter(x => x.aboutId !== p.id).length).toBeGreaterThanOrEqual(2);
      expect(p.stories.some(s => s.kind === 'received')).toBe(true);
      expect((p.etiologies ?? []).length).toBeGreaterThanOrEqual(1);
      for (const x of p.posits ?? []) for (const g of x.grounds) expect(w.episodes.some(e => e.id === g) || w.descent.episodes.some(e => e.id === g) || w.practices.some(g2 => g2.id === g)).toBe(true);
    }
    expect(w.people.some(p => (p.posits ?? []).some(x => x.aboutId === p.id))).toBe(true);
    const causes = new Map<string, Set<string>>();
    for (const p of founders) for (const x of p.etiologies ?? []) causes.set(x.practiceId, (causes.get(x.practiceId) ?? new Set()).add(x.causeKind + x.causeId));
    expect([...causes.values()].some(c => c.size > 1)).toBe(true);
    const subject = founders[0]; expect(subject).toBeDefined();
    const mindless = { ...w, people: w.people.map(p => p.id !== subject?.id ? p : { ...p, posits: [] }) };
    expect(nativeReadiness(mindless).ready).toBe(false);
  });
  it('makes accounts clickable beyond names, linking beliefs and explanations to their grounds', () => {
    const linked = w.people.flatMap(p => p.stories.slice(0, 400).map(s => nativeAccount(w, p, s))).flatMap(a => a?.segments.filter(x => x.target) ?? []);
    expect(linked.some(x => x.target?.startsWith('posit:'))).toBe(true);
    expect(linked.some(x => x.target?.startsWith('etiology:'))).toBe(true);
  });
  it('holds entry until every inhabitant can tell of hundreds of things actually met or told of in this world', () => {
    const concepts = nativeConcepts(w), nodes = new Map(w.descent.radiation.nodes.map(n => [n.id, n]));
    expect(concepts.size).toBeGreaterThanOrEqual(NATIVE_CONCEPT_FLOOR);
    for (const c of concepts.values()) if (c.kind === 'remains') {
      const n = nodes.get(c.id);
      expect(n?.extinctAt).toBeDefined();
      expect(n?.parts.some(p => p === 'matrix' || p === 'axis')).toBe(true);
    }
    for (const p of founders) {
      const held = personConcepts(w, p);
      expect(held.length).toBeGreaterThanOrEqual(NATIVE_CONCEPT_FLOOR);
      for (const id of held) {
        expect(concepts.has(id) || w.descent.lexicon.some(l => l.referent === id), id).toBe(true);
        // Known by handling at a site where it is, or by a recorded telling from someone.
        const k = p.known[id]!, e = w.episodes.find(x => x.id === k.receiptId) ?? w.descent.episodes.find(x => x.id === k.receiptId);
        expect(e, id).toBeDefined();
        if (k.heard) expect(p.stories.some(s => s.kind === 'received' && s.referent === id)).toBe(true);
      }
    }
    const subject = founders[0]; expect(subject).toBeDefined();
    const shallow = { ...w, people: w.people.map(p => p.id !== subject?.id ? p : { ...p, known: Object.fromEntries(Object.entries(p.known).slice(0, 40)) }) };
    expect(nativeReadiness(shallow).ready).toBe(false);
    expect(nativeReadiness(shallow).unready).toContain(subject?.id);
  });
});

import { frameActivity, frameDuration, nextFrame } from '@/lib/genesis-playback';
import type { GenesisFrame } from '@/lib/genesis-history';
describe('adaptive pacing', () => {
  const fr = (id: string, epoch: string, label: string): GenesisFrame => ({ id, epoch, label, detail: '', sourceIds: [id], compositions: [], focus: 0 });
  const frames = [fr('a', 'E', 'new'), ...['b', 'c', 'd', 'e', 'f', 'g'].map(i => fr(i, 'E', 'same')), fr('h', 'F', 'other'), fr('i', 'F', 'last')];
  it('is slow for the new and quick for the repeated', () => {
    expect(frameActivity(frames, 1)).toBeGreaterThan(frameActivity(frames, 2));
    expect(frameActivity(frames, 7)).toBe(2);
    expect(frameDuration(frames[2]!, frames, 2)).toBeLessThan(frameDuration(frames[7]!, frames, 7));
  });
  it('skips repetition a few frames at a time and never the last frame', () => {
    const r = nextFrame(frames, 1); expect(r.skipped.length).toBeGreaterThan(0); expect(r.skipped.length).toBeLessThanOrEqual(4);
    expect(nextFrame(frames, frames.length - 2).next).toBe(frames.length - 1);
  });
});
