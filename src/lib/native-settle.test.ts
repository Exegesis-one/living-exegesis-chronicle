import { describe, it, expect } from 'vitest';
import { SETTLE } from './native-settle';
describe('settle', () => { it('is off by default', () => { expect(SETTLE.on).toBe(false); }); });
