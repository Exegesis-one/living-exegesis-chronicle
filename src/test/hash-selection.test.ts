import { afterEach, describe, expect, it, vi } from 'vitest';

const control = vi.hoisted(() => ({ seed: undefined as number | undefined }));
vi.mock('../lib/library', async importOriginal => {
  const original = await importOriginal<typeof import('../lib/library')>();
  return { ...original, hash: (text: string) => control.seed ?? original.hash(text) };
});

import { beginAmnesiac } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { mindOf } from '../lib/mind';
import { anglicize, personName, placeName, skillName } from '../lib/naming';
import { openDispute } from '../lib/dispute';
import { councilRound, openCouncil, PLAYER_MOVES, speakersOf } from '../lib/council';
import { answerDialogue } from '../lib/dialogue';
import { chainFor, worldEvents } from '../lib/events';

const state = beginAmnesiac(rng(7), 120);
const resident = state.characters.find(c => c.communityId && c.questions?.length);
if (!resident) throw new Error('Expected a resident with an open question');
const question = resident.questions?.[0];
if (!question) throw new Error('Expected an open question');
const subject = resident;
const questionId = question.id;
afterEach(() => { control.seed = undefined; });

describe.each([
  { seed: 0x80000001, doubt: 'whether the land can carry as many of us as are coming', question: 'whether a law nobody remembers making still binds us', male: 'ric', female: 'elle', surname: 'croft', suffix: 'fell', epithet: 'The Silent Shelf', skill: 'reading' },
  { seed: 0xffffffff, doubt: 'whether the custom protects us or only comforts us', question: 'why the hardest work is always paid least', male: 'mond', female: 'ys', surname: 'well', suffix: 'scar', epithet: 'The Broken Stair', skill: 'bargaining' },
])('unsigned hash $seed', row => {
  it('retains actual doubts, questions and interpretations', () => {
    control.seed = row.seed;
    const mind = mindOf(state, subject);
    expect(mind.doubts).toContain(row.doubt);
    expect(mind.questions).toEqual([row.question]);
    for (const memory of mind.memories) expect(memory.interpretation).toEqual(expect.any(String));
  });

  it('selects personal-name endings rather than emergency suffixes', () => {
    control.seed = row.seed;
    const text = 'fire water';
    const male = personName(text), female = personName(text, 0, true);
    const stem = anglicize(male.foreign).replace(/[aeiouy]$/, '');
    expect(male.name.split(' ')[0]?.toLowerCase()).toBe(stem + row.male);
    expect(female.name.split(' ')[0]?.toLowerCase()).toBe(stem + row.female);
    expect(male.name.split(' ')[1]).toMatch(new RegExp(`${row.surname}$`));
    // The secondary tongue uses the same unsigned selection, rather than Spanish fallback.
    const secondTongue = ['Gaelic', 'Japanese', 'Hindi', 'Spanish'][(row.seed + 1 + (row.seed >>> 4) % 3) % 4];
    expect(male.origin).toContain(`"water" in ${secondTongue}`);
    expect(personName(text, 0, false, 0).name).not.toContain('undefined');
  });

  it('keeps mountain names and epithets in their terrain vocabulary', () => {
    control.seed = row.seed;
    const place = placeName('stone mountains towering ancient golden starlight');
    expect(place.terrain).toBe('mountain');
    expect(place.name).toMatch(new RegExp(`${row.suffix}$`));
    expect(place.epithet).toBe(row.epithet);
  });

  it('selects the expected skill form with a passage word', () => {
    control.seed = row.seed;
    const words = ['stone', 'water', 'flame'];
    const root = words[row.seed % words.length] ?? '';
    const capital = root.charAt(0).toUpperCase() + root.slice(1);
    expect(skillName(words.join(' '))).toBe(row.skill === 'reading' ? `${capital}-Reading` : `Bargaining over ${capital}`);
  });

  it('answers visits and completes every council participant turn', () => {
    control.seed = row.seed;
    const dispute = openDispute(state, subject.id, questionId);
    if (!dispute) throw new Error('Expected the dispute to open');
    let council = openCouncil(dispute);
    for (const said of ['Why does this matter to you?', 'What do you doubt?', 'What would you like to ask?']) {
      const visit = answerDialogue(state, subject, said, 'The local dispute.');
      expect(visit.body.length).toBeGreaterThan(0);
      expect(visit.body).not.toContain('undefined');
      council = councilRound(state, dispute, council, 'ask', said);
      expect(council.log.filter(l => l.round === council.round).map(l => l.speakerId)).toEqual(['player', ...speakersOf(dispute)]);
    }
    for (const { move } of PLAYER_MOVES) {
      council = councilRound(state, dispute, council, move);
      expect(council.log.filter(l => l.round === council.round)).toHaveLength(1 + speakersOf(dispute).length);
    }
  });
});

it('also normalizes signed external event seeds before selecting a lesson', () => {
  const events = worldEvents('high-bit-regression');
  for (const seed of [-1, -2147483647, 0x80000001, 0xffffffff]) {
    const chain = chainFor(events, 70, 60, 'hume', seed);
    expect(chain?.lesson).toEqual(expect.any(String));
    expect(chain?.lesson.length).toBeGreaterThan(0);
  }
});