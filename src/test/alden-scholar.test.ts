import { describe, expect, it } from 'vitest';
import { beginScholarEncounter, currentFrame, touchScholarTopic, stepBackScholar, recordScholarPassage, chronicleOf } from '@/lib/alden-scholar';
import { advanceEncounter, horizonOf } from '@/lib/alden-encounter';

describe('Alden Scholar loop', () => {
  it('discovers only the opening subject and spoken anchors, not the live background graph', () => {
    const s = beginScholarEncounter();
    expect(s.discovered.map(t => t.id)).toEqual(['quarry','slate','wedge','chalk']);
    expect(touchScholarTopic(s, 'brother')).toBe(s);
    expect(chronicleOf(s).entries).toEqual([]);
  });
  it('re-anchors discovered topics through the unchanged activation engine', () => {
    let s = beginScholarEncounter();
    s = touchScholarTopic(s, 'chalk'); s = touchScholarTopic(s, 'pebble');
    const prior = currentFrame(s).attention;
    const next = touchScholarTopic(s, 'wedge');
    expect(currentFrame(next).attention).toEqual(advanceEncounter(prior, 'wedge'));
    expect(horizonOf(currentFrame(next).attention)).toHaveLength(5);
  });
  it('Step Back restores exact energy, speech and turn while retaining acquired notes', () => {
    const s = touchScholarTopic(beginScholarEncounter(), 'wedge');
    const next = recordScholarPassage(touchScholarTopic(s, 'debt'));
    const back = stepBackScholar(next);
    expect(currentFrame(back)).toEqual(currentFrame(s));
    expect(back.records).toEqual(next.records);
    expect(back.discovered).toEqual(next.discovered);
    expect(stepBackScholar(beginScholarEncounter()).frames).toHaveLength(1);
  });
  it('collects exact heard testimony, never merely discovered or unspoken node text', () => {
    const s = touchScholarTopic(beginScholarEncounter(), 'wedge');
    const recorded = recordScholarPassage(s);
    expect(recorded.records).toHaveLength(1);
    expect(recorded.records[0]).toEqual(currentFrame(s).passage);
    expect(recorded.records[0]?.nodeId).toBe('wedge');
    expect(recorded.records[0]?.observer).toBe('Alden');
    expect(recorded.records[0]?.turn).toBe(1);
    expect(recorded.records.some(r => r.nodeId === 'debt')).toBe(false);
    expect(recordScholarPassage(recorded)).toBe(recorded);
  });
  it('projects Chronicle exclusively from recorded assertions and retains stable citations across forks', () => {
    let s = beginScholarEncounter();
    for (const id of ['wedge','debt','cottage','mother','brother']) s = touchScholarTopic(s,id);
    s = recordScholarPassage(s);
    const source = s.records[0];
    const fork = touchScholarTopic(stepBackScholar(s), 'chair');
    expect(currentFrame(fork).passage.id).not.toBe(source?.id);
    const chronicle = chronicleOf(fork);
    expect(chronicle.status).toBe('Uncorroborated testimony');
    expect(chronicle.entries).toHaveLength(1);
    expect(chronicle.entries[0]?.source).toBe(source);
    expect(chronicle.entries[0]?.source.quote).toBe(currentFrame(s).passage.quote);
    expect(beginScholarEncounter().records).toEqual([]);
  });
  it('plays all four lives through heard terms, retaining five slots and exact Back', () => {
    const paths = [
      ['wedge','debt','cottage','mother','brother','grave','gate','sexton','burial','crossing','coat'],
      ['wedge','debt','levy','council','petition','clerk','register'],
      ['wedge','smith','master','hammer','apprentice','scar'],
      ['wedge','debt','cottage','mother','brother','grave','sexton','bell','vespers','cantor','leaf'],
    ];
    for (const path of paths) {
      let s=beginScholarEncounter();
      for (const id of path) {
        expect(currentFrame(s).passage.topics).toContain(id);
        const prior=s;
        s=touchScholarTopic(s,id);
        // Deeply held grief may keep speaking until the new subject gains the foreground.
        for(let attempt=0;attempt<8&&currentFrame(s).passage.nodeId!==id;attempt++) s=touchScholarTopic(s,id);
        expect(currentFrame(s).passage.nodeId).toBe(id);
        expect(horizonOf(currentFrame(s).attention)).toHaveLength(5);
        let back=s;
        while(back.frames.length>prior.frames.length) back=stepBackScholar(back);
        expect(currentFrame(back)).toEqual(currentFrame(prior));
      }
      const recorded=recordScholarPassage(s);
      expect(chronicleOf(recorded).entries[0]?.source).toBe(currentFrame(s).passage);
    }
  });
  it('escapes new dead ends by re-anchoring without losing recorded sources', () => {
    for(const path of [
      ['wedge','debt','levy','council','permit','seal','wax'],
      ['wedge','debt','cottage','mother','brother','grave','sexton','bell','vespers','cantor','leaf'],
    ]) {
      let s=beginScholarEncounter();
      for(const id of path) {
        s=touchScholarTopic(s,id);
        for(let attempt=0;attempt<8&&currentFrame(s).passage.nodeId!==id;attempt++) s=touchScholarTopic(s,id);
      }
      expect(currentFrame(s).passage.topics).toEqual([path.at(-1)]);
      s=recordScholarPassage(s);
      const source=s.records[0];
      const reanchored=touchScholarTopic(s,'quarry');
      expect(currentFrame(reanchored).passage.nodeId).toBe('quarry');
      expect(chronicleOf(reanchored).entries[0]?.source).toBe(source);
    }
  });
});