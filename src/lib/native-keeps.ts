// Keeps: the book basin (native-books.ts) made live. Where a form has pull, someone who works with their hands and a place with company may make a RECORD of that content in that medium; housemates learn to read it;
// a text that has a record at its site and a reader present is retold more steadily (less corruption); the record outlasts its makers by the medium's own lasting time. No form with pull, no records: nothing is built for a world that cannot.
// Engine posits (stated): KEEP.P, LEARN, STEADY.
import { hash } from './library';
import type { NativeCivilization } from './native-civilization';
import { bookBasin } from './native-books';
import type { ContentKind, MediumKind } from './native-books';
import { disposition } from './native-temperament';
import { noteAct } from './native-works';
import { LEARNING_PERIOD } from './native-power';

export const KEEP = { on: false, P: 0.08, LEARN: 0.3, STEADY: 0.3 };
export interface Keep { id: string; siteId: string; medium: MediumKind; content: ContentKind; by: string; tick: number; marks: number; /** for a law: the rule it sets down */ rule?: string; readers: Record<string, number>; expires: number }
const u = (seed: number, tag: string, id: string, t: number) => (hash(`${seed}:${tag}:${id}:${t}`) % 100000) / 100000;

export function stepKeeps(w: NativeCivilization, tick: number) {
  if (!KEEP.on) return;
  const seed = w.descent.seed, alive = w.people.filter(p => p.diedAt === undefined), live = new Set(alive.map(p => p.id)), keeps = w.keeps ??= [];
  // Lapse: a record is gone when its medium has worn away.
  for (let i = keeps.length - 1; i >= 0; i--) if (keeps[i]!.expires <= tick) keeps.splice(i, 1);
  // Reading spreads among those who live with a record.
  const bySite = new Map<string, typeof alive>(); for (const p of alive) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const k of keeps) {
    const mates = bySite.get(k.siteId) ?? [], near = mates.filter(p => k.readers[p.id] !== undefined).length / Math.max(1, mates.length);
    if (near > 0) for (const p of mates) if (k.readers[p.id] === undefined && u(seed, 'kread', `${k.id}:${p.id}`, tick) < KEEP.LEARN * near * 0.25) k.readers[p.id] = tick;
  }
  const bb = bookBasin(w); if (!bb.forms.length) return;
  for (const [siteId, mates] of bySite) {
    if (mates.length < 2) continue;
    const rule = (w.followings ?? []).find(g => g.siteId === siteId && g.until === undefined); // a following sets its people to keeping what its leader holds
    for (const f of bb.forms) {
      if (keeps.some(k => k.siteId === siteId && k.medium === f.medium && k.content === f.content)) continue;
      if (f.content !== 'count' && !(w.codex ?? []).some(t => t.kind === f.content && t.siteId === siteId)) continue;
      if (u(seed, 'keep', `${siteId}:${f.medium}:${f.content}`, tick) >= Math.min(0.5, KEEP.P * f.pull * (rule ? 1.5 : 1))) continue;
      const lawText = f.content === 'law' ? (w.codex ?? []).find(t => t.kind === 'law' && t.siteId === siteId && !keeps.some(k => k.content === 'law' && k.rule === t.rule && k.siteId === siteId)) : undefined;
      if (f.content === 'law' && !lawText) continue;
      const author = lawText ? mates.find(p => p.id === lawText.author) : undefined, maker = author ?? mates.reduce((a, p) => disposition(p, 'manipulation') + disposition(p, 'memory') + (p.pursuit === 'keep' ? 1 : 0) > disposition(a, 'manipulation') + disposition(a, 'memory') + (a.pursuit === 'keep' ? 1 : 0) ? p : a, mates[0]!);
      const m = bb.media.find(x => x.kind === f.medium)!, id = `keep:${siteId}:${f.medium}:${f.content}:${tick}`;
      noteAct(maker, 'keep'); keeps.push({ id, siteId, medium: f.medium, content: f.content, by: maker.id, ...(lawText?.rule ? { rule: lawText.rule } : {}), tick, marks: f.items * f.marksPerLine, readers: { [maker.id]: tick, ...(rule && live.has(rule.leader) ? { [rule.leader]: tick } : {}) }, expires: tick + Math.round(m.lasts * LEARNING_PERIOD) });
      w.records.push({ id, parents: [maker.id], step: tick, domain: 'usage', process: 'a record kept', parts: ['hand'] as never[], values: { marks: f.items * f.marksPerLine, pull: f.pull },
        reason: `${maker.name} put the ${f.content === 'count' ? 'count' : f.content + 's of this place'} in ${m.why}: ${f.why}` });
      break;
    }
  }
}
/** Is a text kept at its place, with someone there who can read it? Then its retelling holds steadier. */
export function steadied(w: NativeCivilization, kind: string, siteId: string | undefined, present: (id: string) => boolean): boolean {
  if (!KEEP.on || !siteId) return false;
  return (w.keeps ?? []).some(k => k.siteId === siteId && k.content === kind && Object.keys(k.readers).some(present));
}

/** A law kept at its place, with someone living there who can read it: the rule it names is held by the record and not only by what most people there happen to do. */
export function lawKept(w: NativeCivilization, siteId: string, rule?: string): boolean {
  if (!KEEP.on) return false;
  const live = new Set(w.people.filter(p => p.diedAt === undefined).map(p => p.id));
  return (w.keeps ?? []).some(k => k.siteId === siteId && k.content === 'law' && (!rule || !k.rule || k.rule === rule) && Object.keys(k.readers).some(id => live.has(id)));
}
