// Property checks for three proved invariants, run against the real functions (never a restatement
// of the formulas). Every random vector comes from the seeded `rng`, so a failure reports its seed
// and case index and reruns exactly.
import { describe, expect, it } from 'vitest';
import { beginAmnesiac, growLivingAtlas, type AmnesiacState, type CharacterCard, type Community } from '@/lib/amnesiac';
import { rng } from '@/lib/library';
import { kinAge, kinOf } from '@/lib/kinship';
import { ELDER_AGE, namingWitnesses, vernacularDrift, livingVernacular } from '@/lib/vernacular';
import { reasonKeepers } from '@/lib/counterform';

const SEED = 0x5eed;
const int = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

/** A random resident: born (bornYear) or arrived (arrivalTick, or a `resident-T` id, or neither). */
function randomPerson(r: () => number, i: number, ticks: number): CharacterCard {
  const generation = int(r, 0, 6), mode = int(r, 0, 3), dead = r() < 0.15;
  const kin = { lineage: 'L', generation, sex: (r() < 0.5 ? 'f' : 'm') as 'f' | 'm', ...(mode === 0 ? { bornYear: int(r, -40, Math.floor(ticks / 12) + 1) } : {}) };
  const id = mode === 2 ? `resident-${int(r, 0, ticks)}` : `p${i}`;
  return { id: `${id}${mode === 2 ? '' : ''}`, entries: [], kin, ...(mode === 1 ? { arrivalTick: int(r, 0, ticks) } : {}), ...(dead ? { diedAt: int(r, 0, ticks) } : {}) } as unknown as CharacterCard;
}
function randomWorld(r: () => number) {
  const ticks = int(r, 0, 2400), n = int(r, 0, 12);
  const seen = new Set<string>();
  const chars = Array.from({ length: n }, (_, i) => randomPerson(r, i, ticks)).filter(c => !seen.has(c.id) && seen.add(c.id));
  const namedTick = int(r, 0, ticks);
  const g = { id: 'community-0', name: 'Strath-Meadow', residents: chars.map(c => c.id), customs: [], naming: { dialectIndex: 0, layers: [{ name: 'Strath-Meadow', tick: namedTick, reason: '', evidence: [] }] } } as unknown as Community;
  const s = { version: 1, chapter: 1, phase: 'development', rolls: 0, characters: chars, places: [], cards: [], journal: [], current: null, world: { ticks, infill: [], communities: [g], events: [], knowledge: { nodes: [], edges: [] } } } as unknown as AmnesiacState;
  return { s, g };
}
const at = (s: AmnesiacState, ticks: number) => ({ ...s, world: { ...s.world!, ticks } });

describe('invariant: drift is bounded in [0, 1)', () => {
  it('holds for 10,000 seeded random populations', () => {
    const r = rng(SEED);
    for (let i = 0; i < 10_000; i++) {
      const { s, g } = randomWorld(r);
      const d = vernacularDrift(s, g), v = livingVernacular(s, g)!;
      const ctx = `seed ${SEED} case ${i}`;
      expect(d.drift, ctx).toBeGreaterThanOrEqual(0);
      expect(d.drift, ctx).toBeLessThan(1);
      expect(d.witnessShare, ctx).toBeGreaterThanOrEqual(0);
      expect(d.witnessShare, ctx).toBeLessThanOrEqual(1);
      expect(Math.floor(d.drift * 6), ctx).toBeLessThanOrEqual(5);
      expect(v.applied.length, ctx).toBeLessThanOrEqual(5);
      // Full witness share means no drift, whatever the lineage depth.
      if (d.witnessShare === 1) expect(d.drift, ctx).toBe(0);
    }
  });
});

describe('invariant: age is monotone and elder detachment is one-way', () => {
  it('holds for 2,000 seeded residents stepped across 1,000 ticks', () => {
    const r = rng(SEED + 1);
    for (let i = 0; i < 2_000; i++) {
      const { s, g } = randomWorld(r);
      const start = s.world!.ticks;
      let prevAge = new Map<string, number>(), wasElder = new Set<string>(), wasWitnessGone = new Set<string>();
      for (let t = start; t <= start + 1000; t += 50) {
        const st = at(s, t), ctx = `seed ${SEED + 1} case ${i} tick ${t}`;
        const witnesses = new Set(namingWitnesses(st, g).map(c => c.id));
        for (const c of st.characters) {
          const a = kinAge(c, st);
          if (prevAge.has(c.id)) expect(a, `${ctx} ${c.id}`).toBeGreaterThanOrEqual(prevAge.get(c.id)!);
          prevAge.set(c.id, a);
          if (wasElder.has(c.id)) expect(a, `${ctx} ${c.id}`).toBeGreaterThanOrEqual(ELDER_AGE);
          if (a >= ELDER_AGE) wasElder.add(c.id);
          if (wasWitnessGone.has(c.id)) expect(witnesses.has(c.id), `${ctx} ${c.id} re-entered witnesses`).toBe(false);
          if (!witnesses.has(c.id) && t > start) wasWitnessGone.add(c.id);
        }
        prevAge = new Map(prevAge); wasElder = new Set(wasElder);
      }
    }
  });
  it('reason keepers never regain a member as time passes', () => {
    const r = rng(SEED + 2);
    for (let i = 0; i < 1_000; i++) {
      const { s } = randomWorld(r);
      const ids = s.characters.map(c => c.id);
      const node = { id: 'cf', domain: 'counterform', tick: 0, contributorId: ids[0] ?? 'none', payload: { incidentEventId: 'e' } } as never;
      const withEvent = { ...s, world: { ...s.world!, events: [{ id: 'e', witnesses: ids.slice(1) }] } } as unknown as AmnesiacState;
      let prev: Set<string> | undefined;
      for (let t = s.world!.ticks; t <= s.world!.ticks + 1000; t += 50) {
        const now = new Set(reasonKeepers(at(withEvent, t), node).map(c => c.id));
        if (prev) for (const id of now) expect(prev.has(id), `seed ${SEED + 2} case ${i} tick ${t} ${id}`).toBe(true);
        prev = now;
      }
    }
  });
});

describe('invariant: generation is well-founded over real births', () => {
  it('every recorded child is deeper than each recorded parent, with no cycles', () => {
    let s = beginAmnesiac(rng(SEED + 3), 0);
    for (let i = 0; i < 240; i++) s = growLivingAtlas(s);
    const byId = new Map(s.characters.map(c => [c.id, c]));
    let checked = 0;
    for (const c of s.characters) {
      const k = kinOf(c);
      expect(Number.isInteger(k.generation) && k.generation >= 0, c.id).toBe(true);
      for (const pid of k.parents ?? []) {
        const p = byId.get(pid);
        if (!p) continue;
        expect(k.generation, `${c.id} vs parent ${pid}`).toBeGreaterThan(kinOf(p).generation);
        checked++;
      }
      // Walking parent edges must terminate (acyclic).
      const seen = new Set<string>(); const stack = [c.id];
      while (stack.length) {
        const id = stack.pop()!;
        expect(seen.has(id) && id === c.id && seen.size > 0, `cycle through ${c.id}`).toBe(false);
        if (seen.has(id)) continue;
        seen.add(id);
        for (const pid of kinOf(byId.get(id) ?? c).parents ?? []) if (byId.has(pid)) stack.push(pid);
      }
    }
    expect(checked).toBeGreaterThan(0);
  }, 60_000);
});
