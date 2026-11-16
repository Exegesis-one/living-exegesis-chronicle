// A codex: language held outside any one head. A speaker who has been understood gathers what she said into a
// fixed text (a song of repeated lines, a myth about things not present, or, if she turns on her own speech, a
// manual of the habits she keeps) and performs it to listeners and to children at the site. Whoever hears a text
// can take from it what it carries: words they lost or never had, worn compounds, and a push toward the order the
// text keeps, which a manual gives more weight than a song. Texts are copied by performing them, and a copy by
// someone other than the author sometimes slips. Nothing is assigned: each text is a sample of what its author
// really said and had understood, so the codex is the community's language in compressed form (a few lines per
// class, not every utterance) and a child expressed from it lands near the convention without having heard it.
// A text is a PLOT, not a recording: the episodes (who does what to whom, in which order) are kept, and the wording is
// expressed by whoever tells it from the words, compounds and markers she herself holds, so a story told in two mouths
// is worded two ways, and a teller who has lost a word has a hole in it. A held text is a chunk in the holder's memory
// (native-memory.ts): it costs one slot per episode until rehearsed, then runs of episodes consolidate, so a story can be
// far longer than a person's span while the chunks it takes stay few.
// Rates are bounded engine hypotheses (cf. Kirby's iterated learning, Boyd and Richerson on teaching); draws come
// from their own stream, so adding this changes nothing in the contact history it listens to.
import { hash, rng } from './library';
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { lensOf } from './native-inner';
import { touch, link, SAL_FIRST, recallText, textRef, memoryUse, textCost, activation, makeRoom } from './native-memory';
import { holds, learnSkill, skillRef, shareSkill, type AccessKind } from './native-ecology';
import { settle, formRules, composeLaw, hearLaw } from './native-argument';
import { COMPOUND_AT, MARKER_AT, OVERHEAR, learnOrder, orderHabit, juvenile, keyOf } from './native-grammar';

/** Engineering safety ceilings only (storage and run time); the real limit on a story is the teller's memory, below. */
export const ELABORATE = 0.12, MAX_LINES = 400;
/** Switch for experiments: with `lore` off nobody tells how a practice is done. */
export const flags = { lore: true };
export const LORE_COMPOSE = 0.03, LORE_LEARN = 0.5, LORE_RELEARN = 0.3;
export const TALK_CHANCE = 0.15, YOUNG_BOOST = 3, COMMENT_CHANCE = 0.25;
export const COMPOSE_CHANCE = 0.04, PERFORM_CHANCE = 0.08, TEXT_LINES = 4, TEXT_CAP = 6000, CORRUPT = 0.06, SAL_TEXT = 0.4, SAL_RECITED = 0.1;
/** How hard a hearing of each kind pushes the hearer's order habit; a manual says it outright. */
export const TEXT_RATE = { song: 0.3, myth: 0.2, manual: 0.6, law: 0, lore: 0 } as const;
export type TextKind = keyof typeof TEXT_RATE;

/** One episode of a plot. No wording is kept: `compound` and `marked` say the author's line was worn into one word or carried a marker. */
export interface CodexLine { agent: string; patient: string; order: 'agent-first' | 'agent-second'; class: string; compound: boolean; marked: boolean; pk: string; contactId: string }
export interface CodexText { id: string; kind: TextKind; author: string; tick: number; siteId?: string; lines: CodexLine[]; parentId?: string; performed: number; taught: number; disputed?: number; rule?: string; elab?: true; wove?: string; skill?: AccessKind }
/** How one person holds one episode differently from the text: forgot it, say it the other way round, or heard the wording wrong. */
export interface LineDev { x?: true; o?: CodexLine['order']; m?: true }
/** What a person has heard of each kind (a hearing in childhood counts double), the words they got only from texts, and times they met someone who read a text differently. Read by lensOf. */
export interface Canon { song: number; myth: number; manual: number; words: number; disputes: number; wins?: number; law?: number }

