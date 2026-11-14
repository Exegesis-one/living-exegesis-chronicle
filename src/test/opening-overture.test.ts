import { describe, expect, it } from 'vitest';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '@/lib/native-civilization';
import { evolutionaryOverture, historicalOverture } from '@/lib/opening-overture';
import { nativeGenesisHistory } from '@/lib/native-genesis';
import { frameDuration, playbackDecision } from '@/lib/genesis-playback';

describe('source-preserving opening overture', { timeout: 120000 }, () => {
  const initial = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 23 }, true));
  it('retains all evolutionary addresses and the first and final biological generations', () => {
    const original = nativeGenesisHistory(initial).frames;
    const selected = evolutionaryOverture(initial).frames;
    const ids = new Set(selected.flatMap(f => f.sourceIds));
    for (const f of original) for (const id of f.sourceIds) expect(ids.has(id)).toBe(true);
    const ecology = original.filter(f => f.epoch === 'Ecological radiation');
    expect(selected.map(f => f.id)).toContain(ecology[0]?.id);
    expect(selected.map(f => f.id)).toContain(ecology.at(-1)?.id);
    expect(selected.filter(f => f.epoch === 'Ecological radiation').length).toBeLessThanOrEqual(14);
    expect(selected.length).toBeLessThan(original.length / 2);
  });
  it('batching preserves exact seeded receipts, lives and explanations without mutating input', () => {
    const before = JSON.stringify(initial);
    let small = initial;
    for (let i = 0; i < 64; i++) small = growNativeCivilization(small, 8);
    const batch = growNativeCivilization(initial, 512);
    expect(batch.episodes).toEqual(small.episodes);
    const normalized = (people: typeof batch.people) => people.map(p => ({ ...p, posits: p.posits ?? [], etiologies: p.etiologies ?? [] }));
    expect(normalized(batch.people)).toEqual(normalized(small.people));
    expect(batch.records).toEqual(small.records);
    expect(JSON.stringify(initial)).toBe(before);
  });
  it('historical beats cite only existing records and remain chronological', () => {
    const world = growNativeCivilization(initial, 12000, false), frames = historicalOverture(world);
    const ids = new Set([...world.episodes.map(e => e.id), ...world.people.map(p => p.id), ...world.people.flatMap(p => (p.etiologies ?? []).map(e => e.id))]);
    expect(frames.length).toBeGreaterThanOrEqual(4);
    for (const f of frames) for (const id of f.sourceIds) expect(ids.has(id), id).toBe(true);
    const ticks = frames.map(f => Number(f.detail.match(/^Tick (\d+)/)?.[1]));
    expect(ticks).toEqual([...ticks].sort((a, b) => a - b));
    expect(frames.some(f => f.id.includes('formation:'))).toBe(true);
    expect(frames.some(f => f.id.includes('contradiction:'))).toBe(true);
    expect(frameDuration(frames[0] as NonNullable<typeof frames[0]>) / 4).toBe(800);
    expect(playbackDecision(0, 1, false, true, false, new Set(), ['unfinished'])).toBe('wait');
  });
});