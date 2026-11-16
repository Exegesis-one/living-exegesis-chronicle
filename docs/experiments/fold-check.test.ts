// Run: SEED=23 TICKS=8192 bun test docs/experiments/fold-check.test.ts
// Rebuild each living person's order habits, compound counts, expectations, canon counters and argument records by
// replaying the input log (native-fold.ts) and compare with the state the live engine holds.
import { it } from 'bun:test';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '@/lib/native-civilization';
import { foldPeople } from '@/lib/native-fold';
import { orderHabit } from '@/lib/native-grammar';
it('fold', () => {
  const seed = Number(process.env.SEED); let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
  for (let d = 0; d < Number(process.env.TICKS); d += 512) w = growNativeCivilization(w, 512, false);
  const t0 = Date.now(), st = foldPeople(w), ms = Date.now() - t0, alive = w.people.filter(p => p.diedAt === undefined);
  let on = 0, oabs = 0, oexact = 0, sign = 0, cn = 0, cu = 0, cf = 0, en = 0, es = 0, eexact = 0, ek = 0, ekMissing = 0, kn = 0, kc = 0, an = 0, ae = 0; const worst: string[] = [];
  for (const p of alive) {
    const f = st.get(p.id)!;
    for (const cls of new Set([...Object.keys(p.order ?? {}), ...Object.keys(f.order)])) { const a = orderHabit(p, cls), b = orderHabit(f as never, cls); on++; oabs += Math.abs(a - b); if (Math.abs(a - b) < 1e-9) oexact++; else if (worst.length < 4) worst.push(`${p.id.slice(-6)}${p.bornAt === undefined ? 'F' : 'B'}:${cls}:${a.toFixed(3)}/${b.toFixed(3)}`); if (Math.sign(a) === Math.sign(b)) sign++; }
    for (const k of new Set([...Object.keys(p.compounds ?? {}), ...Object.keys(f.compounds)])) { const a = p.compounds?.[k], b = f.compounds[k]; cn++; if (a?.uses === b?.uses) cu++; if ((a?.form ?? []).join('|') === (b?.form ?? []).join('|')) cf++; }
    for (const k of new Set([...Object.keys(p.expect ?? {}), ...Object.keys(f.expect)])) { const a = p.expect?.[k], b = f.expect[k]; en++; if (!a || !b) { ekMissing++; continue; } es += Math.abs(a.s - b.s); if (a.n === b.n && a.miss === b.miss && Math.abs(a.s - b.s) < 1e-9) eexact++; }
    ek += Number(JSON.stringify(p.broke ?? null) === JSON.stringify(f.broke ?? null));
    for (const k of new Set([...Object.keys(p.canon ?? {}), ...Object.keys(f.canon)])) { kn++; const a = (p.canon as never as Record<string, number>)?.[k] ?? 0, b = (f.canon as never as Record<string, number>)[k] ?? 0; if (Math.abs(a - b) < 1e-9) kc++; else if (worst.length < 4) worst.push(`${k}:${a}/${b}`); }
    for (const k of new Set([...Object.keys(p.argue ?? {}), ...Object.keys(f.argue)])) { an++; const a = p.argue?.[k], b = f.argue[k]; if (a && b && a.n === b.n && a.ok === b.ok) ae++; }
  }
  const byKind: Record<string, number> = {}; for (const x of w.inputs ?? []) byKind[x[0] as string] = (byKind[x[0] as string] ?? 0) + 1;
  const r3 = (x: number) => +x.toFixed(3);
  console.log(JSON.stringify({ seed, people: alive.length, inputs: (w.inputs ?? []).length, inputBytes: JSON.stringify(w.inputs ?? []).length, byKind, foldMs: ms,
    order: { pairs: on, exact: r3(oexact / on), mae: r3(oabs / on), signAgree: r3(sign / on) }, compounds: { n: cn, usesExact: r3(cu / Math.max(1, cn)), formExact: r3(cf / Math.max(1, cn)) },
    expect: { n: en, missing: ekMissing, exact: r3(eexact / Math.max(1, en)), mae: r3(es / Math.max(1, en)), brokeEqual: r3(ek / alive.length) }, canon: { n: kn, exact: r3(kc / Math.max(1, kn)) }, orderWorst: worst, argue: { n: an, exact: r3(ae / Math.max(1, an)) } }));
}, 3600000);
