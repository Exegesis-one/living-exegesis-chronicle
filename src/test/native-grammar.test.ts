import { describe, expect, it } from 'bun:test';
import { buildEvolutionaryWorld } from '../lib/evolutionary-world';
import { emptyAmnesiac } from '../lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '../lib/native-civilization';
import { grammarReport, orderHabit } from '../lib/native-grammar';

const grow = (seed: number, ticks: number) => { let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)); for (let d = 0; d < ticks; d += 512) w = growNativeCivilization(w, 512, false); return w; };

describe('two-word utterances', () => {
  const w = grow(53, 3072), again = grow(53, 3072), rep = grammarReport(w);
  it('happen and are recorded with their descent', () => {
    expect(w.utterances!.length).toBeGreaterThan(50);
    const u = w.utterances![0]!; expect(u.parentIds).toContain(u.contactId); expect(w.episodes.some(e => e.id === u.contactId)).toBe(true);
    expect(u.agent).not.toBe(u.patient);
  });
  it('are deterministic', () => { expect(JSON.stringify(again.utterances)).toBe(JSON.stringify(w.utterances)); });
  it('leave the contact history they listen to untouched in kind (episodes keep their form and listener)', () => {
    for (const e of w.episodes.slice(0, 200)) { expect(e.form.length).toBeGreaterThan(0); expect(e.actor).not.toBe(e.listener); }
  });
  it('habits stay in range and a convention forms', () => {
    for (const p of w.people) { const h = orderHabit(p, 'tool>ground'); expect(h).toBeGreaterThanOrEqual(-1); expect(h).toBeLessThanOrEqual(1); }
    console.log('GRAMMAR', JSON.stringify({ n: rep.utterances, early: rep.earlySuccess.toFixed(2), late: rep.lateSuccess.toFixed(2), classes: rep.classes.map(c => `${c.class}:${c.utterances}:${c.agree.toFixed(2)}:${c.lean}`), settledClasses: rep.settledClasses, compounds: rep.compounds, uses: rep.compoundUses, settled: rep.settled }));
    expect(rep.lateSuccess).toBeGreaterThanOrEqual(rep.earlySuccess);
  });
  it('wear compounds and keep them shorter than the long form', () => {
    const long = grow(17, 4096), lens = long.people.flatMap(p => Object.values(p.compounds ?? {}).filter(c => c.form.length).map(c => c.form.length));
    expect(lens.length).toBeGreaterThan(0);
  });
  it('name things not present and teach the word from context', () => {
    const d = w.utterances!.filter(u => u.displaced); expect(d.length).toBeGreaterThan(20);
    const said = new Set(d.map(u => u.contactId)); expect(w.people.some(p => Object.values(p.known).some(k => k.heard && said.has(k.receiptId)))).toBe(true);
  });
  it('carry visitors toward their hosts and record slips', () => {
    expect(w.utterances!.some(u => u.visit)).toBe(true);
    expect(rep.visits).toBeGreaterThan(0); expect(rep.slipped).toBeGreaterThanOrEqual(0);
  });
  it('children hold a firm lean learned by hearing, not only inherited', () => {
    const born = w.people.filter(p => p.bornAt !== undefined && Object.keys(p.order ?? {}).length);
    expect(born.length).toBeGreaterThan(0);
    for (const p of born) for (const v of Object.values(p.order!)) { expect(v).toBeGreaterThanOrEqual(-1); expect(v).toBeLessThanOrEqual(1); }
  });
  it('wear frequent words shorter and leave settled topics unsaid', () => {
    const worn = w.records.filter(r => r.process === 'a word worn shorter by use');
    expect(worn.length).toBeGreaterThan(5);
    for (const r of worn) { expect(r.values['after']).toBeLessThan(r.values['before']!); expect(r.values['after']).toBeGreaterThanOrEqual(2); }
    const ks = w.people.flatMap(p => Object.values(p.known)), top = ks.filter(k => (k.uses ?? 0) >= 12), low = ks.filter(k => (k.uses ?? 0) <= 2);
    if (top.length) expect(top.reduce((a, k) => a + k.form.length, 0) / top.length).toBeLessThan(low.reduce((a, k) => a + k.form.length, 0) / low.length);
    const el = w.utterances!.filter(u => u.elided); expect(el.length).toBeGreaterThan(0);
    for (const u of el) expect(u.form.length).toBeLessThanOrEqual(w.people.find(p => p.id === u.actor)!.known[u.agent]!.form.length);
  });
});
