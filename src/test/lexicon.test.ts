import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { articleOf, associations, bridge, installLexicon, lexiconSize, meaningOf } from '@/lib/lexicon';
import { awaken, beginAmnesiac } from '@/lib/amnesiac';
import { knowledgeReply, associateLine } from '@/lib/open-sentence';

const read = (f: string) => JSON.parse(readFileSync(`public/lexicon/${f}.json`, 'utf8'));
beforeAll(() => installLexicon({ letters: Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map(l => [l, read(l)])), usage: read('usage'), britannica: read('britannica'), web: read('web') }));
const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };

describe('word web', () => {
  it('ranks enriched usage links above dictionary links', () => {
    const a = associations('sea', { books: [] });
    const top = a.find(x => x.via === 'usage'), def = a.find(x => x.via === 'definition');
    expect(top && def && top.weight > def.weight).toBe(true);
  });
  it('walks up to 8 hops by default', () => {
    expect(bridge('zzzz', new Set(['horse']))).toBeUndefined();
    expect(bridge('whale', new Set(['dismount']))?.length ?? 0).toBeGreaterThan(1);
  });
  it('holds the full dictionary, not the excerpt', () => {
    expect(lexiconSize()).toBeGreaterThan(80000);
    expect(meaningOf('flowers')?.gloss).toMatch(/blossom/);
    expect(meaningOf('horse')?.links).toContain('quadruped');
  });
  it('links words through definitions, book usage and lenses', () => {
    const a = associations('sea');
    expect(a.some(x => x.via === 'definition')).toBe(true);
    expect(a.some(x => x.via === 'book')).toBe(true);
    const whale = associations('sea', { books: ['2'] }).map(x => x.word);
    expect(whale).toContain('whale');
  });
  it('bridges an unfamiliar word to known ground', () => {
    const path = bridge('army', new Set(['horse', 'soldier', 'war']));
    expect(path?.[0]).toBe('army');
    expect(path!.length).toBeLessThanOrEqual(4);
  });
  it('encyclopedia knowledge is gated by who would know it', () => {
    expect(articleOf('horse')?.cite).toMatch(/Britannica/);
    const s = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7), 60), 'Crard', 'n', 'm');
    const c = s.characters.filter(x => x.communityId)[0]!;
    const r = knowledgeReply(s, c, 'iron', 'the work', 'x');
    expect(r).toBeTruthy();
    expect(associateLine(s, c, 'flowers', 'the work', 'y') ?? '').not.toMatch(/bloom or blossom of a plant/);
  });
});
