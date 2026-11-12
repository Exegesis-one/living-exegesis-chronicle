import { describe, expect, it } from 'vitest';
import { planetaryAffordanceOf } from '../lib/planetary-affordance';
import { readWorld } from '../lib/caf/world-reading';
import { positSapientBody } from '../lib/sapient-body';
import { formDist, phonemeLineage } from '../lib/phoneme-lineage';
import { coinWord, type Lexeme } from '../lib/word-lineage';
import { composeTrade } from '../lib/composed-trades';

const NAMES = ['heron', 'reed', 'otter', 'fig', 'moss', 'clay', 'elk', 'barley'];
function lexiconOf(w: number) {
  const pav = planetaryAffordanceOf({ worldSeed: w } as never), world = readWorld(pav), body = positSapientBody(w, world.carrying);
  const base = phonemeLineage(w, body, pav, body.channels).best, ctx = { worldSeed: w, body, channels: body.channels, dense: pav.fluidDensity !== 'thin-gaseous', base };
  const trades = NAMES.flatMap((n, i) => ['granular', 'viscous', 'fibrous'].map(r => composeTrade({ id: n + r, name: n, value: 'food', kind: i % 2 ? 'fauna' : 'flora', regime: r as never }))).filter((t, i, a) => t && a.findIndex(x => x?.trade === t.trade) === i);
  const lex: Lexeme[] = [];
  trades.slice(0, 12).forEach((t, i) => lex.push(coinWord(ctx, { id: t!.trade, features: [`regime:${t!.regime}`, `kit:${t!.kit}`, `species:${t!.building.split(' ')[0]}`], frequency: 1 - i / 12 }, lex)));
  return { body, lex };
}
const worlds = [1, 2, 3, 5, 8, 11, 13, 21].map(lexiconOf);

describe('word-lineage', () => {
  it('is deterministic', () => { expect(lexiconOf(3).lex).toEqual(lexiconOf(3).lex); });
  it('coins no homophones where the body allows enough forms', () => {
    for (const { lex } of worlds) { const seen = new Set<string>(); for (const l of lex) { const k = `${l.form.channel}:${l.form.units.join('|')}`; expect(seen.has(k) && !l.homophone).toBe(false); seen.add(k); } }
  });
  it('records the whole descent, kept and dropped, from a parent', () => {
    for (const { lex } of worlds) for (const l of lex) { expect(l.trace.length).toBeGreaterThan(0); expect(l.trace.some(d => !d.kept)).toBe(true); expect(l.parent.length).toBeGreaterThan(0); }
  });
  it('shortens the words of things that are named most (economy)', () => {
    let neg = 0; for (const { lex } of worlds) { const head = lex.slice(0, 4).reduce((a, l) => a + l.form.units.length, 0), tail = lex.slice(-4).reduce((a, l) => a + l.form.units.length, 0); if (head <= tail) neg++; }
    expect(neg).toBeGreaterThanOrEqual(worlds.length - 1);
  });
  it('keeps words of related things nearer than unrelated ones, on average', () => {
    let closer = 0, total = 0;
    for (const { body, lex } of worlds) for (const a of lex) {
      const same = lex.filter(b => b !== a && b.features[0] === a.features[0]).map(b => formDist(body, a.form, b.form)), diff = lex.filter(b => b !== a && b.features[0] !== a.features[0]).map(b => formDist(body, a.form, b.form));
      if (same.length && diff.length) { total++; if (same.reduce((x, y) => x + y, 0) / same.length < diff.reduce((x, y) => x + y, 0) / diff.length) closer++; }
    }
    expect(closer / total).toBeGreaterThan(0.6);
  });
});
