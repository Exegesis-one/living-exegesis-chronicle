import { describe, expect, it } from 'vitest';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
import { enableLiving } from '@/lib/native-systems';
import { MIND, learnMind, mindOf } from '@/lib/native-mind';
import { REGARD, stepRegard } from '@/lib/native-regard';
import { FILM } from '@/lib/native-film';
import { SCHEME } from '@/lib/native-scheme';
import { ADV } from '@/lib/native-advantage';
import { TECH } from '@/lib/native-technique';
import { COUNSEL, noteCounsel, pickAdvisor, settleCounsel, takes, type Counsel } from '@/lib/native-counsel';

const person = (id: string): NativePerson => ({
  id, name: id, nameParents: [], siteId: 'site', ancestorId: 'ancestor', originEpisodeId: 'origin',
  known: {}, stories: [], games: [],
});

const world = (people: NativePerson[]): NativeCivilization => ({
  version: 1,
  descent: { seed: 17, radiation: { nodes: [], sapientId: 'missing' } } as unknown as NativeCivilization['descent'],
  sites: [{ id: 'site', name: 'Site', parentIds: [], ecologyId: 'ground', x: 0, y: 0 }],
  people, episodes: [], practices: [], records: [], ticks: REGARD.EVERY, replayComplete: true, notebook: [],
} as unknown as NativeCivilization);

describe('living psychological dynamics', () => {
  it('enables mental learning, interpersonal regard, reactions and advantage-seeking schemes and techniques', () => {
    enableLiving();

    expect(MIND.on).toBe(true);
    expect(REGARD.on).toBe(true);
    expect(FILM.on).toBe(true);
    expect(SCHEME.on).toBe(true);
    expect(TECH.on).toBe(true);
    expect(ADV.on).toBe(true);
  });

  it('updates individual mental models from contact and lets relationship outcomes alter later choices', () => {
    enableLiving();
    const a = person('a'), b = person('b'), c = person('c');
    const w = world([a, b, c]);

    stepRegard(w, REGARD.EVERY);

    expect(a.regard?.[b.id]?.n).toBeGreaterThan(0);
    expect(b.regard?.[a.id]?.n).toBeGreaterThan(0);

    const mind = mindOf(w, a), priorTrustBelief = mind.world.kind, priorFear = mind.drive.fr;
    learnMind(a, mind, 'betrayal', 1, false);
    expect(mind.world.kind).toBeLessThan(priorTrustBelief);
    expect(mind.drive.fr).toBeGreaterThan(priorFear);

    const asker = person('asker'), advisor = person('advisor'), otherAdvisor = person('other-advisor');
    const adviceWorld = world([asker, advisor, otherAdvisor]);
    const skeptical = { ...asker, film: { skepticism: 0.8, credulity: -0.5 } };
    const credulous = { ...asker, film: { credulity: 0.5 } };
    expect(takes({ ...adviceWorld, people: [skeptical, advisor, otherAdvisor] }, skeptical, advisor, 0.2)).toBe(false);
    expect(takes({ ...adviceWorld, people: [credulous, advisor, otherAdvisor] }, credulous, advisor, 0.2)).toBe(true);
    const firstChoice = pickAdvisor(adviceWorld, asker, [advisor, otherAdvisor], () => 0.5, 0.5, 0.25);
    expect(firstChoice).toBe(advisor);
    const counsel: Counsel = {
      t: adviceWorld.ticks, site: 'site', asker: asker.id, advisor: advisor.id, domain: 'gathering',
      problem: 'poor yield', outcome: 'took',
    };
    noteCounsel(adviceWorld, counsel);
    expect(counsel.id).toBeDefined();
    settleCounsel(adviceWorld, counsel, 'worse');

    expect(pickAdvisor(adviceWorld, asker, [advisor, otherAdvisor], () => 0.5, 0.5, 0.25)).toBe(otherAdvisor);
    expect(COUNSEL.on).toBe(true);
  });
});
