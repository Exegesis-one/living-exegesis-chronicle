import { describe, expect, it } from 'vitest';
import { cohereResponse } from '../lib/coherence';

describe('conservative offline coherence pass', () => {
  it('removes duplicated assembly words and punctuation seams', () => {
    expect(cohereResponse('I I remember the the storm . In year year 3..')).toBe('I remember the storm. In year 3.');
    expect(cohereResponse('I remembers that that winter. i was there?.')).toBe('I remember that winter. I was there?');
  });
  it('preserves dialect, uncertainty, repetition for emphasis and proper names', () => {
    const rough = "Aye, I ain't sure. Very very cold it was; Conigan saw nowt. I only heard it.";
    expect(cohereResponse(rough)).toBe(rough);
  });
  it('never rewrites embedded player words or source quotations', () => {
    const quote = '“In year year 3 i I saw the the shore..”';
    expect(cohereResponse(`I I heard ${quote} in the the account.`)).toBe(`I heard ${quote} in the account.`);
    expect(cohereResponse('The account says "the the storm..".')).toBe('The account says "the the storm..".');
  });
  it('does not add facts or change citations and is idempotent', () => {
    const source = "I I heard of it; not saw it. Webster's (1913), “awl”; book 3, folio 9, year year 12.";
    const once = cohereResponse(source);
    expect(once).toContain('not saw it');
    expect(once).toContain("Webster's (1913), “awl”; book 3, folio 9, year 12");
    expect(cohereResponse(once)).toBe(once);
  });
});