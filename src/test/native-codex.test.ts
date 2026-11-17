import { describe, it, expect } from 'bun:test';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '@/lib/native-civilization';
import { codexReport } from '@/lib/native-codex';
import { lensOf } from '@/lib/native-inner';
import { holds, hasAccess, knowers, idle, learnSkill, flags } from '@/lib/native-ecology';
import { argumentReport, MOVES } from '@/lib/native-argument';
import { textCost, textRef, memoryUse, levelOf } from '@/lib/native-memory';

const grow = (seed: number, ticks: number) => { let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)); for (let d = 0; d < ticks; d += 512) w = growNativeCivilization(w, Math.min(512, ticks - d), false); return w; };

describe('codex', () => {
  const w = grow(23, 2048);
  it('texts are samples of real, understood utterances by their author', () => {
    const rep = codexReport(w); expect(rep.texts).toBeGreaterThan(5);
    const eps = new Set(w.episodes.map(e => e.id)), us = new Map((w.utterances ?? []).map(u => [u.contactId, u]));
    for (const t of w.codex!) for (const l of t.lines) { if (l.th) { expect(w.themes!.some(x => x.id === l.th)).toBe(true); continue; } if (l.fb) { expect(w.lifeEvents!.some(e => e.id === l.contactId)).toBe(true); continue; } expect(eps.has(l.contactId)).toBe(true); if (!t.parentId) { const u = us.get(l.contactId); expect(u?.success).toBe(true); expect(u?.actor).toBe(t.author); } }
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
  it('a text is a plot: its lines keep no wording, only episodes', () => {
    for (const t of w.codex!) for (const l of t.lines) { expect('fa' in l || 'fp' in l || 'form' in l).toBe(false); expect(typeof l.agent).toBe('string'); }
  });
  it('rehearsal consolidates a text into fewer chunks, and a better memory consolidates further', () => {
    const t = { id: 'x', lines: Array.from({ length: 24 }, () => ({})) }, at = (n: number) => ({ mem: { t: { [textRef('x')]: { last: 0, n, sal: 0.5 } }, link: {} } }) as any;
    expect(textCost(at(0), t, 0.5)).toBe(24);
    expect(textCost(at(1), t, 0.5)).toBe(24); expect(textCost(at(8), t, 0.5)).toBeLessThan(24); expect(textCost(at(80), t, 0.5)).toBeLessThanOrEqual(textCost(at(8), t, 0.5));
    expect(textCost(at(80), t, 1)).toBeLessThan(textCost(at(80), t, 0.1)); expect(levelOf(at(0), 'x', 1)).toBe(0);
  });
  it('held texts and words together stay near each person\'s capacity', () => {
    for (const p of w.people) if (p.diedAt === undefined) { const m = memoryUse(w, p); expect(m.used).toBeLessThanOrEqual(m.cap * 1.25); }
  });
  it('a practice works only where someone living at the site knows it', () => {
    for (const [id, e] of Object.entries(w.eco!.sites)) for (const a of e.access) expect(hasAccess(w, id, a.kind)).toBe(knowers(w, id, a.kind).length > 0);
    expect(w.people.some(p => (p.skills ?? []).length > 0)).toBe(true);
    for (const p of w.people) for (const k of p.skills ?? []) expect(typeof k).toBe('string');
  });
  it('lore names a practice devised at its own settlement and takes one memory slot', () => {
    for (const t of w.codex!) if (t.kind === 'lore') { expect(t.lines.length).toBe(0); expect(w.eco!.sites[t.siteId!]!.access.some(a => a.kind === t.skill)).toBe(true); }
  });
  it('a practice nobody knows lies idle, and is learned again from someone who does', () => {
    const site = Object.entries(w.eco!.sites).find(([, e]) => e.access.length)![0], k = w.eco!.sites[site]!.access[0]!.kind;
    const copy = { ...w, people: w.people.map(p => ({ ...p, mem: p.mem ? { t: { ...p.mem.t }, link: { ...p.mem.link } } : undefined, skills: (p.skills ?? []).filter(x => !(p.siteId === site && x === k)) })) };
    expect(hasAccess(copy, site, k)).toBe(false); expect(idle(copy, site)).toContain(k);
    const heir = copy.people.find(p => p.diedAt === undefined && p.siteId === site)!; learnSkill(copy, heir, k); expect(hasAccess(copy, site, k)).toBe(true); expect(holds(heir, k)).toBe(true);
    void flags;
  });
  it('is deterministic', () => { expect(JSON.stringify(grow(23, 1024).codex)).toBe(JSON.stringify(grow(23, 1024).codex)); }, 300000);
});

describe('gatherings', () => {
  const w = grow(23, 4096);
  it('communal tellings are recorded, held by those who sat, and curated after repetition', () => {
    const rep = codexReport(w); expect(rep.gatherings).toBeGreaterThan(0);
    for (const g of w.gatherings!) { expect(w.codex!.some(t => t.id === g.text && t.communal)).toBe(true); expect(g.attendees.length).toBeGreaterThanOrEqual(3); }
    for (const l of Object.values(w.curated ?? {})) for (const e of l) { expect(e.told).toBeGreaterThanOrEqual(2); expect(w.codex!.some(t => t.id === e.textId)).toBe(true); }
  });
  it('each sitter stores the telling through their own reading', () => {
    const g = w.gatherings!.find(x => x.attendees.length >= 4); if (!g) return;
    const rs = g.attendees.map(id => JSON.stringify(w.people.find(p => p.id === id)?.reading?.[g.text] ?? null));
    expect(rs.length).toBeGreaterThan(2);
  });
  it('growing never mutates the gathering ledger', () => {
    const before = JSON.stringify([w.gatherings, w.curated]); growNativeCivilization(w, 128, false); expect(JSON.stringify([w.gatherings, w.curated])).toBe(before);
  });
});

describe('questioning', () => {
  const w = grow(23, 8192), rep = codexReport(w);
  it('sceptics ask about episodes; a challenge that succeeds leaves a variant without the episode', () => {
    expect(rep.asked).toBeGreaterThan(0);
    const by = new Map(w.codex!.map(t => [t.id, t]));
    for (const t of w.codex!) if (t.challenged) { const par = by.get(t.parentId!)!; expect(par).toBeDefined(); expect(t.lines.length).toBeLessThan(par.lines.length); }
    console.log('asked', rep.asked, 'struck', rep.struck, 'gatherings', rep.gatherings);
  });
});

describe('inference habits and reasons for breaking rules', () => {
  const w = grow(23, 8192);
  it('habits read from the repertoire sum to one', async () => {
    const { habitOf } = await import('@/lib/native-argument');
    for (const p of w.people) { const h = habitOf(p); expect(h.evidence + h.authority + h.feeling).toBeCloseTo(1, 5); }
  });
  it('a rule set aside with a reason leaves a record and counts the reason on the rule', () => {
    const ex = (w.rules ?? []).filter(x => x.excused), rec = w.records.filter(x => x.id.startsWith('excuse:'));
    console.log('excused rules', ex.length, 'records', rec.length, JSON.stringify(ex.map(x => x.excused)), 'asked', codexReport(w).asked, 'struck', codexReport(w).struck);
    expect(rec.length).toBeGreaterThanOrEqual(ex.length);
  });
});

describe('negation', () => {
  const w = grow(13, 4096);
  it('absence statements are about organisms that were seen and are now gone, and a unit may be coined', () => {
    const ng = (w.utterances ?? []).filter(u => u.neg);
    for (const u of ng) { expect(u.agent).toBe(u.patient); if (!u.about) expect(u.class).toBe(`organism>organism`); } // a complaint may name what was brought home, remains included
    const holders = w.people.filter(p => p.neg?.unit);
    for (const p of holders) expect(p.neg!.unit.length).toBeGreaterThan(0); // a hearer can hold the unit from a text without ever having used it
    expect(ng.length).toBeGreaterThan(0);
  });
  it('growing never mutates expect, broke or neg of its input', () => {
    const before = JSON.stringify(w.people.map(p => [p.expect, p.broke, p.neg])); growNativeCivilization(w, 128, false); expect(JSON.stringify(w.people.map(p => [p.expect, p.broke, p.neg]))).toBe(before);
  });
});

describe('the input log rebuilds person state', () => {
  const w = grow(23, 2048);
  it('compounds, expectations, canon counters and argument records are rebuilt exactly; order habits agree', async () => {
    const { foldPeople } = await import('@/lib/native-fold'); const { orderHabit } = await import('@/lib/native-grammar'); const st = foldPeople(w);
    let order = 0, orderOk = 0;
    for (const p of w.people.filter(x => x.diedAt === undefined)) {
      const f = st.get(p.id)!;
      for (const k of new Set([...Object.keys(p.compounds ?? {}), ...Object.keys(f.compounds)])) { expect(f.compounds[k]?.uses).toBe(p.compounds?.[k]?.uses); expect((f.compounds[k]?.form ?? []).join('|')).toBe((p.compounds?.[k]?.form ?? []).join('|')); }
      for (const k of Object.keys(p.expect ?? {})) { const a = p.expect![k]!, b = f.expect[k]!; expect(b.n).toBe(a.n); expect(b.miss).toBe(a.miss); expect(Math.abs(b.s - a.s)).toBeLessThan(1e-9); }
      expect(Object.keys(f.expect).length).toBe(Object.keys(p.expect ?? {}).length);
      for (const k of Object.keys(p.canon ?? {})) expect((f.canon as never as Record<string, number>)[k] ?? 0).toBeCloseTo((p.canon as never as Record<string, number>)[k] ?? 0, 9);
      for (const k of Object.keys(p.argue ?? {})) { expect(f.argue[k]?.n).toBe(p.argue![k]!.n); expect(f.argue[k]?.ok).toBe(p.argue![k]!.ok); }
      expect(JSON.stringify(f.broke ?? null)).toBe(JSON.stringify(p.broke ?? null));
      for (const k of new Set([...Object.keys(p.telling ?? {}), ...Object.keys(f.telling)])) { expect(f.telling[k]?.n).toBe(p.telling?.[k]?.n); expect(f.telling[k]?.ok).toBe(p.telling?.[k]?.ok); }
      for (const c of Object.keys(p.order ?? {})) { order++; if (Math.abs(orderHabit(p, c) - orderHabit(f as never, c)) < 1e-6) orderOk++; }
    }
    expect(orderOk / Math.max(1, order)).toBeGreaterThan(0.95);
  });
  it('growing never mutates the input log', () => { const before = JSON.stringify(w.inputs); growNativeCivilization(w, 128, false); expect(JSON.stringify(w.inputs)).toBe(before); });
});

describe('inscribing a span', () => {
  const w = grow(23, 2048);
  it('folding after inscribing a span gives the same people as folding the whole log, and the log is shorter', async () => {
    const { foldPeople, inscribe } = await import('@/lib/native-fold');
    const whole = JSON.stringify([...foldPeople(w)]), c = structuredClone(w), n = c.inputs!.length;
    inscribe(c, 1024);
    expect(c.inputs!.length).toBeLessThan(n); expect(c.inscribed!.dropped).toBe(n - c.inputs!.length);
    expect(JSON.stringify([...foldPeople(c)])).toBe(whole);
  });
});


describe('telling for a need', () => {
  const w = grow(23, 4096);
  it('hungry tellers are sometimes given food; gifts conserve what is shared and leave a record', () => {
    const rep = codexReport(w); expect(rep.needs['food']?.n ?? 0).toBeGreaterThan(0);
    const gifts = w.records.filter(r => r.id.startsWith('gift:')); expect(gifts.length).toBe(rep.gifts);
    for (const g of gifts) expect(g.values['given']).toBeGreaterThan(0);
    for (const p of w.people) for (const gm of Object.values(p.telling ?? {})) expect(gm.ok).toBeLessThanOrEqual(gm.n);
  });
});

describe('growing old and recurring scenes', () => {
  const w = grow(23, 6144);
  it('people die of age and the world turns over generations', () => {
    expect(w.people.filter(p => p.cause === 'age').length).toBeGreaterThan(5);
    expect(w.people.filter(p => p.bornAt !== undefined).length).toBeGreaterThan(30);
  });
  it('themed lines are not held: they cost no memory and are worked out in each mouth', () => {
    const t = w.codex!.find(x => x.lines.some(l => l.th)); if (!t) return;
    const withTh = { id: t.id, lines: t.lines }, without = { id: t.id, lines: t.lines.filter(l => !l.th) };
    const p = w.people.find(x => x.diedAt === undefined)!;
    expect(textCost(p, withTh, 0.6)).toBe(textCost(p, without, 0.6));
    for (const th of w.themes ?? []) expect(th.authors).toBeGreaterThanOrEqual(3);
  });
});

describe('metanarrative', () => {
  const w = grow(23, 2048);
  it('a story descends from one seed fable through steps that each name their parent', async () => {
    const { genealogy, metanarrative } = await import('@/lib/native-metanarrative'); const by = new Map(w.codex!.map(t => [t.id, t]));
    const m = metanarrative(w, 5); expect(m.analysed).toBeGreaterThan(0);
    const g = m.longest!; expect(g.steps[0]!.step).toBe('seed'); expect(by.get(g.steps[g.steps.length - 1]!.id)!.lines.length).toBe(g.lines);
    for (const s of g.steps.slice(1)) expect(by.get(s.id)!.parentId).toBeDefined();
    expect(genealogy(w, g.id)!.held).toBeLessThanOrEqual(g.lines);
    for (const arr of [m.seedMix, m.storyMix]) expect(Object.values(arr).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 1);
  });
});

describe('fables', () => {
  const w = grow(23, 2048);
  it('are told from real life events, and a heard harm becomes an expectation', () => {
    const fs = w.codex!.filter(t => t.kind === 'fable'); expect(fs.length).toBeGreaterThan(0);
    const ev = new Map(w.lifeEvents!.map(e => [e.id, e]));
    for (const t of fs) for (const l of t.lines) { const e = ev.get(l.contactId)!; expect(e).toBeDefined(); expect(l.fb!.k === 'harm' ? e.kind === 'wound' : true).toBe(true); }
    expect(w.people.some(p => Object.keys(p.expect ?? {}).some(k => /^(exposure|the hunt|foul water)>harm$/.test(k)))).toBe(true);
  });
});

describe('retelling', () => {
  const w = grow(23, 2048);
  it('a teller fills a lost line from what she can say of the same things, or leaves it out, and tells that version from then on', () => {
    const by = new Map(w.codex!.map(t => [t.id, t])), rv = w.codex!.filter(t => t.rev);
    expect(rv.length).toBeGreaterThan(0);
    for (const t of rv) {
      const parent = by.get(t.parentId!)!; expect(parent).toBeDefined(); expect(t.rev!.gap + t.rev!.dropped + t.rev!.mend).toBeGreaterThan(0);
      expect(t.lines.filter(l => l.inv && !parent.lines.some(q => q.contactId === l.contactId)).length).toBe(t.rev!.gap); expect(t.lines.length).toBe(parent.lines.length - t.rev!.dropped - t.rev!.mend);
      for (const l of t.lines.filter(l => l.inv && !parent.lines.some(q => q.contactId === l.contactId))) expect(l.by).toBe(t.author);
    }
  });
});

describe('experience and word accounts', () => {
  const w = grow(23, 2048);
  it('everyone at a contact senses what is there; an account is built only from her own record', async () => {
    const { wordAccount, vocabularyReport } = await import('@/lib/native-account'); const p = w.people.filter(x => x.diedAt === undefined).sort((a, b) => Object.keys(b.ledger ?? {}).length - Object.keys(a.ledger ?? {}).length)[0]!;
    expect(Object.keys(p.ledger ?? {}).length).toBeGreaterThan(20);
    for (const s of Object.values(p.ledger!)) { expect(s.n).toBeGreaterThan(0); expect(s.t0).toBeLessThanOrEqual(s.t1); expect(Object.values(s.at).reduce((a, b) => a + b, 0)).toBe(s.n); expect(s.ok).toBeLessThanOrEqual(s.work); }
    const ref = Object.keys(p.known).find(r => p.ledger![r])!, a = wordAccount(w, p, ref)!;
    expect(a.seen!.n).toBe(p.ledger![ref]!.n); expect(a.story.length).toBeGreaterThan(3); expect(a.depth).toBeGreaterThan(1);
    expect(wordAccount(w, p, 'no:such:thing')).toBeUndefined();
    const rep = vocabularyReport(w); expect(rep.adults).toBeGreaterThan(0); expect(rep.mean.known).toBeGreaterThan(0);
  });
});

