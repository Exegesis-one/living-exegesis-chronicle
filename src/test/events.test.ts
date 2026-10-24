import { describe, expect, it } from 'vitest';
import { chainFor, distanceTo, eventsAbout, recallEvent, worldEvents } from '../lib/events';
import { beginAmnesiac } from '../lib/amnesiac';
import { biographyOf } from '../lib/biography';

describe('world event ledger', () => {
  const events = worldEvents('p1|p2|p3', 60);

  it('spans two generations and is deterministic', () => {
    expect(events.length).toBeGreaterThan(10);
    expect(events[0]!.kind).toBe('founding');
    expect(events.at(-1)!.year).toBeGreaterThan(40);
    expect(worldEvents('p1|p2|p3', 60)).toEqual(events);
  });

  it('every event carries a citation', () => {
    for (const e of events) { expect(e.citation.cite).toBeTruthy(); expect(e.text.length).toBeGreaterThan(10); }
  });

  it('distances separate witnesses from grandchildren', () => {
    expect(distanceTo(5, 70, 60)).toBe('witnessed');
    expect(distanceTo(30, 14, 60)).toBe('heard');
    expect(distanceTo(2, 30, 60)).toBe('ancestral');
    expect(distanceTo(55, 12, 60)).toBe('childhood');
  });

  it('a chain links belief to a dated event', () => {
    const chain = chainFor(events, 50, 60, 'hume', 7);
    expect(chain).toBeTruthy();
    expect(chain!.memory).toContain(chain!.event.year >= 0 ? '' : 'never');
    expect(chain!.lesson.length).toBeGreaterThan(10);
  });

  it('the same event is remembered differently by different ages', () => {
    const e = events.find(x => x.year === 20) ?? events[3]!;
    const elder = recallEvent(e, 70, 60, 'kant', 1);
    const youth = recallEvent(e, 15, 60, 'kant', 1);
    expect(elder.distance).not.toBe(youth.distance);
    expect(elder.text).not.toBe(youth.text);
  });

  it('eventsAbout falls back to disputes and rulings', () => {
    expect(eventsAbout(events, ['water']).length).toBeGreaterThan(0);
    expect(eventsAbout(events, ['faith']).length).toBeGreaterThan(0);
  });
});

describe('biography derived from the ledger', () => {
  const s = beginAmnesiac(() => 0.42, 120);
  const resident = s.characters.find(c => c.id.startsWith('resident'))!;

  it('a resident’s belief is caused by an event they can cite', () => {
    const b = biographyOf(s, resident);
    expect(b.belief.length).toBeGreaterThan(5);
    expect(b.because.length).toBeGreaterThan(20);
    expect(b.archive.length).toBeGreaterThan(2);
  });

  it('the archive is dated and ordered', () => {
    const b = biographyOf(s, resident);
    for (let i = 1; i < b.archive.length; i++) expect(b.archive[i]!.year).toBeGreaterThanOrEqual(b.archive[i - 1]!.year);
  });
});