/** A text id unique within the tick (one person can set down, copy and comment in one contact). */
export const textId = (w: NativeCivilization, who: string) => {
  const cx = w.codex ?? [], base = `text:${w.ticks}:${who}`; let id = base;
  for (let n = 1, i = cx.length - 1; i >= 0 && cx[i]!.tick === w.ticks; i--) if (cx[i]!.id === id) { id = `${base}:${++n}`; i = cx.length; }
  return id;
};
const lineOf = (w: NativeCivilization, a: NativePerson, kinds: Map<string, string>, u: NonNullable<NativeCivilization['utterances']>[number]): CodexLine | undefined => {
  if (!a.known[u.agent] || !a.known[u.patient]) return;
  return { agent: u.agent, patient: u.patient, order: u.order, class: u.class, compound: u.compound, marked: !!u.marked, pk: kinds.get(u.patient) ?? 'thing', contactId: u.contactId };
};

/** Gather what a person has said and been understood saying into a text, or nothing if she has too little. */
function compose(w: NativeCivilization, a: NativePerson, kinds: Map<string, string>, r: () => number): CodexText | undefined {
  const lens = lensOf(w, a), us = w.utterances ?? [], mine: typeof us = [];
  for (let i = us.length - 1; i >= 0 && mine.length < 120; i--) { const u = us[i]!; if (u.actor === a.id && u.success && !u.elided) mine.push(u); }
  const plain = mine.filter(u => !u.displaced), absent = mine.filter(u => u.displaced);
  // A manual: one exemplar for each class she keeps firmly, said by someone who turns on her own speech.
  const firm = [...new Set(plain.map(u => u.class))].filter(c => Math.abs(orderHabit(a, c)) >= 0.4);
  let kind: TextKind, picks: typeof us;
  if (lens.reflexivity >= 0.35 && firm.length >= 2) { kind = 'manual'; picks = firm.slice(0, TEXT_LINES).map(c => plain.find(u => u.class === c)!); }
  else if (absent.length >= 2 && r() < 0.5) { kind = 'myth'; picks = absent.slice(0, TEXT_LINES); }
  else if (plain.length >= 3) { kind = 'song'; picks = plain.slice(0, TEXT_LINES); }
  else return;
  const lines = picks.map(u => lineOf(w, a, kinds, u)).filter((x): x is CodexLine => !!x); if (lines.length < 2) return;
  // She revises what she has already set down (elaboration does that) rather than setting down another of the same kind.
  if ((a.texts ?? []).some(id => (w.codex ?? []).some(t => t.id === id && t.author === a.id && t.kind === kind))) return;
  const sig = lines.map(l => l.contactId).join('|');
  if ((w.codex ?? []).some(t => t.author === a.id && t.lines.map(l => l.contactId).join('|') === sig)) return;
  return { id: textId(w, a.id), kind, author: a.id, tick: w.ticks, ...(a.siteId ? { siteId: a.siteId } : {}), lines, performed: 0, taught: 0 };
}

/** A copy made in performing: someone other than the author may say an episode the other way round, or swap two episodes (the plot is scrambled a little). */
function slip(w: NativeCivilization, t: CodexText, performer: NativePerson, r: () => number): CodexText {
  if (t.kind === 'law' || t.kind === 'lore' || !t.lines.length || performer.id === t.author || (w.codex?.length ?? 0) >= TEXT_CAP || r() >= CORRUPT) return t;
  const lines = t.lines.map(l => ({ ...l })), i = Math.floor(r() * lines.length);
  if (lines.length > 1 && r() < 0.5) { const j = (i + 1) % lines.length; [lines[i], lines[j]] = [lines[j]!, lines[i]!]; } else lines[i]!.order = lines[i]!.order === 'agent-first' ? 'agent-second' : 'agent-first';
  const v: CodexText = { id: textId(w, performer.id), kind: t.kind, author: performer.id, tick: w.ticks, ...(t.siteId ? { siteId: t.siteId } : {}), lines, parentId: t.id, performed: 0, taught: 0 };
  (w.codex ??= []).push(v); return v;
}

export const sameDev = (l: CodexLine, a?: LineDev, b?: LineDev) => !!a?.x === !!b?.x && (a?.o ?? l.order) === (b?.o ?? l.order) && !!a?.m === !!b?.m;
export const canonOf = (p: NativePerson): Canon => (p.canon ??= { song: 0, myth: 0, manual: 0, words: 0, disputes: 0 });
export const readingOf = (p: NativePerson, id: string): Record<number, LineDev> => ((p.reading ??= {})[id] ??= {});

