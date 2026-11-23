import { describe, it, expect } from 'vitest';
import { CHOICE, CUES } from './native-choice';
describe('choice', () => { it('is off by default and has five cues', () => { expect(CHOICE.on).toBe(false); expect(CUES.length).toBe(5); }); });
