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
import { occasion, alikeKey, flags as expectFlags } from './native-expect';
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { lensOf } from './native-inner';
import { touch, link, SAL_FIRST, recallText, textRef, memoryUse, textCost, activation, makeRoom } from './native-memory';
import { holds, learnSkill, skillRef, shareSkill, type AccessKind } from './native-ecology';
import { settle, formRules, composeLaw, hearLaw, habitOf } from './native-argument';
import { COMPOUND_AT, MARKER_AT, OVERHEAR, learnOrder, orderHabit, juvenile, keyOf } from './native-grammar';

/** Engineering safety ceilings only (storage and run time); the real limit on a story is the teller's memory, below. */
import { KEEP, steadied } from './native-keeps';
export const ELABORATE = 0.12, MAX_LINES = 400;
/** Switch for experiments: with `lore` off nobody tells how a practice is done. */
export const flags: { lore: boolean; gather?: boolean; themes?: boolean; fables?: boolean; retell?: boolean } = { lore: true, fables: true, retell: true };
export const LORE_COMPOSE = 0.03, LORE_LEARN = 0.5, LORE_RELEARN = 0.3;
export const TALK_CHANCE = 0.15, YOUNG_BOOST = 3, COMMENT_CHANCE = 0.25;
export const COMPOSE_CHANCE = 0.04, PERFORM_CHANCE = 0.08, TEXT_LINES = 4, TEXT_CAP = 6000, CORRUPT = 0.06, SAL_TEXT = 0.4, SAL_RECITED = 0.1;
/** How hard a hearing of each kind pushes the hearer's order habit; a manual says it outright. */
export const TEXT_RATE = { song: 0.3, myth: 0.2, manual: 0.6, law: 0, lore: 0, fable: 0 } as const;
export type TextKind = keyof typeof TEXT_RATE;
/** Communal tellings: now and then a settlement's people sit together and tell one story in turns. Engine hypotheses, bounded. */
export const GATHER_CHANCE = 0.006, GATHER_COOLDOWN = 150, GATHER_MIN = 3, GATHER_MAX = 12, CONTRIBUTE = 0.5, CURATE_AT = 2, CANON_MAX = 20, OCCASION_WINDOW = 300;
flags.gather = true;
/** The record of one communal telling: who sat, why they sat, what was told and what was added. */
/** A recurring scene (what Parry and Lord found in oral epic as a theme): after a line of class A, tellers in this settlement go on to a line of class B, and nine tellers in ten need not say what it is: each works it out again from the things she and the story's people know. Told length rises while what has to be held does not. */
export interface Theme { id: string; a: string; b: string; siteId: string; since: number; authors: number; used: number }
export const THEME_AT = 3, THEME_USE = 0.3, THEME_EVERY = 64;
/** The kinds map of the contact being processed, so a theme line can be worked out where only words are at hand. */
let CUR_KINDS: Map<string, string> = new Map();
/** Work out a themed line in one teller's mouth: the next class of scene, about what the last line was about, from things she knows. */
function realize(w: NativeCivilization, perf: NativePerson, prev: CodexLine | undefined, l: CodexLine, tag: string): CodexLine | undefined {
  if (!prev) return;
  const [kx, ky] = l.class.split('>') as [string, string], k = CUR_KINDS;
  const known = Object.keys(perf.known).filter(id => perf.known[id]).sort();
  const xs = [prev.agent, prev.patient].filter(id => id && perf.known[id] && k.get(id) === kx), ys = known.filter(id => k.get(id) === ky && id !== prev.agent && id !== prev.patient);
  if (!xs.length || !ys.length) return;
  const h = hash(`${tag}:${perf.id}`), x = xs[h % xs.length]!, y = ys[Math.floor(h / 7) % ys.length]!;
  return { agent: x, patient: y, order: 'agent-first', class: l.class, compound: false, marked: false, pk: k.get(y) ?? 'thing', contactId: perf.known[y]!.receiptId, by: perf.id }; // a word learned from it traces to the contact she learned it in
}
/** Scenes that keep following one another in the texts of several tellers become a theme of the place. */
function formThemes(w: NativeCivilization) {
  if (w.ticks % THEME_EVERY !== 0) return;
  const seen = new Map<string, Set<string>>();
  for (const t of w.codex ?? []) { if (t.kind === 'law' || t.kind === 'lore' || !t.siteId) continue; for (let i = 0; i + 1 < t.lines.length; i++) { const a = t.lines[i]!, b = t.lines[i + 1]!; if (a.th || b.th || a.neg || b.neg) continue; const key = `${t.siteId}|${a.class}|${b.class}`; (seen.get(key) ?? seen.set(key, new Set()).get(key)!).add(t.author); } }
  const themes = (w.themes ??= []);
  for (const [key, au] of seen) {
    if (au.size < THEME_AT) continue; const [siteId, a, b] = key.split('|') as [string, string, string];
    if (themes.some(x => x.siteId === siteId && x.a === a && x.b === b)) continue;
    const th: Theme = { id: `theme:${w.ticks}:${themes.length}`, a, b, siteId, since: w.ticks, authors: au.size, used: 0 }; themes.push(th);
    w.records.push({ id: th.id, parents: [siteId, ...[...au].slice(0, 3)], step: w.ticks, domain: 'usage', process: `a recurring scene (${a} then ${b})`, parts: ['template', 'tether'], values: { authors: au.size },
      reason: 'Several tellers at one place have gone from one kind of scene to the same next one, so the next one is what comes after it.' });
  }
}
export interface Gathering { id: string; siteId: string; tick: number; why: string[]; text: string; base?: string; attendees: string[]; added: number; recovered: number; lead: string; asked: number; struck: number }
/** An entry in a settlement's curated canon: a telling worth keeping, who keeps it, how many times it has been told together. */
export interface Curated { textId: string; since: number; keeper: string; told: number }