/** A person's copy of a text is replaced by a later version of it: she now holds (and will tell) the new one. */
function replaceHeld(w: NativeCivilization, p: NativePerson, oldId: string, newId: string) {
  p.texts = [...new Set((p.texts ?? []).map(id => id === oldId ? newId : id))];
  if (p.reading) delete p.reading[oldId]; if (p.mem) delete p.mem.t[textRef(oldId)];
  touch(w, p, textRef(newId), SAL_TEXT);
}
/** The texts this one grew from, nearest first. */
const ancestorsOf = (byId: Map<string, CodexText>, t: CodexText) => { const out: string[] = []; for (let x: CodexText | undefined = t; x?.parentId && out.length < 40; x = byId.get(x.parentId)) out.push(x.parentId); return out; };

/** Performing can embellish: the performer weaves in lines from another text she holds, or adds one she herself said and was understood saying. Stories grow this way, as far as the teller's memory carries them. */
function elaborate(w: NativeCivilization, performer: NativePerson, t: CodexText, kinds: Map<string, string>, r: () => number): CodexText {
  if (t.kind === 'law' || t.kind === 'lore' || t.lines.length >= MAX_LINES || (w.codex?.length ?? 0) >= TEXT_CAP) return t;
  // She can only carry a story on if there is room for it in her memory: what limits it is the chunks it takes, not its length.
  const lens = lensOf(w, performer), { used, cap } = memoryUse(w, performer);
  if (r() >= ELABORATE * (0.5 + lens.openness) * (0.5 + lens.reflexivity) * Math.max(0.25, (cap - used) / cap)) return t;
  if (used >= cap && !makeRoom(w, performer, 1, t.id)) return t; // a teller will let go of the weakest thing she holds to carry a story on
  const have = new Set(t.lines.map(l => l.contactId)), byId = new Map((w.codex ?? []).map(x => [x.id, x]));
  const other = (performer.texts ?? []).map(id => byId.get(id)).find(x => x && x.id !== t.id && x.kind !== 'law' && x.lines.some(l => !have.has(l.contactId)));
  let extra: CodexLine[] = [], wove: string | undefined;
  if (other && r() < 0.5) { extra = other.lines.filter(l => !have.has(l.contactId)).slice(0, MAX_LINES - t.lines.length); wove = other.id; }
  else { const us = w.utterances ?? []; for (let i = us.length - 1, seen = 0; i >= 0 && seen < 80; i--, seen++) { const u = us[i]!; if (u.actor !== performer.id || !u.success || u.elided || have.has(u.contactId)) continue; const l = lineOf(w, performer, kinds, u); if (l) { extra = [l]; break; } } }
  if (!extra.length) return t;
  const v: CodexText = { id: textId(w, performer.id), kind: t.kind, author: performer.id, tick: w.ticks, ...(t.siteId ? { siteId: t.siteId } : {}), lines: [...t.lines, ...extra], parentId: t.id, performed: 0, taught: 0, elab: true, ...(wove ? { wove } : {}) };
  (w.codex ??= []).push(v);
  w.records.push({ id: v.id, parents: [performer.id, t.id, ...(wove ? [wove] : [])], step: w.ticks, domain: 'usage', process: wove ? `two ${t.kind}s woven into a longer one` : `a ${t.kind} told again with a line added`,
    parts: ['template', 'tether'], values: { lines: v.lines.length }, reason: 'A teller who knows more than the text she performs puts it in, so the story grows with each telling and its tellers.' });
  return v;
}

