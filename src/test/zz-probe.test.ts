import { test } from 'vitest';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';
import * as wl from '@/lib/word-lineage';
import { foundNativeCivilization, growNativeCivilization, nativeReadiness } from '@/lib/native-civilization';
test('profile', () => {
  const w0 = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 2026 }, true));
  let t = Date.now(); let w = w0; const marks: number[] = [];
  for (let i = 0; i < 22; i++) { const a = Date.now(); w = growNativeCivilization(w, 64); marks.push(Date.now() - a); }
  console.log('grow chunks ms', marks.join(','), 'lex', w.descent.lexicon.length);
  t = Date.now(); for (let i = 0; i < 22; i++) nativeReadiness(w); console.log('readiness x22', Date.now() - t);
  const sizes = { episodes: JSON.stringify(w.episodes).length, people: JSON.stringify(w.people).length, records: JSON.stringify(w.records).length, lexicon: JSON.stringify(w.descent.lexicon).length, descent: JSON.stringify({ ...w.descent, lexicon: [] }).length };
  console.log(JSON.stringify(sizes));
}, 600000);