/** One episode of a plot. No wording is kept: `compound` and `marked` say the author's line was worn into one word or carried a marker. */
/** A line of a fable is a life event told: what harmed someone (with its cause), who warned whom, who wronged whom, a deed done. */
export interface FableBeat { k: 'harm' | 'warn' | 'wrong' | 'deed'; cause?: string; other?: string }
export interface CodexLine { inv?: 'gap'; fb?: FableBeat; by?: string; neg?: true; th?: string; agent: string; patient: string; order: 'agent-first' | 'agent-second'; class: string; compound: boolean; marked: boolean; pk: string; contactId: string }
export interface CodexText { id: string; kind: TextKind; author: string; tick: number; siteId?: string | undefined; lines: CodexLine[]; parentId?: string | undefined; performed: number; taught: number; disputed?: number | undefined; rule?: string | undefined; elab?: true | undefined; wove?: string | undefined; skill?: AccessKind | undefined; communal?: true | undefined; challenged?: number | undefined; contributors?: string[] | undefined; told?: number | undefined; gathering?: string | undefined; rev?: { gap: number; dropped: number; mend: number } | undefined }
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
  return { ...(u.neg ? { neg: true as const } : {}), agent: u.agent, patient: u.patient, order: u.order, class: u.class, compound: u.compound, marked: !!u.marked, pk: kinds.get(u.patient) ?? 'thing', contactId: u.contactId };
};

/** Gather what a person has said and been understood saying into a text, or nothing if she has too little. */
function compose(w: NativeCivilization, a: NativePerson, kinds: Map<string, string>, r: () => number): CodexText | undefined {
  const lens = lensOf(w, a), us = w.utterances ?? [], mine: typeof us = [];
  for (let i = us.length - 1; i >= 0 && mine.length < 120; i--) { const u = us[i]!; if (u.actor === a.id && u.success && !u.elided) mine.push(u); }
  const plain = mine.filter(u => !u.displaced && !u.neg), absent = mine.filter(u => u.displaced || u.neg);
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
  if (t.kind === 'law' || t.kind === 'lore' || !t.lines.length || performer.id === t.author || (w.codex?.length ?? 0) >= TEXT_CAP || r() >= CORRUPT * (steadied(w, t.kind, t.siteId, id => (w.people.find(x => x.id === id)?.diedAt === undefined)) ? KEEP.STEADY : 1)) return t;
  const lines = t.lines.map(l => ({ ...l })), i = Math.floor(r() * lines.length);
  if (lines.length > 1 && r() < 0.5) { const j = (i + 1) % lines.length; [lines[i], lines[j]] = [lines[j]!, lines[i]!]; } else lines[i]!.order = lines[i]!.order === 'agent-first' ? 'agent-second' : 'agent-first';
  const v: CodexText = { id: textId(w, performer.id), kind: t.kind, author: performer.id, tick: w.ticks, ...(t.siteId ? { siteId: t.siteId } : {}), lines, parentId: t.id, performed: 0, taught: 0 };
  (w.codex ??= []).push(v); return v;
}

export const sameDev = (l: CodexLine, a?: LineDev, b?: LineDev) => !!a?.x === !!b?.x && (a?.o ?? l.order) === (b?.o ?? l.order) && !!a?.m === !!b?.m;
import { note } from './native-log';
import { needOf, respond, gameKey, lean, NEED_BOOST, flags as motive } from './native-motive';
/** Move one of a person's canon counters, and record that it moved. */
export const bump = (w: NativeCivilization, p: NativePerson, field: keyof Canon, by: number) => { const c = canonOf(p); c[field] = (c[field] ?? 0) + by; note(w, 'n', p.id, field, by); };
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
  // A scene she knows follows another: say it without having to hold it.
  const themes = (w.themes ?? []).filter(x => x.siteId === t.siteId);
  if (flags.themes !== false && t.kind !== 'fable' && themes.length && r() < THEME_USE * (0.5 + lensOf(w, performer).openness)) {
    const byId0 = new Map((w.codex ?? []).map(x => [x.id, x])), mine = (performer.texts ?? []).map(id => byId0.get(id)).filter((x): x is CodexText => !!x && x.kind !== 'law' && x.kind !== 'lore');
    const knows = (th: Theme) => mine.some(x => x.lines.some((l, i) => !l.th && l.class === th.a && x.lines[i + 1]?.class === th.b));
    for (const th of themes) {
      if (!knows(th)) continue;
      const at = t.lines.findIndex((l, i) => l.class === th.a && !l.neg && t.lines[i + 1]?.th !== th.id && t.lines[i + 1]?.class !== th.b); if (at < 0 || t.lines.length >= MAX_LINES) continue;
      const line: CodexLine = { agent: '', patient: '', order: 'agent-first', class: th.b, compound: false, marked: false, pk: 'thing', contactId: `th:${th.id}:${t.id}:${at}`, th: th.id, by: performer.id };
      const lines = [...t.lines.slice(0, at + 1), line, ...t.lines.slice(at + 1)];
      const v: CodexText = { id: textId(w, performer.id), kind: t.kind, author: performer.id, tick: w.ticks, ...(t.siteId ? { siteId: t.siteId } : {}), lines, parentId: t.id, performed: 0, taught: 0, elab: true };
      (w.codex ??= []).push(v); th.used++; return v;
    }
  }
  // She can only carry a story on if there is room for it in her memory: what limits it is the chunks it takes, not its length.
  const lens = lensOf(w, performer), { used, cap } = memoryUse(w, performer);
  if (r() >= ELABORATE * (0.5 + lens.openness) * (0.5 + lens.reflexivity) * Math.max(0.25, (cap - used) / cap)) return t;
  if (used >= cap && !makeRoom(w, performer, 1, t.id)) return t; // a teller will let go of the weakest thing she holds to carry a story on
  const have = new Set(t.lines.map(l => l.contactId)), byId = new Map((w.codex ?? []).map(x => [x.id, x]));
  const other = (performer.texts ?? []).map(id => byId.get(id)).find(x => x && x.id !== t.id && x.kind !== 'law' && (x.kind === 'fable') === (t.kind === 'fable') && x.lines.some(l => !have.has(l.contactId)));
  let extra: CodexLine[] = [], wove: string | undefined;
  if (other && r() < 0.5) { extra = other.lines.filter(l => !have.has(l.contactId)).slice(0, MAX_LINES - t.lines.length); wove = other.id; }
  else if (t.kind === 'fable') { const l = fableLines(w, performer, have).find(x => x.fb!.k === 'harm' && t.lines.some(y => y.fb?.cause === x.fb!.cause)) ?? fableLines(w, performer, have)[0]; if (l) extra = [l]; }
  else { const us = w.utterances ?? []; for (let i = us.length - 1, seen = 0; i >= 0 && seen < 80; i--, seen++) { const u = us[i]!; if (u.actor !== performer.id || !u.success || u.elided || have.has(u.contactId)) continue; const l = lineOf(w, performer, kinds, u); if (l) { extra = [{ ...l, by: performer.id }]; break; } } }
  if (!extra.length) return t;
  const v: CodexText = { id: textId(w, performer.id), kind: t.kind, author: performer.id, tick: w.ticks, ...(t.siteId ? { siteId: t.siteId } : {}), lines: [...t.lines, ...extra], parentId: t.id, performed: 0, taught: 0, elab: true, ...(wove ? { wove } : {}) };
  (w.codex ??= []).push(v);
  w.records.push({ id: v.id, parents: [performer.id, t.id, ...(wove ? [wove] : [])], step: w.ticks, domain: 'usage', process: wove ? `two ${t.kind}s woven into a longer one` : `a ${t.kind} told again with a line added`,
    parts: ['template', 'tether'], values: { lines: v.lines.length }, reason: 'A teller who knows more than the text she performs puts it in, so the story grows with each telling and its tellers.' });
  return v;
}