/** First hearing: the lens decides what is kept. A poor memory drops lines, poor hearing mishears a unit, and a sceptic whose own habit runs the other way reads the line in it. A later hearing may win a dropped line back. */
function interpret(w: NativeCivilization, h: NativePerson, t: CodexText, r: () => number) {
  const lens = lensOf(w, h), rd = readingOf(h, t.id), first = !h.texts?.includes(t.id), child = juvenile(h, w.ticks);
  t.lines.forEach((l, i) => {
    if (first) {
      const dev: LineDev = {};
      if (r() < Math.min(0.9, (1 - lens.retention) * 0.4 * (child ? 0.5 : 1) * (1 + t.lines.length / 8))) dev.x = true;
      if (r() < (1 - lens.acuity) * 0.2) dev.m = true;
      const own = orderHabit(h, l.class) >= 0 ? 'agent-first' as const : 'agent-second' as const;
      if (own !== l.order && r() < (lens.skepticism + 0.5 * (1 - lens.credulity)) * (t.kind === 'manual' ? 0.5 : 1)) dev.o = own;
      if (dev.x || dev.m || dev.o) rd[i] = dev;
    } else if (rd[i]?.x && r() < lens.retention * 0.3) delete rd[i];
  });
}

/** Hearing how a practice is done: someone who knows it keeps it alive by hearing it again; someone who does not learns it, where it has been devised at their own settlement. */
function hearLore(w: NativeCivilization, h: NativePerson, t: CodexText, r: () => number): number {
  const k = t.skill; if (!k || !flags.lore) return 0;
  if (holds(h, k)) { touch(w, h, skillRef(k), SAL_TEXT); return 0; }
  if (!w.eco?.sites[h.siteId]?.access.some(a => a.kind === k)) return 0; // nothing here to do it with
  const lens = lensOf(w, h);
  return r() < LORE_LEARN * (0.5 + 0.5 * lens.credulity + (juvenile(h, w.ticks) ? 0.2 : 0)) && learnSkill(w, h, k) ? 1 : 0;
}
/** A person who knows a practice that works where she lives may tell how it is done (once for each practice at a settlement). */
function composeLore(w: NativeCivilization, a: NativePerson, r: () => number): CodexText | undefined {
  if (!flags.lore) return;
  const ks = (a.skills ?? []).filter(k => w.eco?.sites[a.siteId]?.access.some(x => x.kind === k) && !(w.codex ?? []).some(t => t.kind === 'lore' && t.skill === k && t.siteId === a.siteId));
  if (!ks.length || r() >= LORE_COMPOSE * (0.5 + lensOf(w, a).reflexivity)) return;
  const skill = ks[Math.floor(r() * ks.length)]!;
  return { id: textId(w, a.id), kind: 'lore', author: a.id, tick: w.ticks, siteId: a.siteId, lines: [], skill, performed: 0, taught: 0 };
}
const dropUnit = (f: string[]) => f.length > 1 ? f.filter((_, j) => j !== Math.floor(f.length / 2)) : f;
/** What one hearing leaves in one hearer, through their reading. The wording is the performer's own: her words for the two things, her compound, her marker; a performer who has lost a word cannot tell that episode. Returns how many things were newly taught. */
function hear(w: NativeCivilization, h: NativePerson, t: CodexText, perf: NativePerson, r: () => number): number {
  if (t.kind === 'law') return hearLaw(w, h, t, r);
  if (t.kind === 'lore') return hearLore(w, h, t, r);
  interpret(w, h, t, r);
  const lens = lensOf(w, h), rd = readingOf(h, t.id), child = juvenile(h, w.ticks), cn = canonOf(h); let taught = 0;
  cn[t.kind] += child ? 2 : 1;
  const weight = t.kind === 'manual' ? 0.5 + 0.5 * lens.credulity : 1, rate = TEXT_RATE[t.kind] * weight * (0.5 + lens.openness);
  t.lines.forEach((l, i) => {
    const dev = rd[i]; if (dev?.x) return;
    const ka = perf.known[l.agent], kp = perf.known[l.patient]; if (!ka || !kp) return; // the plot is hers, the words have gone
    const order = dev?.o ?? l.order, wording = (f: string[]) => dev?.m ? dropUnit(f) : [...f];
    for (const [ref, f] of [[l.agent, ka.form], [l.patient, kp.form]] as const) {
      const have = h.known[ref];
      if (!have) { h.known[ref] = { form: wording(f), receiptId: l.contactId }; touch(w, h, ref, SAL_FIRST); taught++; cn.words++; }
      else {
        touch(w, h, ref, SAL_RECITED);
        // She says the word another way than they hold it: a trusting hearer takes hers, a sceptic keeps their own and notes the difference.
        if (have.form.join('|') !== f.join('|')) { if (r() < lens.credulity * (1 - lens.skepticism)) h.known[ref] = { ...have, form: wording(f) }; else cn.disputes += 0.25; }
      }
    }
    link(h, l.agent, l.patient); touch(w, h, l.agent, SAL_TEXT); touch(w, h, l.patient, SAL_TEXT);
    if (!l.marked) learnOrder(h, l.class, order === 'agent-first' ? 1 : -1, rate, w.ticks);
    const pc = perf.compounds?.[keyOf(l.agent, l.patient)];
    if (l.compound && t.kind !== 'myth' && pc?.form.length) {
      const c = ((h.compounds ??= {})[keyOf(l.agent, l.patient)] ??= { form: [], uses: 0, receiptId: l.contactId });
      if (!c.form.length) { c.form = wording(pc.form); c.uses = Math.max(c.uses, COMPOUND_AT); taught++; }
    }
    // Only a manual states the marker outright.
    const pm = perf.markers?.[l.pk];
    if (l.marked && t.kind === 'manual' && pm?.unit) {
      const m = ((h.markers ??= {})[l.pk] ??= { unit: '', uses: 0 });
      if (!m.unit) { m.unit = pm.unit; m.uses = Math.max(m.uses, MARKER_AT); taught++; }
    }
  });
  return taught;
}

