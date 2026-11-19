// What a people could keep outside their heads, and which of it they would come to. A book-like thing is not given to a world; it is the meeting of three things the world already has:
//  - a MEDIUM that can be made with the people's own hands and ways (a pigment, a cut notch, a knotted fibre), READ by a channel their bodies carry (pigment by sight; notches and knots by touch), and that LASTS
//    longer than what they would put on it, which the world's own decay regime sets (dissipation rate);
//  - a MARK stock their grip can make (as many strokes as they have fingers on a hand, so a mark is a count of digits, and a longer text is a string of marks);
//  - CONTENT that is at risk of being lost and worth keeping, read from the texts they actually hold (native-codex.ts): how many lines, how long handed down, how much dropped or mended in the retelling.
// A form is a medium holding a kind of content; its pull is how much of that content is at risk, how well the medium outlasts it, and what the marks cost to make. The basin of book-like things is the set of forms
// with a pull; the world's own is the strongest. A world with no medium that is made, read and outlasts anything has no basin, and nothing is built for it. Read-time, nothing saved, no random draws.
// Engine posits (stated): the capacities and lasting times per medium, the weighting of the pull.
import type { NativeCivilization } from './native-civilization';
import { carryingOf } from './signal-channels';
import { LEARNING_PERIOD } from './native-power';
import { bodyPlanOf } from './native-bodyplan';
import type { TextKind } from './native-codex';

export type MediumKind = 'pigment' | 'notch' | 'knot';
export interface Medium { kind: MediumKind; readBy: 'sight' | 'touch'; /** How many generations a mark lasts here. */ lasts: number; /** How many marks one item holds. */ capacity: number; why: string }
const LASTS: Record<string, [number, number, number]> = { 'rapid-weathering': [1, 6, 2], 'mineralizing-preservation': [40, 200, 30], 'glass-static': [500, 1000, 300] }; // [pigment, notch, knot], generations
const CAP: Record<MediumKind, number> = { pigment: 60, notch: 24, knot: 12 };
export function mediaOf(w: NativeCivilization, potential = false): Medium[] {
  const d = w.descent, b = d.body; if (!b) return [];
  const ways = new Set(potential ? ['paint', 'cut', 'wear'] : (w.ways ?? []).map(x => x.kind as string)), car = carryingOf(d.pav), touch = b.channels.includes('touch'), L = LASTS[d.pav.dissipationRate] ?? [1, 6, 2], out: Medium[] = [];
  if (ways.has('paint') && car.sight) out.push({ kind: 'pigment', readBy: 'sight', lasts: L[0], capacity: CAP.pigment, why: 'a pigment they make, read by light' });
  if (ways.has('cut') && touch) out.push({ kind: 'notch', readBy: 'touch', lasts: L[1], capacity: CAP.notch, why: 'a cut they make, read by touch' });
  if (ways.has('wear') && touch) out.push({ kind: 'knot', readBy: 'touch', lasts: L[2], capacity: CAP.knot, why: 'a fibre they work, knotted, read by touch' });
  return out;
}
export type ContentKind = 'count' | TextKind;
export interface Content { kind: ContentKind; items: number; lines: number; /** How much it is performed and taught: what the people turn to it for. */ use: number; /** 0..1: how much of it is lost or mended in the retelling, and how long it has been handed down (in generations). */ risk: number; span: number }
export function contentsOf(w: NativeCivilization): Content[] {
  const out: Content[] = [], cx = w.codex ?? [], gen = Math.max(1, LEARNING_PERIOD), by = new Map<TextKind, CodexAgg>();
  for (const t of cx) { const a = by.get(t.kind) ?? { items: 0, lines: 0, use: 0, lost: 0, first: t.tick }; a.items++; a.lines += t.kind === 'law' ? 1 : t.lines.length; a.use += t.performed + t.taught; a.lost += (t.rev?.dropped ?? 0) + (t.rev?.mend ?? 0) + (t.disputed ?? 0) + (t.kind === 'law' && (w.rules ?? []).some(x => x.move === t.rule && x.siteId === t.siteId && x.until) ? 1 : 0); a.first = Math.min(a.first, t.tick); by.set(t.kind, a); }
  for (const [kind, a] of by) out.push({ kind, items: a.items, lines: a.lines, use: a.use, risk: Math.min(1, a.lost / Math.max(1, a.lines)), span: (w.ticks - a.first) / gen });
  if (w.counting?.tally) out.push({ kind: 'count', items: Object.keys(w.counting.words).length, lines: Object.keys(w.counting.words).length, use: Object.keys(w.counting.tally.holders).length * 20, risk: 0.3, span: (w.ticks - w.counting.tally.since) / gen });
  return out;
}
interface CodexAgg { items: number; lines: number; use: number; lost: number; first: number }
export interface Form { medium: MediumKind; content: ContentKind; pull: number; items: number; marksPerLine: number; why: string }
export interface BookBasin { media: Medium[]; strokes: number; contents: Content[]; forms: Form[]; own?: Form | undefined; bookLike: Form[] }
export function bookBasin(w: NativeCivilization): BookBasin {
  const media = mediaOf(w), contents = contentsOf(w), plan = w.descent.body ? bodyPlanOf(w, w.descent.body.ancestorId) : undefined, strokes = Math.max(1, (plan?.fingers ?? 1) + 1), forms: Form[] = [];
  for (const m of media) for (const c of contents) {
    // Marks to hold a line: a line names things (several words), each a short string of marks drawn from the stroke stock; a count takes one mark per unit.
    const marksPerLine = c.kind === 'count' ? 1 : Math.max(2, Math.ceil(3 * Math.log(Math.max(2, c.lines / Math.max(1, c.items))) / Math.log(strokes + 1)) + 2), items = Math.ceil(c.lines * marksPerLine / m.capacity);
    const outlasts = Math.min(1, m.lasts / Math.max(1, c.span)), pull = (0.2 + c.risk) * Math.log1p(c.lines) * Math.log1p(c.use) / 6 * outlasts / (1 + 0.15 * Math.log1p(items * marksPerLine));
    if (pull > 0.05) forms.push({ medium: m.kind, content: c.kind, pull, items, marksPerLine, why: `${m.why}; ${c.kind} (${c.lines} lines, used ${c.use} times, ${(c.risk * 100).toFixed(0)}% lost or mended in the retelling, handed down ${c.span.toFixed(0)} generations) held by it, ${outlasts >= 1 ? 'outlasting' : 'only ' + (outlasts * 100).toFixed(0) + '% outlasting'} what it holds` });
  }
  forms.sort((a, b) => b.pull - a.pull);
  return { media, strokes, contents, forms, own: forms[0], bookLike: forms.filter(f => f.content !== 'count') };
}
