import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from './amnesiac';
import { communityStratigraphy, sampleForLabel } from './cultural-archaeology';

const rng = (n: number) => () => ((n = (n * 1103515245 + 12345) >>> 0) / 2 ** 32);
const s = beginAmnesiac(rng(7));
const g = s.world!.communities[0]!;
const st = communityStratigraphy(s, g);

describe('cultural archaeology', () => {
  it('every surviving form bottoms out in its question and cited ledger events', () => {
    for (const x of st.samples) {
      expect(x.strata[x.strata.length - 1]!.stage).toBe('question');
      expect(x.anchors.length).toBeGreaterThan(0);
    }
  });
  it('a surface label resolves back to its own sample', () => {
    const x = st.samples.find(x => x.strata.length > 1);
    if (!x) return;
    expect(sampleForLabel(st, x.strata[0]!.label)?.seedId).toBe(x.seedId);
  });
  it('fever never surfaces as a watcher or office', () => {
    for (const x of st.samples.filter(x => x.seedId.endsWith(':fever'))) expect(x.strata.some(n => n.stage === 'observer' || n.stage === 'institution')).toBe(false);
  });
});