/** Fables: what a person lived through lately, told. Harm needs its cause (the wound recorded where it happened); a warning, a wrong and a deed come from the events that followed. */
export const FABLE_COMPOSE = 0.03, FABLE_WINDOW = 600;
export function fableLines(w: NativeCivilization, p: NativePerson, have: Set<string>): CodexLine[] {
  const ev = w.lifeEvents ?? [], out: CodexLine[] = [];
  for (let i = ev.length - 1; i >= 0 && i >= ev.length - 900; i--) {
    const e = ev[i]!; if (w.ticks - e.tick > FABLE_WINDOW) break; if (e.personId !== p.id || have.has(e.id)) continue;
    const fb: FableBeat | undefined = e.kind === 'wound' && e.ref?.startsWith('cause:') ? { k: 'harm', cause: e.said ?? e.ref.slice(6) } : e.kind === 'warn' && e.other ? { k: 'warn', other: e.other } : e.kind === 'grievance' && e.other ? { k: 'wrong', other: e.other } : e.kind === 'deed' ? { k: 'deed' } : undefined;
    if (fb) out.push({ fb, by: p.id, agent: '', patient: '', order: 'agent-first', class: `fable:${fb.k}${fb.cause ? ':' + fb.cause : ''}`, compound: false, marked: false, pk: 'thing', contactId: e.id });
  }
  return out.reverse();
}
function composeFable(w: NativeCivilization, a: NativePerson, r: () => number): CodexText | undefined {
  if (r() >= FABLE_COMPOSE * (0.5 + lensOf(w, a).reflexivity)) return;
  const lines = fableLines(w, a, new Set()).slice(0, TEXT_LINES); if (lines.length < 2 || !lines.some(l => l.fb!.k === 'harm')) return;
  const sig = lines.map(l => l.contactId).join('|'); if ((w.codex ?? []).some(t => t.author === a.id && t.kind === 'fable' && t.lines.map(l => l.contactId).join('|') === sig)) return;
  return { id: textId(w, a.id), kind: 'fable', author: a.id, tick: w.ticks, ...(a.siteId ? { siteId: a.siteId } : {}), lines, performed: 0, taught: 0 };
}
/** A hearer who trusts the teller goes into the next such thing expecting it: harm from where it came, wrong from the one named. */
function heed(w: NativeCivilization, h: NativePerson, b: FableBeat, lens: ReturnType<typeof lensOf>, r: () => number, before?: string) {
  if (b.k === 'harm' && b.cause) { if (r() < 0.4 + 0.5 * lens.credulity) { occasion(w, h, b.cause, 'harm', true); if (expectFlags.analogy && before && before !== b.cause) occasion(w, h, alikeKey(before, b.cause), 'alike', true); } }
  else if (b.k === 'wrong' && b.other && b.other !== h.id) { if (r() < 0.3 + 0.4 * lens.credulity * (1 - lens.skepticism)) occasion(w, h, b.other, 'wrong', true); }
}

