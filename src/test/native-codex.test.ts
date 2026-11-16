import { describe, it, expect } from 'bun:test';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '@/lib/native-civilization';
import { codexReport } from '@/lib/native-codex';
import { lensOf } from '@/lib/native-inner';
import { argumentReport, MOVES } from '@/lib/native-argument';

const grow = (seed: number, ticks: number) => { let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)); for (let d = 0; d < ticks; d += 512) w = growNativeCivilization(w, Math.min(512, ticks - d), false); return w; };

describe('codex', () => {
  const w = grow(23, 2048);
  it('texts are samples of real, understood utterances by their author', () => {
    const rep = codexReport(w); expect(rep.texts).toBeGreaterThan(5);
    const eps = new Set(w.episodes.map(e => e.id)), us = new Map((w.utterances ?? []).map(u => [u.contactId, u]));
    for (const t of w.codex!) for (const l of t.lines) { expect(eps.has(l.contactId)).toBe(true); if (!t.parentId) { const u = us.get(l.contactId); expect(u?.success).toBe(true); expect(u?.actor).toBe(t.author); } }
  });
  it('every word a text taught still resolves to a contact episode', () => {
    const eps = new Set(w.episodes.map(e => e.id)), desc = new Set(w.descent.episodes.map(e => e.id));
    for (const p of w.people) for (const k of Object.values(p.known)) expect(eps.has(k.receiptId) || desc.has(k.receiptId)).toBe(true);
  });
  it('texts are held, performed and sometimes copied with a slip', () => {
    const rep = codexReport(w); expect(rep.performances).toBeGreaterThan(20); expect(rep.holders).toBeGreaterThan(3);
    for (const t of w.codex!) if (t.parentId) expect(w.codex!.some(x => x.id === t.parentId)).toBe(true);
  });
  it('growing never mutates its input, order and texts included', () => {
    const before = JSON.stringify([w.people.map(p => [p.order, p.texts]), w.codex]);
    growNativeCivilization(w, 128, false);
    expect(JSON.stringify([w.people.map(p => [p.order, p.texts]), w.codex])).toBe(before);
  });
  it('people read the same text differently, and disagreements are remembered', () => {
    const rep = codexReport(w); expect(rep.readings).toBeGreaterThan(10); expect(rep.distinctReadings).toBeGreaterThan(rep.readings * 0.15);
    expect(rep.disputes).toBeGreaterThan(0); expect(w.people.some(p => (p.canon?.disputes ?? 0) > 0)).toBe(true);
  });
  it('texts heard shape the lens, and children get words from them', () => {
    const p = w.people.find(x => (x.canon?.myth ?? 0) + (x.canon?.manual ?? 0) >= 3)!; expect(p).toBeDefined();
    const bare = { ...p, canon: undefined }; expect(lensOf(w, p).credulity !== lensOf(w, bare).credulity || lensOf(w, p).reflexivity !== lensOf(w, bare).reflexivity || lensOf(w, p).skepticism !== lensOf(w, bare).skepticism).toBe(true);
    expect(codexReport(w).fromTexts).toBeGreaterThan(50);
  });
  it('ways of settling a dispute are tried, kept by their success and taught', () => {
    const rep = argumentReport(w); expect(rep.users).toBeGreaterThan(3); expect(rep.moves.length).toBeGreaterThan(1);
    for (const p of w.people) for (const g of Object.values(p.argue ?? {})) { expect(g.ok).toBeLessThanOrEqual(g.n); expect(g.n).toBeGreaterThanOrEqual(0); }
    expect(rep.moves.some(m => m.n >= 5 && m.ok > 0)).toBe(true);
  });
  it('rules only exist where most of a village held the way; a law names a way that was a rule', () => {
    for (const x of w.rules ?? []) { expect(w.sites.some(s => s.id === x.siteId)).toBe(true); expect(x.until === undefined || x.until > x.tick).toBe(true); }
    for (const t of w.codex!) if (t.kind === 'law') { expect(t.lines.length).toBe(0); expect((w.rules ?? []).some(x => x.move === t.rule && x.siteId === t.siteId)).toBe(true); }
  });
  it('text ids are unique; elaborated stories are longer than the one they grew from', () => {
    const ids = w.codex!.map(t => t.id); expect(new Set(ids).size).toBe(ids.length);
    const by = new Map(w.codex!.map(t => [t.id, t]));
    for (const t of w.codex!) if (t.elab) { const par = by.get(t.parentId!)!; expect(par).toBeDefined(); expect(t.lines.length).toBeGreaterThan(par.lines.length); expect(t.lines.length).toBeLessThanOrEqual(400); }
  });
  it('every way of arguing anyone holds is a known move or a chain of them', () => {
    for (const p of w.people) for (const k of Object.keys(p.argue ?? {})) for (const m of k.split('+')) expect((MOVES as readonly string[]).includes(m)).toBe(true);
  });
  it('is deterministic', () => { expect(JSON.stringify(grow(23, 1024).codex)).toBe(JSON.stringify(grow(23, 1024).codex)); }, 300000);
});
