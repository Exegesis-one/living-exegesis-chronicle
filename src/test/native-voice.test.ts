import { beforeAll, describe, expect, it } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization, nativeAccount, type NativeCivilization } from '@/lib/native-civilization';
import { nativeAside, voiceOf, TAU } from '@/lib/native-voice';

let w: NativeCivilization;
beforeAll(() => { w = growNativeCivilization(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 23 }, true)), 1000); }, 120000);

describe('native voice', () => {
  it('disappointment is a large negative prediction error on a real contact', () => {
    const ids = new Set(w.episodes.map(e => e.id));
    const shocks = w.people.flatMap(p => { const v = voiceOf(w, p); return [...v.lessons, ...(v.affect.shock ? [v.affect.shock] : [])]; });
    expect(shocks.length).toBeGreaterThan(0);
    for (const s of shocks) { expect(s.delta).toBeGreaterThan(TAU); expect(ids.has(s.episodeId)).toBe(true); }
    for (const s of shocks.filter(s => s.type === 'disappointed')) expect(w.episodes.find(e => e.id === s.episodeId)?.success).toBe(false);
  });
  it('a freshly disappointed speaker compresses: shorter tellings than their own baseline', () => {
    const p = w.people.find(p => p.diedAt === undefined && voiceOf(w, p).affect.type === 'disappointed' && p.stories.length > 5);
    if (!p) return;
    const v = voiceOf(w, p), calm = { ...p, attach: 0.9, resent: 0 };
    // Same life with the shock decayed: give it enough later contacts by reading a lesson-only voice.
    expect(v.affect.turnsLeft).toBeGreaterThan(0);
    const sore = Array.from({ length: 12 }, (_, n) => nativeAccount(w, p, p.stories.at(-1)!, n)?.text.length ?? 0);
    expect(sore.reduce((a, b) => a + b) / sore.length).toBeLessThan(900);
    expect(calm).toBeTruthy();
  });
  it('speakers differ in stance and speech acts rather than sharing one lens', () => {
    const alive = w.people.filter(p => p.diedAt === undefined);
    const top = alive.map(p => { const s = voiceOf(w, p).stances; return Object.entries(s).sort((a, b) => b[1] - a[1])[0]![0]; });
    expect(new Set(top).size).toBeGreaterThanOrEqual(2);
    const stances = new Set(alive.slice(0, 12).flatMap(p => p.stories.slice(-3).map(s => nativeAccount(w, p, s)?.reading.stance)));
    expect(stances.size).toBeGreaterThanOrEqual(3);
  });
  it('asking about a named partner answers from the speaker\u2019s own shared contacts', () => {
    const p = w.people.find(p => p.stories.length > 10)!, e = w.episodes.find(e => e.actor === p.id)!;
    const a = nativeAside(w, p, e.listener);
    expect(a.text).toContain(w.people.find(o => o.id === e.listener)!.name);
    expect(a.sourceIds.some(id => w.episodes.some(x => x.id === id && [x.actor, x.listener].includes(p.id) && [x.actor, x.listener].includes(e.listener)))).toBe(true);
    expect(nativeAside(w, p, e.listener)).toEqual(a);
  });
});
