import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Directionality guardrail: no substrate file may read a closed, hand-authored
 * finished-noun catalog that exists only because a higher layer wrote it.
 * Shared state types are allowed; this checks only the named surface catalogs.
 * It does NOT catch new invented categories inside substrate logic — those
 * still need review.
 */
const LIB = join(__dirname, '..', 'lib');
const file = (name: string) => readFileSync(join(LIB, name), 'utf8');

const SUBSTRATE_FILES = ['naming.ts', 'hydrology.ts', 'ecology.ts', 'species.ts', 'living-natural-history.ts', 'materials-science.ts'];

const FORBIDDEN_SURFACE_SYMBOLS = ['NICHES', 'LANDSCAPE_NICHES', 'SPECIATED_NICHES', 'TRADE_BRANCHES', 'OCCUPATION_TIERS'];

describe('substrate never reaches into a surface-authored inventory', () => {
  for (const f of SUBSTRATE_FILES) {
    for (const symbol of FORBIDDEN_SURFACE_SYMBOLS) {
      it(`${f} does not reference ${symbol}`, () => {
        expect(new RegExp(`\\b${symbol}\\b`).test(file(f))).toBe(false);
      });
    }
  }
});
