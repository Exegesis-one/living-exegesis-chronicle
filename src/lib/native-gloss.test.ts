import { describe, it, expect } from 'vitest';
import { glossText, glossForm } from './native-gloss';
describe('native gloss', () => {
  it('turns a run of sign units into one readable word, deterministically', () => {
    const a = glossText('flat@space spread@space flat@space at home');
    expect(a).not.toContain('@');
    expect(a.split(' ')).toHaveLength(3);
    expect(a).toBe(glossText('flat@space spread@space flat@space at home'));
  });
  it('different forms read differently', () => {
    expect(glossForm(['flat@space', 'point@head'])).not.toBe(glossForm(['fist@chest', 'point@head']));
  });
  it('leaves ordinary words alone', () => { expect(glossText('We used it.')).toBe('We used it.'); });
});
