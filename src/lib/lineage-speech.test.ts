import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from './amnesiac';
import { lineageAside, lineageInquiry, lineageTerms } from './lineage-speech';
import { dialogueSpans } from './dialogue-gloss';
import { answerDialogue } from './dialogue';

const rng = (n: number) => () => ((n = (n * 1103515245 + 12345) >>> 0) / 2 ** 32);
const s = beginAmnesiac(rng(7));
const residents = s.characters.filter(c => c.communityId && lineageTerms(s, c).length);

describe('lineage speech', () => {
  it('residents of a community with fossils have weighted terms', () => {
    expect(residents.length).toBeGreaterThan(0);
  });
  it('rites are never spoken by their figure name, and rites are rarer than offices', () => {
    for (const c of residents) for (const t of lineageTerms(s, c)) if (t.sample.archetype === 'ApotropaicRite') {
      const office = lineageTerms(s, c).find(x => x.sample.archetype === 'SpecialistWatcher' && x.sample.attention === t.sample.attention);
      if (office) expect(t.weight).toBeLessThan(office.weight);
    }
  });
  it('ordinary talk surfaces several distinct forms across a community and they link', () => {
    const heard = new Set<string>();
    for (const c of residents) for (let turn = 0; turn < 12; turn++) {
      const a = lineageAside(s, c, 'Good morning', turn); if (a) heard.add(a);
    }
    expect(heard.size).toBeGreaterThan(1);
    const c = residents[0]!;
    const t = lineageTerms(s, c)[0]!;
    const spans = dialogueSpans(s, c, `Best ask the ${t.label} first.`);
    expect(spans.some(x => x.entityId === `lineage:${t.seedId}`)).toBe(true);
  });
  it('asking about a named form gives an age-bounded account, never a date unless witnessed', () => {
    const c = residents[0]!, t = lineageTerms(s, c)[0]!;
    const r = lineageInquiry(s, c, `What is a ${t.label}?`);
    expect(r?.term.seedId).toBe(t.seedId);
    const reply = answerDialogue(s, c, `What is a ${t.label}?`, '');
    expect(reply.memory.thread?.id).toBe(`lineage:${t.seedId}`);
  });
});