/** Retelling: she tells the story as she holds it, not as it was set down. A line she has lost is filled with the closest thing she can say about the same things, or left out; a line she does not like (the wrong done by one she is fond of; the harm, for one who cannot bear it) is left out. Each change makes a new version, so what she invents is what she goes on holding and telling. */
export const REVISE = 0.35, FOND = 0.3, FRAIL = 0.25;
function retell(w: NativeCivilization, p: NativePerson, t: CodexText, kinds: Map<string, string>, r: () => number): CodexText {
  if (!flags.retell || t.kind === 'law' || t.kind === 'lore' || (w.codex?.length ?? 0) >= TEXT_CAP) return t;
  const rd = p.reading?.[t.id], lens = lensOf(w, p), aff = (o?: string) => (o ? w.affinity?.[`${p.id}>${o}`] ?? 0 : 0);
  const lost = (i: number) => !!rd?.[i]?.x, dislike = (l: CodexLine) => !!l.fb && ((l.fb.k === 'wrong' && aff(l.fb.other) > FOND) || (l.fb.k === 'harm' && lens.security < FRAIL));
  if (!t.lines.some((l, i) => lost(i) || dislike(l)) || r() >= REVISE * (0.5 + lens.openness)) return t;
  const have = new Set(t.lines.map(l => l.contactId)), rev = { gap: 0, dropped: 0, mend: 0 }, out: CodexLine[] = [], us = w.utterances ?? [];
  t.lines.forEach((l, i) => {
    if (dislike(l) && !lost(i)) { rev.mend++; return; }
    if (!lost(i)) { out.push(l); return; }
    // The closest thing she can say about the same things: same entities as the lost line or its neighbours, same class.
    const near = [l, t.lines[i - 1], t.lines[i + 1]].filter((x): x is CodexLine => !!x); let best: CodexLine | undefined, score = 0;
    if (l.fb) { const f = fableLines(w, p, have).filter(x => x.fb!.k === l.fb!.k); best = f[0]; score = f.length ? 1 : 0; }
    else for (let j = us.length - 1, seen = 0; j >= 0 && seen < 120; j--, seen++) {
      const u = us[j]!; if (u.actor !== p.id || !u.success || u.elided || have.has(u.contactId)) continue;
      const c = lineOf(w, p, kinds, u); if (!c) continue;
      const s = (c.agent === l.agent || c.patient === l.patient ? 2 : 0) + (c.agent === l.patient || c.patient === l.agent ? 2 : 0) + (c.class === l.class ? 1 : 0) + near.slice(1).filter(n => n.agent === c.agent || n.patient === c.patient || n.agent === c.patient || n.patient === c.agent).length;
      if (s > score) { best = c; score = s; }
    }
    if (best && score >= 1) { have.add(best.contactId); out.push({ ...best, by: p.id, inv: 'gap' }); rev.gap++; } else rev.dropped++;
  });
  if (out.length < 2 || (out.length === t.lines.length && !rev.gap)) return t;
  const v: CodexText = { id: textId(w, p.id), kind: t.kind, author: p.id, tick: w.ticks, ...(t.siteId ? { siteId: t.siteId } : {}), lines: out, parentId: t.id, performed: 0, taught: 0, rev };
  (w.codex ??= []).push(v);
  w.records.push({ id: v.id, parents: [p.id, t.id], step: w.ticks, domain: 'usage', process: `a ${t.kind} retold as she holds it (${rev.gap} gaps filled, ${rev.dropped} lost, ${rev.mend} left out)`, parts: ['template', 'tether'], values: { gap: rev.gap, dropped: rev.dropped, mend: rev.mend },
    reason: 'A teller who has lost part of a story, or does not like it, tells the story she holds: she fills the gap from what she knows of the same things, or leaves it out, and that is what she tells from then on.' });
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
  return r() < LORE_LEARN * (0.5 + 0.5 * lens.credulity + (juvenile(h, w.ticks) ? 0.2 : 0)) && learnSkill(w, h, k, 'told') ? 1 : 0;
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
  let prev: CodexLine | undefined; const real = t.lines.map((l0, i) => { const x = l0.th ? realize(w, perf, prev, l0, `${t.id}:${i}`) : l0; if (x) prev = x; return x; });
  const lens = lensOf(w, h), rd = readingOf(h, t.id), child = juvenile(h, w.ticks), cn = canonOf(h); let taught = 0;
  bump(w, h, t.kind === 'fable' ? 'myth' : t.kind, child ? 2 : 1); // a fable counts as a myth in what she has heard
  const weight = t.kind === 'manual' ? 0.5 + 0.5 * lens.credulity : 1, rate = TEXT_RATE[t.kind] * weight * (0.5 + lens.openness);
  t.lines.forEach((_l0, i) => {
    const l = real[i]; if (!l) return;
    const dev = rd[i]; if (dev?.x) return;
    if (l.fb) { let before: string | undefined; for (let j = i - 1; j >= 0 && !before; j--) before = t.lines[j]!.fb?.k === 'harm' ? t.lines[j]!.fb!.cause : undefined; heed(w, h, l.fb, lens, r, before); return; }
    const who = l.by && l.by !== perf.id ? w.people.find(p => p.id === l.by && p.diedAt === undefined) : undefined, pf = who ?? perf; // in a communal telling each episode is worded by whoever put it in
    const ka = pf.known[l.agent], kp = pf.known[l.patient]; if (!ka || !kp) return; // the plot is hers, the words have gone
    const order = dev?.o ?? l.order, wording = (f: string[]) => dev?.m ? dropUnit(f) : [...f];
    for (const [ref, f] of [[l.agent, ka.form], [l.patient, kp.form]] as const) {
      const have = h.known[ref];
      if (!have) { h.known[ref] = { form: wording(f), receiptId: l.contactId }; touch(w, h, ref, SAL_FIRST); taught++; bump(w, h, 'words', 1); }
      else {
        touch(w, h, ref, SAL_RECITED);
        // She says the word another way than they hold it: a trusting hearer takes hers, a sceptic keeps their own and notes the difference.
        if (have.form.join('|') !== f.join('|')) { if (r() < lens.credulity * (1 - lens.skepticism)) h.known[ref] = { ...have, form: wording(f) }; else bump(w, h, 'disputes', 0.25); }
      }
    }
    if (l.agent !== l.patient) link(h, l.agent, l.patient); touch(w, h, l.agent, SAL_TEXT); touch(w, h, l.patient, SAL_TEXT);
    if (l.neg) { const pn = pf.neg; if (pn?.unit && !h.neg?.unit && r() < 0.3 * (0.5 + lens.openness)) { (h.neg ??= { unit: '', uses: 0 }).unit = pn.unit; taught++; } }
    if (!l.marked && !l.neg) { learnOrder(h, l.class, order === 'agent-first' ? 1 : -1, rate, w.ticks); note(w, 'x', h.id, l.class, order === 'agent-first' ? 1 : -1, rate); }
    const pc = pf.compounds?.[keyOf(l.agent, l.patient)];
    if (l.compound && t.kind !== 'myth' && pc?.form.length) {
      const c = ((h.compounds ??= {})[keyOf(l.agent, l.patient)] ??= { form: [], uses: 0, receiptId: l.contactId });
      if (!c.form.length) { c.form = wording(pc.form); c.uses = Math.max(c.uses, COMPOUND_AT); taught++; note(w, 'c', h.id, keyOf(l.agent, l.patient), c.form.join('|')); }
    }
    // Only a manual states the marker outright.
    const pm = pf.markers?.[l.pk];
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
  quarrel(w, a, b, t, r);
}
/** Two who hold the same text compare how they read it (talk, and a telling in company, end this way). */
function quarrel(w: NativeCivilization, a: NativePerson, b: NativePerson, t: CodexText, r: () => number) {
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
  bump(w, a, 'disputes', clash); bump(w, b, 'disputes', clash); t.disputed = (t.disputed ?? 0) + clash;
  const firmer = ya <= yb ? a : b, rd = readingOf(firmer, t.id);
  if (Object.keys(rd).length && (w.codex?.length ?? 0) < TEXT_CAP && r() < COMMENT_CHANCE) {
    const lines = t.lines.flatMap((l, i) => rd[i]?.x ? [] : [{ ...l, order: rd[i]?.o ?? l.order }]); if (lines.length < 2) return;
    const v: CodexText = { id: textId(w, firmer.id), kind: t.kind, author: firmer.id, tick: w.ticks, ...(t.siteId ? { siteId: t.siteId } : {}), lines, parentId: t.id, performed: 0, taught: 0 };
    (w.codex ??= []).push(v); firmer.texts = [...(firmer.texts ?? []), v.id];
    w.records.push({ id: v.id, parents: [firmer.id, t.id], step: w.ticks, domain: 'usage', process: `a ${t.kind} set down again as one reader holds it`,
      parts: ['template', 'tether'], values: { lines: lines.length }, reason: 'Two who hold a text read it differently and neither would yield; the firmer one sets her reading down as a text of her own.' });
  }
}

/** A line one person can put in from what she herself said and was understood saying, preferring something about the last thing told. */
function fresh(w: NativeCivilization, p: NativePerson, have: Set<string>, kinds: Map<string, string>, near?: CodexLine): CodexLine | undefined {
  const us = w.utterances ?? []; let any: CodexLine | undefined;
  for (let i = us.length - 1, seen = 0; i >= 0 && seen < 120; i--, seen++) {
    const u = us[i]!; if (u.actor !== p.id || !u.success || u.elided || have.has(u.contactId)) continue;
    const l = lineOf(w, p, kinds, u); if (!l) continue;
    if (!near || l.agent === near.agent || l.agent === near.patient || l.patient === near.agent || l.patient === near.patient) return { ...l, by: p.id };
    any ??= { ...l, by: p.id };
  }
  return any;
}
/** Why a settlement sits down to tell: a death among them, a child born, or simply the evening. */
function occasions(w: NativeCivilization, siteId: string): string[] {
  const out: string[] = [];
  if (w.people.some(p => p.diedAt !== undefined && p.siteId === siteId && w.ticks - p.diedAt < OCCASION_WINDOW)) out.push('a death among them');
  if (w.people.some(p => p.bornAt !== undefined && p.siteId === siteId && p.diedAt === undefined && w.ticks - p.bornAt < OCCASION_WINDOW)) out.push('a birth');
  return out;
}
/** A communal telling. The people of a settlement sit and tell one story in turns; the one with most standing leads. Each puts in what she remembers and may add an episode of her own about the last thing told. What no single teller kept whole the group can still carry (an episode counts so long as any teller holds it), and a telling repeated in company is curated: the settlement keeps it as a canon text that later generations, or a record, can draw from. Everyone then stores the telling through their own lens. */
function gather(w: NativeCivilization, actor: NativePerson, kinds: Map<string, string>, r: () => number) {
  if (!flags.gather || !actor.siteId || (w.codex?.length ?? 0) >= TEXT_CAP) return;
  const why = occasions(w, actor.siteId);
  if (r() >= GATHER_CHANCE * (1 + 3 * why.length)) return;
  const log = w.gatherings ??= [];
  for (let i = log.length - 1; i >= 0 && w.ticks - log[i]!.tick < GATHER_COOLDOWN; i--) if (log[i]!.siteId === actor.siteId) return;
  const here = w.people.filter(c => c.diedAt === undefined && c.siteId === actor.siteId);
  const sat = here.filter(c => c.id === actor.id || r() < 0.3 + 0.5 * lensOf(w, c).openness).slice(0, GATHER_MAX); if (sat.length < GATHER_MIN) return;
  const tellers = sat.filter(c => !juvenile(c, w.ticks)); if (tellers.length < 2) return;
  const standing = (c: NativePerson) => (c.canon?.wins ?? 0) + lensOf(w, c).retention + 0.3 * lensOf(w, c).reflexivity;
  tellers.sort((a, b) => standing(b) - standing(a) || (a.id < b.id ? -1 : 1));
  const lead = tellers[0]!, byId = new Map((w.codex ?? []).map(t => [t.id, t])), curated = (w.curated ??= {})[actor.siteId] ??= [];
  // What is told: the story the sitters hold most of between them (a curated one counts double), or, if they hold none, nothing.
  const tally = new Map<string, number>();
  for (const c of tellers) for (const id of c.texts ?? []) { const t = byId.get(id); if (t && t.kind !== 'law' && t.kind !== 'lore') tally.set(id, (tally.get(id) ?? 0) + (curated.some(e => e.textId === id) ? 2 : 1)); }
  if (!tally.size) return;
  const ids = [...tally.keys()].sort(), tot = ids.reduce((a, id) => a + tally.get(id)!, 0); let x = r() * tot, k = 0; while (k < ids.length - 1 && (x -= tally.get(ids[k]!)!) > 0) k++;
  const base = byId.get(ids[k]!)!, holders = tellers.filter(c => (c.texts ?? []).includes(base.id));
  // Pooled memory: an episode survives if any teller who holds the story kept it.
  let recovered = 0;
  const lines: CodexLine[] = base.lines.flatMap((l, i) => {
    const kept = holders.filter(c => !readingOf(c, base.id)[i]?.x); if (!kept.length) return [];
    if (holders.some(c => readingOf(c, base.id)[i]?.x)) recovered++;
    return [{ ...l, order: readingOf(lead, base.id)[i]?.o ?? l.order }];
  });
  // Round the circle: each teller in turn may put in an episode of her own, the next about the last.
  const contributors: string[] = []; let added = 0; const have = new Set(lines.map(l => l.contactId));
  for (const c of tellers) {
    if (lines.length >= MAX_LINES || r() >= CONTRIBUTE * (0.5 + lensOf(w, c).openness)) continue;
    const { used, cap } = memoryUse(w, c); if (used >= cap && !makeRoom(w, c, 1, base.id)) continue;
    const l = base.kind === 'fable' ? fableLines(w, c, have).find(x => x.fb!.k === 'harm' && lines.some(y => y.fb?.cause === x.fb!.cause)) ?? fableLines(w, c, have)[0] : fresh(w, c, have, kinds, lines[lines.length - 1]); if (!l) continue;
    lines.push(l); have.add(l.contactId); added++; if (!contributors.includes(c.id)) contributors.push(c.id);
  }
  if (lines.length < 2) return;
  const v: CodexText = { id: textId(w, lead.id), kind: base.kind, author: lead.id, tick: w.ticks, siteId: actor.siteId, lines, parentId: base.id, performed: 1, taught: 0, communal: true, contributors, told: (base.told ?? 0) + 1, gathering: `gathering:${w.ticks}:${actor.siteId}`, ...(lines.length > base.lines.length ? { elab: true as const } : {}) };
  (w.codex ??= []).push(v);
  const attendees = sat.map(c => c.id);
  log.push({ id: v.gathering!, siteId: actor.siteId, tick: w.ticks, why, text: v.id, base: base.id, attendees, added, recovered, lead: lead.id, asked: 0, struck: 0 });
  // Everyone hears it and stores it through their own lens; a person who held the older version now holds this one as far as they trust the telling.
  for (const h of sat) {
    const first = !(h.texts ?? []).includes(v.id), lh = lensOf(w, h), old = ancestorsOf(byId, v).find(id => (h.texts ?? []).includes(id));
    v.taught += hear(w, h, v, lead, r);
    if (old && r() < 0.6 + 0.4 * lh.credulity) { replaceHeld(w, h, old, v.id); continue; }
    if (first && r() < 0.6 + 0.4 * lh.retention) { h.texts = [...(h.texts ?? []), v.id]; touch(w, h, textRef(v.id), SAL_TEXT); }
  }
  // The back-and-forth: some of the circle read it differently and say so.
  for (let n = 0; n < 3 && tellers.length > 1; n++) {
    const a = tellers[Math.floor(r() * tellers.length)]!, b = tellers[Math.floor(r() * tellers.length)]!;
    if (a !== b && (a.texts ?? []).includes(v.id) && (b.texts ?? []).includes(v.id)) quarrel(w, a, b, v, r);
  }
  // Questions: a sitter who has learned to look sceptically asks about an episode, and asks someone else. An answer from someone who saw it settles it; "it is told so" does not.
  const doubt = new Map<number, NativePerson[]>(); let asked = 0;
  for (const c of tellers) {
    const lc = lensOf(w, c), hc = habitOf(c); if (r() >= lc.skepticism * 0.6 * (0.7 + 0.6 * hc.evidence)) continue;
    const i = Math.floor(r() * v.lines.length), l = v.lines[i]!, others = sat.filter(o => o !== c && (o.texts ?? []).includes(v.id)); if (!others.length) continue;
    asked++; bump(w, c, 'disputes', 0.25);
    const witness = l.by ? w.people.find(p => p.id === l.by && p.diedAt === undefined && p.siteId === actor.siteId) : undefined;
    if (witness && witness !== c) { touch(w, c, textRef(v.id), SAL_RECITED); continue; } // someone who was there answers her
    const q = others[Math.floor(r() * others.length)]!, top = (Object.entries(hc) as [string, number][]).sort((x, y) => y[1] - x[1])[0]![0];
    // What satisfies her is the kind of answer she is used to: evidence (enough others who hold it as told), standing (the answerer outranks her), or feeling (the answerer's warmth and her own trust).
    const gone = (p: NativePerson) => !!p.reading?.[v.id]?.[i]?.x, agree = others.filter(o => !gone(o)).length + (gone(c) ? 0 : 1);
    const satisfied = top === 'evidence' ? agree >= 3 : top === 'authority' ? standing(q) >= standing(c) : r() < Math.max(0, w.affinity?.[`${c.id}>${q.id}`] ?? 0) + lc.credulity * 0.3;
    if (satisfied || r() < lensOf(w, q).credulity * 0.3) continue;
    (doubt.get(i) ?? doubt.set(i, []).get(i)!).push(c);
  }
  // Enough doubters of one episode challenge the tradition; whether it changes depends on whether they outweigh the one who keeps it.
  let fin = v, struck = 0;
  for (const [i, ds] of doubt) {
    if (ds.length < 2 || v.lines.length - struck < 3) continue;
    const against = ds.reduce((a, d) => a + standing(d), 0); if (against <= standing(lead)) continue;
    fin = { ...fin, id: textId(w, ds[0]!.id), author: ds[0]!.id, parentId: v.id, lines: fin.lines.filter(x => x !== v.lines[i]), challenged: (fin.challenged ?? 0) + 1, performed: 0, taught: 0, elab: undefined }; delete fin.elab; struck++;
  }
  if (fin !== v) {
    (w.codex ??= []).push(fin);
    for (const h of sat) if ((h.texts ?? []).includes(v.id) && [...doubt.values()].some(ds => ds.includes(h))) { fin.taught += hear(w, h, fin, h, r); replaceHeld(w, h, v.id, fin.id); }
    w.records.push({ id: fin.id, parents: [fin.author, v.id], step: w.ticks, domain: 'usage', process: `a ${v.kind} challenged and told again without ${struck} episode${struck > 1 ? 's' : ''}`, parts: ['template', 'tether'], values: { struck },
      reason: 'Sceptics asked about an episode and no one who saw it could answer; enough of them together outweighed the keeper of the tradition and the story was told again without it.' });
  }
  log[log.length - 1]!.asked = asked; log[log.length - 1]!.struck = struck; if (fin !== v) log[log.length - 1]!.text = fin.id;
  w.records.push({ id: v.gathering!, parents: [lead.id, base.id, ...contributors], step: w.ticks, domain: 'usage', process: `a ${v.kind} told together${why.length ? ` after ${why.join(' and ')}` : ''}`,
    parts: ['template', 'tether'], values: { sat: sat.length, lines: lines.length, added }, reason: 'People who live together sit and tell one story in turns; each puts in what she keeps, and the telling that results is held by each of them in her own way.' });
  // A telling repeated in company is worth keeping: the settlement curates it, in the keeping of the one who led it.
  if (v.told! >= CURATE_AT) {
    const at = curated.findIndex(e => e.textId === base.id), entry: Curated = { textId: fin.id, since: w.ticks, keeper: lead.id, told: v.told! };
    if (at >= 0) curated[at] = entry; else curated.push(entry);
    if (curated.length > CANON_MAX) curated.splice(curated.reduce((m, e, i) => e.told < curated[m]!.told ? i : m, 0), 1);
    bump(w, lead, 'wins', 1);
  }
}

/** After a contact: the actor may set down a text, and may perform one she holds to her listener and the children about. */
export function codex(w: NativeCivilization, actor: NativePerson, listener: NativePerson, _e: NativeReceipt, kinds: Map<string, string>) {
  const r = rng(hash(`${w.descent.seed}:codex:${w.ticks}`));
  CUR_KINDS = kinds; formThemes(w);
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
  gather(w, actor, kinds, rng(hash(`${w.descent.seed}:gather:${w.ticks}`)));
  { const fb = flags.fables !== false && (w.codex?.length ?? 0) < TEXT_CAP ? composeFable(w, actor, rng(hash(`${w.descent.seed}:fable:${w.ticks}`))) : undefined; if (fb) { (w.codex ??= []).push(fb); actor.texts = [...(actor.texts ?? []), fb.id]; touch(w, actor, textRef(fb.id), SAL_TEXT); w.records.push({ id: fb.id, parents: [actor.id, ...fb.lines.map(l => l.contactId)], step: w.ticks, domain: 'usage', process: 'a fable told from what happened to her: the harm, the warning, who wronged whom', parts: ['template', 'tether'], values: { lines: fb.lines.length }, reason: 'Someone who was hurt, and what she did or was done about it, tells it so those who were not there can know what to look for.' }); } }
  { const lore = (w.codex?.length ?? 0) < TEXT_CAP ? composeLore(w, actor, r) : undefined; if (lore) { (w.codex ??= []).push(lore); actor.texts = [...(actor.texts ?? []), lore.id]; touch(w, actor, textRef(lore.id), SAL_TEXT); w.records.push({ id: lore.id, parents: [actor.id, lore.siteId!], step: w.ticks, domain: 'usage', process: `how to do it told as lore (${lore.skill})`, parts: ['template', 'tether'], values: {}, reason: 'Someone who knows a practice that works where she lives tells how it is done, so those who were not shown it can still learn it, and she keeps it herself by telling it.' }); } }
  if ((w.codex?.length ?? 0) < TEXT_CAP && r() < COMPOSE_CHANCE) { const law = composeLaw(w, actor, r); if (law) { (w.codex ??= []).push(law); actor.texts = [...(actor.texts ?? []), law.id]; w.records.push({ id: law.id, parents: [actor.id], step: w.ticks, domain: 'usage', process: `a rule for settling disputes set down as a law (${law.rule})`, parts: ['template', 'tether'], values: {}, reason: 'A way of settling disputes that the village already follows is set down so children can learn it.' }); } }
  const need = motive.need ? needOf(w, actor) : undefined;
  const held = actor.texts ?? []; if (!held.length || r() >= PERFORM_CHANCE * (juvenile(listener, w.ticks) ? YOUNG_BOOST : 1) * (1 + (need ? NEED_BOOST * need.u : 0))) return;
  const byId = new Map((w.codex ?? []).map(t => [t.id, t])), wts = held.map(id => { const k = byId.get(id); const cur = w.curated?.[actor.siteId]?.some(e => e.textId === id) ? 2 : 1; return 0.1 + Math.max(0, activation(w, actor, textRef(id)) + 0.5) * cur * (need && k ? lean(actor, gameKey(need.need, k.kind, cur > 1)) : 1) * (juvenile(listener, w.ticks) && (k?.kind === 'lore' || k?.kind === 'law' || cur > 1) ? 2 : 1); }); // what she knows best she tells most, and to the young what keeps them alive and in order
  let x = r() * wts.reduce((a, b) => a + b, 0), at = 0; while (at < wts.length - 1 && (x -= wts[at]!) > 0) at++;
  const pick = held[at]!, t0 = byId.get(pick); if (!t0 || !recallText(w, actor, pick)) return;
  const t1 = slip(w, t0, actor, r), t2 = retell(w, actor, t1, kinds, rng(hash(`${w.descent.seed}:retell:${w.ticks}:${actor.id}`))), t = elaborate(w, actor, t2, kinds, r);
  // What she told is what she holds from now on: the version she started from gives way to the one she told.
  if (t !== t0) { const mine = new Set([t0.id, ...(t1 !== t0 ? [t1.id] : []), ...(t2 !== t1 ? [t2.id] : [])]); for (const id of mine) if (id !== t.id && (actor.texts ?? []).includes(id)) replaceHeld(w, actor, id, t.id); if (!(actor.texts ?? []).includes(t.id)) actor.texts = [...(actor.texts ?? []), t.id]; }
  touch(w, actor, textRef(t.id), SAL_TEXT);
  if (t.kind === 'lore' && t.skill) { if (holds(actor, t.skill)) touch(w, actor, skillRef(t.skill), SAL_TEXT); else if (flags.lore && w.eco?.sites[actor.siteId]?.access.some(a => a.kind === t.skill) && r() < LORE_RELEARN) learnSkill(w, actor, t.skill); } // telling it keeps it, and brings it back to a teller who had let it go
  const audience = [listener, ...w.people.filter(c => c.diedAt === undefined && c.siteId === actor.siteId && c.id !== actor.id && c.id !== listener.id && juvenile(c, w.ticks) && r() < OVERHEAR)];
  t.performed++;
  if (need && !juvenile(listener, w.ticks)) respond(w, actor, listener, need.need, t.lines.length, gameKey(need.need, t.kind, !!w.curated?.[actor.siteId]?.some(e => e.textId === pick || e.textId === t0.id)), r);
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

export interface CodexReport { chunked: number; saving: number; meanCost: number; meanLines: number; longest: number; elaborated: number; woven: number; disputes: number; readings: number; distinctReadings: number; fromTexts: number; texts: number; byKind: Record<TextKind, number>; variants: number; holders: number; performances: number; taught: number; mostCopied: number; themes: number; themed: number; themedShare: number; heldLines: number; needs: Record<string, { n: number; ok: number }>; gifts: number; asked: number; struck: number; gatherings: number; meanSat: number; addedPer: number; recoveredPer: number; curated: number; communal: number; longestCanon: number }
export function codexReport(w: NativeCivilization): CodexReport {
  const cx = w.codex ?? [], byKind = { song: 0, myth: 0, manual: 0, law: 0, lore: 0, fable: 0 } as Record<TextKind, number>; for (const t of cx) byKind[t.kind]++;
  const held = new Map<string, number>(); for (const p of w.people) for (const id of p.texts ?? []) held.set(id, (held.get(id) ?? 0) + 1);
  let readings = 0, distinct = 0;
  for (const t of cx) { const rs = w.people.filter(p => p.reading?.[t.id]).map(p => JSON.stringify(Object.entries(p.reading![t.id]!))); if (rs.length >= 3) { readings += rs.length; distinct += new Set(rs).size; } }
  const stories = cx.filter(t => t.kind !== 'law' && t.kind !== 'lore'), byId = new Map(cx.map(t => [t.id, t]));
  let pairs = 0, chunked = 0, lines = 0, cost = 0;
  for (const p of w.people) { if (p.diedAt !== undefined || !(p.texts ?? []).length) continue; const ret = lensOf(w, p).retention; for (const id of p.texts!) { const t = byId.get(id); if (!t || t.kind === 'law' || t.kind === 'lore') continue; const c = textCost(p, t, ret); pairs++; lines += t.lines.length; cost += c; if (c < t.lines.length) chunked++; } }
  return { chunked, saving: +(lines / Math.max(1, cost)).toFixed(2), meanCost: +(cost / Math.max(1, pairs)).toFixed(2), meanLines: +(stories.reduce((a, t) => a + t.lines.length, 0) / Math.max(1, stories.length)).toFixed(2), longest: Math.max(0, ...stories.map(t => t.lines.length)), elaborated: cx.filter(t => t.elab).length, woven: cx.filter(t => t.wove).length, disputes: cx.reduce((a, t) => a + (t.disputed ?? 0), 0), readings, distinctReadings: distinct, fromTexts: w.people.reduce((a, p) => a + (p.canon?.words ?? 0), 0), texts: cx.length, byKind, variants: cx.filter(t => t.parentId).length, holders: w.people.filter(p => (p.texts ?? []).length).length, performances: cx.reduce((a, t) => a + t.performed, 0), taught: cx.reduce((a, t) => a + t.taught, 0), mostCopied: Math.max(0, ...held.values()), themes: (w.themes ?? []).length, themed: cx.reduce((a, t) => a + t.lines.filter(l => l.th).length, 0), themedShare: +(Math.max(0, ...cx.filter(t => t.kind !== 'law' && t.kind !== 'lore').map(t => t.lines.length ? t.lines.filter(l => l.th).length / t.lines.length : 0))).toFixed(2), heldLines: Math.max(0, ...cx.filter(t => t.kind !== 'law' && t.kind !== 'lore').map(t => t.lines.filter(l => !l.th).length)), needs: (() => { const o: Record<string, { n: number; ok: number }> = {}; for (const p of w.people) for (const [k, g] of Object.entries(p.telling ?? {})) { const nd = k.split(':')[0]!; const e = (o[nd] ??= { n: 0, ok: 0 }); e.n += g.n; e.ok += g.ok; } return o; })(), gifts: w.records.filter(x => x.id.startsWith('gift:')).length, asked: (w.gatherings ?? []).reduce((a, g) => a + g.asked, 0), struck: (w.gatherings ?? []).reduce((a, g) => a + g.struck, 0), gatherings: (w.gatherings ?? []).length, meanSat: +((w.gatherings ?? []).reduce((a, g) => a + g.attendees.length, 0) / Math.max(1, (w.gatherings ?? []).length)).toFixed(2), addedPer: +((w.gatherings ?? []).reduce((a, g) => a + g.added, 0) / Math.max(1, (w.gatherings ?? []).length)).toFixed(2), recoveredPer: +((w.gatherings ?? []).reduce((a, g) => a + g.recovered, 0) / Math.max(1, (w.gatherings ?? []).length)).toFixed(2), curated: Object.values(w.curated ?? {}).reduce((a, l) => a + l.length, 0), communal: cx.filter(t => t.communal).length, longestCanon: Math.max(0, ...Object.values(w.curated ?? {}).flat().map(e => byId.get(e.textId)?.lines.length ?? 0)) };
}
