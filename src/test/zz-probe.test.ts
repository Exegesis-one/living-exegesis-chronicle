import { test } from 'vitest';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { foundNativeCivilization, growUntilReady, nativeReadiness, nativeConcepts, personConcepts, nativeAccount } from '@/lib/native-civilization';
test('growth', () => {
  for (const seed of [11, 23, 777, 2026]) {
    const w0 = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
    const c = nativeConcepts(w0); const kinds: Record<string, number> = {}; for (const x of c.values()) kinds[x.kind] = (kinds[x.kind] ?? 0) + 1;
    const t = Date.now();
    const w = growUntilReady(w0, 20000);
    const r = nativeReadiness(w);
    console.log(seed, 'concepts', c.size, JSON.stringify(kinds), 'ticks', w.ticks, 'ms', Date.now() - t, 'ready', r.ready, r.reasons.join(' | '), 'per-person', w.people.map(p => personConcepts(w, p).length).join(','), 'lex', w.descent.lexicon.length, 'json KB', Math.round(JSON.stringify(w).length / 1024));
    const p = w.people[0]!, s = p.stories.filter(s => s.kind === 'witnessed').at(-1)!;
    console.log(nativeAccount(w, p, s)?.text);
  }
}, 600000);
