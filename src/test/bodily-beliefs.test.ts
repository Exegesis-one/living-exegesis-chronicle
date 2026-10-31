import { beforeAll, describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { incidentBeliefs, bodilyClaim, bodilyReply } from '@/lib/bodily-beliefs';
import { incidentsOf } from '@/lib/upbringing';
import { webOf } from '@/lib/belief-web';
import { answerDialogue } from '@/lib/dialogue';
import { freshLesson, lessonTurn } from '@/lib/instruction';

let s: AmnesiacState;
let c: CharacterCard;
beforeAll(() => {
  const citation = { text: 'Water.', cite: 'Ecclesiastes 1.1.1', note: '' };
  const child: CharacterCard = { id: 'witness', communityId: 'g', entries: [{ section: 'Basics', field: 'Name', value: 'Witness', points: null, citation, chapter: 1 }], kin: { lineage: 'w', generation: 1, sex: 'f', bornYear: -10 } };
  s = { ...emptyAmnesiac(), characters: [child], world: { ticks: 120, communities: [{ id: 'g', name: 'Ford', siteId: 'site', residents: [child.id], customs: [], visits: 0 }], infill: [], events: [{ id: 'lived-flood', kind: 'flood', year: 0, text: 'Water crossed the fields', motifs: [], citation, witnesses: [child.id], settlementId: 'g' }] } };
  const resident = s.characters.find(x => incidentsOf(s, x).length > 0);
  if (!resident) throw new Error('Expected a resident with childhood experience');
  c = resident;
});

describe('bodily synthetic beliefs', () => {
  it('puts every childhood quirk at the periphery with its own witnessed ground, confidence 0.85 and no teachers or dependencies', () => {
    const incidents = incidentsOf(s, c);
    const nodes = webOf(s, c).nodes.filter(n => n.id.startsWith(`incident:${c.id}:`));
    expect(incidents.length).toBeGreaterThan(0);
    expect(nodes).toEqual(incidents.map((inc, i) => ({ id: `incident:${c.id}:${i}`, layer: 'periphery', claim: inc.quirk.replace(/[.]+$/, ''), ground: { kind: 'witnessed', text: `when I was ${inc.age}, I ${inc.text}` }, confidence: 0.85, dependsOn: [] })));
    expect(incidentBeliefs(s, c)).toEqual(incidentBeliefs(s, c));
  });
  it('remembers the same incident through habit, why, witness and uncertainty questions without changing possessions', () => {
    const before = JSON.stringify(s);
    const a = answerDialogue(s, c, 'What habits do you have?', 'work');
    const inc = incidentsOf(s, c)[0];
    if (!inc) throw new Error('Missing incident');
    expect(a.intent).toBe('bodily');
    expect(a.memory.fact?.claim).toBe(inc.quirk);
    const b = answerDialogue(s, c, 'Why do you do that?', 'work', a.memory);
    expect(b.memory.thread).toEqual(a.memory.thread);
    expect(b.memory.reply).toContain(`I ${inc.text}`);
    const d = answerDialogue(s, c, 'Who taught you?', 'work', b.memory);
    expect(d.memory.thread).toEqual(a.memory.thread);
    expect(d.memory.fact?.source).toBe('remembered');
    const e = answerDialogue(s, c, 'What would change your mind?', 'work', d.memory);
    expect(e.memory.thread).toEqual(a.memory.thread);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('grounds lesson habit follow-ups without granting insight or skills from factual recollection', () => {
    const a = lessonTurn(s, c.id, 'What quirks do you have?', { ...freshLesson(), active: true, patience: 10 });
    const b = lessonTurn(s, c.id, 'Why?', a.lesson);
    expect(b.lesson.incidentId).toBe(a.lesson.incidentId);
    expect(b.lesson.incidentId).toBe(`incident:${c.id}:0`);
    expect(b.lesson.insight).toBe(0);
    expect(b.lesson.depth).toBe(0);
    expect(b.learned).toBeUndefined();
    expect(b.state).toBe(s);
  });
  it('requires a habit context and does not hijack unrelated weather or work questions', () => {
    expect(bodilyReply(s, c, 'Why do you do that?')).toBeUndefined();
    expect(bodilyReply(s, c, 'Can I join you?')).toBeUndefined();
    expect(bodilyReply(s, c, 'What is the weather?')).toBeUndefined();
    expect(bodilyReply(s, c, 'How do you work?')).toBeUndefined();
    expect(bodilyReply(s, c, 'Why does your work matter?', { id: `incident:${c.id}:0` })).toBeUndefined();
    expect(bodilyClaim('tests any water with a finger before going near it, and owes Pat a debt they never name')).toBe('I test any water with a finger before going near it, and owe Pat a debt I never name');
  });
});