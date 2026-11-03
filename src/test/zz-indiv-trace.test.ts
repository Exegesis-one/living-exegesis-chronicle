import { it } from 'vitest';
import { beginAmnesiac, canIndividuate, kinOf } from '/dev-server/src/lib/amnesiac';
import { rng } from '/dev-server/src/lib/library';
import { stageOf } from '/dev-server/src/lib/counterform';
it('trace', () => {
  for (const seed of [7, 42, 108, 303, 5555]) {
    const s = beginAmnesiac(rng(seed), 960);
    const w = s.world!;
    const g0 = w.communities[0]!;
    const cfs = (w.knowledge?.nodes ?? []).filter((n: any) => n.domain === 'counterform');
    const stages = cfs.map((n: any) => `${n.communityId}:${stageOf(s, n)}@${n.tick}`);
    const married = s.characters.filter(c => kinOf(c).spouseId && c.diedAt === undefined).length;
    console.log(seed, 'ticks', w.ticks, 'communities', w.communities.length, w.communities.map(c => `${c.id}:${c.residents.length}`).join(' '), 'canInd', canIndividuate(s), 'married', married, 'cfs', stages.slice(0, 12).join(' '));
  }
}, 300000);
