import { describe, expect, it } from 'vitest';
import { addCharacter, applyRoll, emptyAmnesiac, rollDice, type AmnesiacState } from '@/lib/amnesiac';
import { combatVitals, damageRoll, inscribeConflict, resolveConflict } from '@/lib/conflict';
const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length] ?? 0; };
function setup(text = 'A traveller waits.') {
  const s = addCharacter(addCharacter(applyRoll(emptyAmnesiac(), rollDice(() => 0.1))));
  if (!s.current) throw new Error('Missing passage');
  return { ...s, current: { ...s.current, text } };
}
const input = { actorId: 'c1', targetId: 'c2', action: 'attack' as const };
describe('Conflict rules', () => {
  it('deducts rolled 1d4 damage from 10 HP and preserves max HP', () => {
    const n = resolveConflict(setup(), input, seq(0.7, 0.5));
    const target = n.characters[1]; if (!target) throw new Error('Missing target');
    expect(combatVitals(target)).toMatchObject({ hp: 7, max: 10 });
  });
  it('adds +2 momentum for favourable omens', () => {
    const s = resolveConflict(setup('Hope and peace.'), input, seq(0.4, 0));
    expect(s.characters[1]?.wounds).toBe(1);
    expect(resolveConflict(setup(), input, seq(0.4, 0)).characters[1]?.wounds).toBeUndefined();
  });
  it('uses Heads to win an attack tie and Tails to lose it', () => {
    expect(resolveConflict(setup(), input, seq(0.45, 0.1, 0)).characters[1]?.wounds).toBe(1);
    expect(resolveConflict(setup(), input, seq(0.45, 0.9)).characters[1]?.wounds).toBeUndefined();
  });
  it('guards for +2 AC until the guarded character acts again', () => {
    let s = resolveConflict(setup(), { ...input, action: 'guard' });
    expect(s.characters[0] && combatVitals(s.characters[0]).ac).toBe(12);
    s = inscribeConflict(s, 'Holding the line.');
    s = resolveConflict(s, { ...input, action: 'flee' }, seq(0.9, 0));
    expect(s.characters[0]?.guarding).toBe(false);
  });
  it('critical hits localize a cited injury and optionally a severe ill-omen condition', () => {
    const s = setup('Death and fear.');
    const n = resolveConflict(s, { ...input, trauma: true }, seq(0.99, 0, 0, 0));
    expect(n.characters[1]?.entries[0]).toMatchObject({ section: 'Injuries', field: 'Head', chapter: 1, citation: { cite: s.current?.cite } });
    expect(n.characters[1]?.entries[1]?.field).toBe('Derealization');
    expect(resolveConflict(s, input, seq(0.99, 0, 0)).characters[1]?.entries).toHaveLength(1);
  });
  it('zero HP triggers an injury even without a critical hit and cannot go negative', () => {
    const s = setup(); s.characters[1] = { id: 'c2', entries: [], wounds: 9 };
    const n = resolveConflict(s, input, seq(0.7, 0.99, 0.6));
    expect(n.characters[1] && combatVitals(n.characters[1]).hp).toBe(0);
    expect(n.characters[1]?.entries[0]?.section).toBe('Injuries');
  });
  it('contests feats and escape through skills without doing attack damage', () => {
    for (const action of ['feat', 'flee'] as const) {
      const n = resolveConflict(setup(), { ...input, action, skill: 'Strength' }, seq(0.9, 0));
      expect(n.conflict?.details[1]).toContain('19 vs opposed roll 1');
      expect(n.characters[1]?.wounds).toBeUndefined();
    }
  });
  it('preserves cited editable outcomes and wounds across saves without applying twice', () => {
    const s = setup(); const n = resolveConflict(s, input, seq(0.7, 0.5));
    expect(resolveConflict(n, input)).toBe(n);
    const restored: AmnesiacState = JSON.parse(JSON.stringify(n));
    const saved = inscribeConflict({ ...restored, current: null }, 'An edited encounter.');
    expect(saved.journal[0]?.text).toContain('An edited encounter.');
    expect(saved.journal[0]?.citation?.cite).toBe(s.current?.cite);
    expect(saved.characters[1]?.wounds).toBe(3);
    expect(inscribeConflict(saved, 'Duplicate')).toBe(saved);
  });
  it('rejects absent passages, self attacks and incapacitated actors', () => {
    expect(resolveConflict(emptyAmnesiac(), input).conflict).toBeUndefined();
    const s = setup(); expect(resolveConflict(s, { ...input, targetId: 'c1' })).toBe(s);
    s.characters[0] = { id: 'c1', entries: [], wounds: 10 };
    expect(resolveConflict(s, input)).toBe(s);
  });
  it('rolls damage notation and modifiers safely', () => {
    expect(damageRoll('1d6+2', () => 0.5).value).toBe(6);
    expect(damageRoll('invalid', () => 0).value).toBe(1);
  });
});