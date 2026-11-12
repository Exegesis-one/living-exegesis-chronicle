import { describe, it, expect } from 'vitest';
import { WITNESSES, CLAIMS, ask, confront, termOf, claimsIn } from './interrogation';

describe('blind interrogation', () => {
  it('every carryable claim is actually spoken by its witness', () => {
    for (const c of CLAIMS) expect(ask(c.by, c.term)).toContain(c.quote);
  });
  it('unknown terms return bounded ignorance, not lore', () => {
    expect(ask('bran', 'tablet')).toBe(WITNESSES.bran.unknown);
  });
  it('confronting a witness with their own claim is acknowledged', () => {
    expect(confront('reeve', 'reeve-five')).toBe('I said that, aye.');
  });
  it('words map to terms case-insensitively with punctuation', () => {
    expect(termOf('Bran,')).toBe('bran');
    expect(termOf("brother's")).toBe('brother');
    expect(claimsIn('elder', 'brother')[0]?.id).toBe('elder-brother');
  });
});
