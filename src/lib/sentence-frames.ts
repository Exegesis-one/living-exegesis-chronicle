// Stage 4: learned wording. Clause frames are counted from the actual public-domain books, so each
// heritage leans on the joints its own book uses; civic argument success then tilts a speaker toward
// the frames that suit the reason forms that won for them. Frames only join a claim to its ground,
// so the wording varies while the meaning (claim because ground) never changes. Pure; nothing saved.
import { hash } from './library';
import corpus from './corpus/books.json';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { heritageOf } from './corpus-reasoning';
import type { ReasonForm } from './civic-learning';

export type FrameId = 'for' | 'since' | 'therefore' | 'because' | 'notbut' | 'seeing' | 'plain';
interface Frame { id: FrameId; cue: RegExp; suits: ReasonForm[]; render: (claim: string, ground: string) => string }
const lc = (t: string) => /^I\b/.test(t) ? t : t.replace(/^([A-Z])(?![A-Z])/, x => x.toLowerCase());
const uc = (t: string) => t.replace(/^./, x => x.toUpperCase());
const bare = (t: string) => t.trim().replace(/[.!?]+$/, '');

export const FRAMES: Frame[] = [
  { id: 'for', cue: /[,;] for (?!the first|ever)/gi, suits: ['evidence'], render: (c, g) => `${uc(bare(c))}, for ${lc(bare(g))}.` },
  { id: 'since', cue: /\b(since|forasmuch as|for as much as|inasmuch as)\b/gi, suits: ['analogy', 'ask'], render: (c, g) => `Since ${lc(bare(g))}, ${lc(bare(c))}.` },
  { id: 'therefore', cue: /\b(therefore|wherefore|hence|thus)\b/gi, suits: ['evidence', 'force'], render: (c, g) => `${uc(bare(g))}; therefore ${lc(bare(c))}.` },
  { id: 'because', cue: /\bbecause\b/gi, suits: ['repair', 'ask'], render: (c, g) => `${uc(bare(c))}, because ${lc(bare(g))}.` },
  { id: 'notbut', cue: /\bnot (?:that|because)\b[^.]{3,80}\bbut\b/gi, suits: ['repair', 'deceive'], render: (c, g) => `${uc(bare(c))}. You need not take my word for it: ${lc(bare(g))}.` },
  { id: 'seeing', cue: /\bseeing (?:that|how)\b/gi, suits: ['analogy'], render: (c, g) => `Seeing that ${lc(bare(g))}, ${lc(bare(c))}.` },
  { id: 'plain', cue: /^$/g, suits: ['force', 'deceive'], render: (c, g) => `${uc(bare(c))}. ${uc(bare(g))}.` },
];

const bookCounts = new Map<number, Record<FrameId, number>>();
/** How often each joint occurs in one book (cached; counted from the bundled text). */
export function frameCounts(book: number): Record<FrameId, number> {
  const hit = bookCounts.get(book); if (hit) return hit;
  const text = ((corpus as { paragraphs: string[] }[])[book]?.paragraphs ?? []).join(' ');
  const out = Object.fromEntries(FRAMES.map(f => [f.id, f.id === 'plain' ? 2 : (text.match(f.cue) ?? []).length])) as Record<FrameId, number>;
  bookCounts.set(book, out);
  return out;
}

/** Speaker's frame weights: their book's usage, raised by the reason forms that won them arguments. */
export function frameWeights(s: AmnesiacState, c: CharacterCard): Record<FrameId, number> {
  const counts = frameCounts(heritageOf(c).book);
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  const prof = s.world?.civic?.profiles?.[c.id];
  const forms = prof?.forms; const top = forms ? Math.max(1, ...Object.values(forms)) : 1;
  const winRate = prof && prof.exchanges ? prof.wins / prof.exchanges : 0;
  return Object.fromEntries(FRAMES.map(f => {
    const learned = forms ? Math.max(...f.suits.map(x => (forms[x] ?? 0) / top)) : 0;
    return [f.id, 0.05 + counts[f.id] / total + learned * (0.3 + winRate)];
  })) as Record<FrameId, number>;
}

/** Pour a claim and its ground into one of the speaker's frames, avoiding frames used recently. */
export function framed(s: AmnesiacState, c: CharacterCard, claim: string, ground: string, seed: string, recent: string[] = []): { text: string; frame: FrameId } {
  const w = frameWeights(s, c);
  const used = new Set(recent.flatMap(r => FRAMES.filter(f => f.id !== 'plain' && f.render('x', 'y').split(/x|y/).filter(p => p.trim().length > 2).every(p => r.toLowerCase().includes(p.trim().toLowerCase()))).map(f => f.id)));
  const pool = FRAMES.filter(f => !used.has(f.id));
  const sum = pool.reduce((a, f) => a + w[f.id], 0);
  let r = ((hash(seed) >>> 0) % 10000) / 10000 * sum;
  const pick = pool.find(f => (r -= w[f.id]) <= 0) ?? pool[0] ?? FRAMES.at(-1)!;
  return { text: pick.render(claim, ground), frame: pick.id };
}