/** Two who hold the same text meet: where their readings differ one may yield to the other (the more open, trusting and less sceptical is likelier to), or both keep their own, which they remember as a dispute; the firmer may then set down a commentary that keeps their reading. */
function talk(w: NativeCivilization, a: NativePerson, b: NativePerson, r: () => number) {
  const shared = (a.texts ?? []).filter(id => (b.texts ?? []).includes(id)); if (!shared.length || r() >= TALK_CHANCE) return;
  const t = (w.codex ?? []).find(x => x.id === shared[Math.floor(r() * shared.length)]!); if (!t || t.kind === 'law' || t.kind === 'lore') return;
  const la = lensOf(w, a), lb = lensOf(w, b), ra = readingOf(a, t.id), rb = readingOf(b, t.id);
  const ya = 0.4 * (0.5 + la.openness) * (1 - la.skepticism), yb = 0.4 * (0.5 + lb.openness) * (1 - lb.skepticism);
  let clash = 0;
  t.lines.forEach((l, i) => {
    if (sameDev(l, ra[i], rb[i])) return;
    if (settle(w, a, b, t, i, r)) return;
    // No way of settling it worked (or either knew): the old spontaneous yielding, if any.
    if (r() < ya) { if (rb[i]) ra[i] = { ...rb[i]! }; else delete ra[i]; }
    else if (r() < yb) { if (ra[i]) rb[i] = { ...ra[i]! }; else delete rb[i]; }
    else clash++;
  });
  if (!clash) return;
  canonOf(a).disputes += clash; canonOf(b).disputes += clash; t.disputed = (t.disputed ?? 0) + clash;
  const firmer = ya <= yb ? a : b, rd = readingOf(firmer, t.id);
  if (Object.keys(rd).length && (w.codex?.length ?? 0) < TEXT_CAP && r() < COMMENT_CHANCE) {
    const lines = t.lines.flatMap((l, i) => rd[i]?.x ? [] : [{ ...l, order: rd[i]?.o ?? l.order }]); if (lines.length < 2) return;
    const v: CodexText = { id: textId(w, firmer.id), kind: t.kind, author: firmer.id, tick: w.ticks, ...(t.siteId ? { siteId: t.siteId } : {}), lines, parentId: t.id, performed: 0, taught: 0 };
    (w.codex ??= []).push(v); firmer.texts = [...(firmer.texts ?? []), v.id];
    w.records.push({ id: v.id, parents: [firmer.id, t.id], step: w.ticks, domain: 'usage', process: `a ${t.kind} set down again as one reader holds it`,
      parts: ['template', 'tether'], values: { lines: lines.length }, reason: 'Two who hold a text read it differently and neither would yield; the firmer one sets her reading down as a text of her own.' });
  }
}

