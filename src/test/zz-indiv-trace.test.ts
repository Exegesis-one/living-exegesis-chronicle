import { it } from 'vitest';
import { beginAmnesiac } from '/dev-server/src/lib/amnesiac';
import { kinOf } from '/dev-server/src/lib/kinship';
import { rng } from '/dev-server/src/lib/library';
import { stageOf } from '/dev-server/src/lib/counterform';
it('trace', () => {
  for (const seed of [108]) {
    const s = beginAmnesiac(rng(seed), 480);
    const w = s.world!;
    for (const g of w.communities) {
      const living = (id: string) => s.characters.find(c => c.id === id && c.diedAt === undefined && g.residents.includes(c.id));
      const pairs = g.residents.filter(id => { const c = living(id), sp = c && kinOf(c).spouseId; return !!sp && !!living(sp); }).length;
      const married = s.characters.filter(c => kinOf(c).spouseId && g.residents.includes(c.id)).length;
      const spouseOut = s.characters.filter(c => kinOf(c).spouseId && g.residents.includes(c.id)).slice(0,3).map(c => { const sp = s.characters.find(x => x.id === kinOf(c).spouseId); return `${c.id}->${kinOf(c).spouseId} found=${!!sp} died=${sp?.diedAt} inG=${g.residents.includes(kinOf(c).spouseId!)} kinSaved=${!!c.kin}`; });
      const cf = (w.knowledge?.nodes ?? []).filter((n: any) => n.domain === 'counterform' && n.communityId === g.id).map((n: any) => `${stageOf(s, n)}${n.extinctAt !== undefined ? 'X' : ''}`);
      console.log(g.id, g.residents.length, 'pairs', pairs, 'married', married, spouseOut.join(' | '), 'cf', cf.join(','));
    }
  }
}, 300000);
