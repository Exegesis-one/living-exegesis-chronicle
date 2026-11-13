import { it } from 'vitest';
import { emptyAmnesiac } from '../../src/lib/amnesiac';
import { buildEvolutionaryWorld } from '../../src/lib/evolutionary-world';
import { foundNativeCivilization, growUntilReady } from '../../src/lib/native-civilization';
it('diag', () => {
  const w = growUntilReady(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: Number(process.env.S ?? 777) }, true)), 24000);
  const living = w.people.filter(p => p.diedAt === undefined && p.bornAt === undefined);
  const hist = new Map<number, number>(); const kinds = new Map<string, number>(); const camps: string[] = [];
  for (const g of w.practices) {
    const ex = living.flatMap(p => (p.etiologies ?? []).filter(x => x.practiceId === g.id).map(x => ({ p, x })));
    hist.set(ex.length, (hist.get(ex.length) ?? 0) + 1);
    for (const { x } of ex) kinds.set(x.causeKind, (kinds.get(x.causeKind) ?? 0) + 1);
    if (ex.length >= 4) camps.push(ex.map(({ p, x }) => `${p.siteId.slice(-4)}:${x.causeKind}:${x.causeId.slice(-6)}`).join(' | '));
  }
  console.log('living', living.length, 'practices', w.practices.length, 'explainers/practice', JSON.stringify([...hist].sort((a, b) => a[0] - b[0])), 'kinds', JSON.stringify([...kinds]));
  console.log(camps.slice(0, 8).join('\n'));
}, 600000);