/** After a contact: the actor may set down a text, and may perform one she holds to her listener and the children about. */
export function codex(w: NativeCivilization, actor: NativePerson, listener: NativePerson, _e: NativeReceipt, kinds: Map<string, string>) {
  const r = rng(hash(`${w.descent.seed}:codex:${w.ticks}`));
  const lens = lensOf(w, actor);
  if (r() < COMPOSE_CHANCE * (0.5 + lens.reflexivity) && (w.codex?.length ?? 0) < TEXT_CAP) {
    const t = compose(w, actor, kinds, r);
    if (t) {
      (w.codex ??= []).push(t); actor.texts = [...(actor.texts ?? []), t.id]; touch(w, actor, textRef(t.id), SAL_TEXT);
      w.records.push({ id: t.id, parents: [actor.id, ...t.lines.map(l => l.contactId)], step: w.ticks, domain: 'usage', process: `a ${t.kind} set down from what was said and understood`,
        parts: ['template', 'tether'], values: { lines: t.lines.length }, reason: 'What a speaker has been understood saying is gathered into a fixed text, so it can be performed again without her.' });
    }
  }
  shareSkill(w, actor, listener, r);
  formRules(w);
  talk(w, actor, listener, r);
  { const lore = (w.codex?.length ?? 0) < TEXT_CAP ? composeLore(w, actor, r) : undefined; if (lore) { (w.codex ??= []).push(lore); actor.texts = [...(actor.texts ?? []), lore.id]; touch(w, actor, textRef(lore.id), SAL_TEXT); w.records.push({ id: lore.id, parents: [actor.id, lore.siteId!], step: w.ticks, domain: 'usage', process: `how to do it told as lore (${lore.skill})`, parts: ['template', 'tether'], values: {}, reason: 'Someone who knows a practice that works where she lives tells how it is done, so those who were not shown it can still learn it, and she keeps it herself by telling it.' }); } }
  if ((w.codex?.length ?? 0) < TEXT_CAP && r() < COMPOSE_CHANCE) { const law = composeLaw(w, actor, r); if (law) { (w.codex ??= []).push(law); actor.texts = [...(actor.texts ?? []), law.id]; w.records.push({ id: law.id, parents: [actor.id], step: w.ticks, domain: 'usage', process: `a rule for settling disputes set down as a law (${law.rule})`, parts: ['template', 'tether'], values: {}, reason: 'A way of settling disputes that the village already follows is set down so children can learn it.' }); } }
  const held = actor.texts ?? []; if (!held.length || r() >= PERFORM_CHANCE * (juvenile(listener, w.ticks) ? YOUNG_BOOST : 1)) return;
  const byId = new Map((w.codex ?? []).map(t => [t.id, t])), wts = held.map(id => { const k = byId.get(id); return 0.1 + Math.max(0, activation(w, actor, textRef(id)) + 0.5) * (juvenile(listener, w.ticks) && (k?.kind === 'lore' || k?.kind === 'law') ? 2 : 1); }); // what she knows best she tells most, and to the young what keeps them alive and in order
  let x = r() * wts.reduce((a, b) => a + b, 0), at = 0; while (at < wts.length - 1 && (x -= wts[at]!) > 0) at++;
  const pick = held[at]!, t0 = byId.get(pick); if (!t0 || !recallText(w, actor, pick)) return;
  const t1 = slip(w, t0, actor, r), t = elaborate(w, actor, t1, kinds, r);
  // What she told is what she holds from now on: the version she started from gives way to the one she told.
  if (t !== t0) { const mine = new Set([t0.id, ...(t1 !== t0 ? [t1.id] : [])]); for (const id of mine) if (id !== t.id && (actor.texts ?? []).includes(id)) replaceHeld(w, actor, id, t.id); if (!(actor.texts ?? []).includes(t.id)) actor.texts = [...(actor.texts ?? []), t.id]; }
  touch(w, actor, textRef(t.id), SAL_TEXT);
  if (t.kind === 'lore' && t.skill) { if (holds(actor, t.skill)) touch(w, actor, skillRef(t.skill), SAL_TEXT); else if (flags.lore && w.eco?.sites[actor.siteId]?.access.some(a => a.kind === t.skill) && r() < LORE_RELEARN) learnSkill(w, actor, t.skill); } // telling it keeps it, and brings it back to a teller who had let it go
  const audience = [listener, ...w.people.filter(c => c.diedAt === undefined && c.siteId === actor.siteId && c.id !== actor.id && c.id !== listener.id && juvenile(c, w.ticks) && r() < OVERHEAR)];
  t.performed++;
  for (const h of audience) {
    const first = !(h.texts ?? []).includes(t.id), lh = lensOf(w, h);
    // A hearer who holds an earlier version takes the new one as far as they trust the teller; otherwise they keep their own.
    const old = first ? ancestorsOf(byId, t).find(id => (h.texts ?? []).includes(id)) : undefined;
    if (old && r() < 0.5 + 0.5 * lh.credulity) { t.taught += hear(w, h, t, actor, r); replaceHeld(w, h, old, t.id); continue; }
    t.taught += hear(w, h, t, actor, r);
    // Hearing it again is rehearsal; a first hearing is kept in proportion to the hearer's memory.
    if (!first) touch(w, h, textRef(t.id), SAL_TEXT);
    else if (r() < 0.3 + 0.5 * lh.retention + (juvenile(h, w.ticks) ? 0.2 : 0)) { h.texts = [...(h.texts ?? []), t.id]; touch(w, h, textRef(t.id), SAL_TEXT); }
  }
}

