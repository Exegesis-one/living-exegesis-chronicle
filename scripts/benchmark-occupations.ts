// Committed occupation benchmark: opening worlds across fixed seeds, reporting distinct trades,
// composed (lineage-derived) share, and how often each catalogue trade recurs across worlds.
// Run: bun scripts/benchmark-occupations.ts [seeds=20]
import { beginAmnesiac } from '../src/lib/amnesiac';
import { rng } from '../src/lib/library';
import { parseComposedTrade } from '../src/lib/composed-trades';

const N = Number(process.argv[2] ?? 20);
const worldsWith = new Map<string, number>();
let residents = 0, composed = 0;
const perWorld: number[] = [];
for (let i = 0; i < N; i++) {
  const w = beginAmnesiac(rng(1000 + i * 7919));
  const trades = w.characters.filter(c => c.communityId).map(c => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? '');
  residents += trades.length; composed += trades.filter(t => parseComposedTrade(t)).length;
  const distinct = new Set(trades); perWorld.push(distinct.size);
  for (const t of distinct) worldsWith.set(t, (worldsWith.get(t) ?? 0) + 1);
}
const universal = [...worldsWith].filter(([, n]) => n / N >= 0.5).sort((a, b) => b[1] - a[1]);
console.log(JSON.stringify({
  seeds: N, residents, distinctTradesAllWorlds: worldsWith.size,
  meanDistinctPerWorld: +(perWorld.reduce((a, b) => a + b, 0) / N).toFixed(2),
  composedShare: +(composed / Math.max(1, residents)).toFixed(3),
  tradesInHalfOrMoreWorlds: universal.map(([t, n]) => `${t} (${n}/${N})`),
}, null, 2));
