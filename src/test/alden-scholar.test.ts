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
});