export interface CodexReport { chunked: number; saving: number; meanCost: number; meanLines: number; longest: number; elaborated: number; woven: number; disputes: number; readings: number; distinctReadings: number; fromTexts: number; texts: number; byKind: Record<TextKind, number>; variants: number; holders: number; performances: number; taught: number; mostCopied: number }
export function codexReport(w: NativeCivilization): CodexReport {
  const cx = w.codex ?? [], byKind = { song: 0, myth: 0, manual: 0, law: 0, lore: 0 } as Record<TextKind, number>; for (const t of cx) byKind[t.kind]++;
  const held = new Map<string, number>(); for (const p of w.people) for (const id of p.texts ?? []) held.set(id, (held.get(id) ?? 0) + 1);
  let readings = 0, distinct = 0;
  for (const t of cx) { const rs = w.people.filter(p => p.reading?.[t.id]).map(p => JSON.stringify(Object.entries(p.reading![t.id]!))); if (rs.length >= 3) { readings += rs.length; distinct += new Set(rs).size; } }
  const stories = cx.filter(t => t.kind !== 'law' && t.kind !== 'lore'), byId = new Map(cx.map(t => [t.id, t]));
  let pairs = 0, chunked = 0, lines = 0, cost = 0;
  for (const p of w.people) { if (p.diedAt !== undefined || !(p.texts ?? []).length) continue; const ret = lensOf(w, p).retention; for (const id of p.texts!) { const t = byId.get(id); if (!t || t.kind === 'law' || t.kind === 'lore') continue; const c = textCost(p, t, ret); pairs++; lines += t.lines.length; cost += c; if (c < t.lines.length) chunked++; } }
  return { chunked, saving: +(lines / Math.max(1, cost)).toFixed(2), meanCost: +(cost / Math.max(1, pairs)).toFixed(2), meanLines: +(stories.reduce((a, t) => a + t.lines.length, 0) / Math.max(1, stories.length)).toFixed(2), longest: Math.max(0, ...stories.map(t => t.lines.length)), elaborated: cx.filter(t => t.elab).length, woven: cx.filter(t => t.wove).length, disputes: cx.reduce((a, t) => a + (t.disputed ?? 0), 0), readings, distinctReadings: distinct, fromTexts: w.people.reduce((a, p) => a + (p.canon?.words ?? 0), 0), texts: cx.length, byKind, variants: cx.filter(t => t.parentId).length, holders: w.people.filter(p => (p.texts ?? []).length).length, performances: cx.reduce((a, t) => a + t.performed, 0), taught: cx.reduce((a, t) => a + t.taught, 0), mostCopied: Math.max(0, ...held.values()) };
}
