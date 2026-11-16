// A codex: language held outside any one head. A speaker who has been understood gathers what she said into a
// fixed text (a song of repeated lines, a myth about things not present, or, if she turns on her own speech, a
// manual of the habits she keeps) and performs it to listeners and to children at the site. Whoever hears a text
// can take from it what it carries: words they lost or never had, worn compounds, and a push toward the order the
// text keeps, which a manual gives more weight than a song. Texts are copied by performing them, and a copy by
// someone other than the author sometimes slips. Nothing is assigned: each text is a sample of what its author
// really said and had understood, so the codex is the community's language in compressed form (a few lines per
// class, not every utterance) and a child expressed from it lands near the convention without having heard it.
// Rates are bounded engine hypotheses (cf. Kirby's iterated learning, Boyd and Richerson on teaching); draws come
// from their own stream, so adding this changes nothing in the contact history it listens to.
import { hash, rng } from './library';
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { lensOf } from './native-inner';
import { touch, link, SAL_FIRST } from './native-memory';
import { COMPOUND_AT, MARKER_AT, OVERHEAR, learnOrder, orderHabit, juvenile, keyOf } from './native-grammar';

export const COMPOSE_CHANCE = 0.04, PERFORM_CHANCE = 0.08, TEXT_LINES = 4, TEXT_CAP = 240, CORRUPT = 0.06, SAL_TEXT = 0.4, SAL_RECITED = 0.1;
/** How hard a hearing of each kind pushes the hearer's order habit; a manual says it outright. */
export const TEXT_RATE = { song: 0.3, myth: 0.2, manual: 0.6 } as const;
export type TextKind = keyof typeof TEXT_RATE;

export interface CodexLine { agent: string; patient: string; order: 'agent-first' | 'agent-second'; class: string; fa: string[]; fp: string[]; form: string[]; compound: boolean; marked: boolean; pk: string; contactId: string }
export interface CodexText { id: string; kind: TextKind; author: string; tick: number; siteId?: string; lines: CodexLine[]; parentId?: string; performed: number; taught: number }

const lineOf = (w: NativeCivilization, a: NativePerson, kinds: Map<string, string>, u: NonNullable<NativeCivilization['utterances']>[number]): CodexLine | undefined => {
  const fa = a.known[u.agent]?.form, fp = a.known[u.patient]?.form; if (!fa || !fp) return;
  return { agent: u.agent, patient: u.patient, order: u.order, class: u.class, fa: [...fa], fp: [...fp], form: [...u.form], compound: u.compound, marked: !!u.marked, pk: kinds.get(u.patient) ?? 'thing', contactId: u.contactId };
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
  const sig = lines.map(l => l.contactId).join('|');
  if ((w.codex ?? []).some(t => t.author === a.id && t.lines.map(l => l.contactId).join('|') === sig)) return;
  return { id: `text:${w.ticks}:${a.id}`, kind, author: a.id, tick: w.ticks, ...(a.siteId ? { siteId: a.siteId } : {}), lines, performed: 0, taught: 0 };
}

/** A copy made in performing: someone other than the author may drop a unit from a line or say it the other way round. */
function slip(w: NativeCivilization, t: CodexText, performer: NativePerson, r: () => number): CodexText {
  if (performer.id === t.author || (w.codex?.length ?? 0) >= TEXT_CAP || r() >= CORRUPT) return t;
  const lines = t.lines.map(l => ({ ...l })), i = Math.floor(r() * lines.length), l = lines[i]!;
  if (l.form.length > 1 && r() < 0.5) l.form = l.form.filter((_, j) => j !== Math.floor(r() * l.form.length)); else l.order = l.order === 'agent-first' ? 'agent-second' : 'agent-first';
  const v: CodexText = { id: `text:${w.ticks}:${performer.id}`, kind: t.kind, author: performer.id, tick: w.ticks, ...(t.siteId ? { siteId: t.siteId } : {}), lines, parentId: t.id, performed: 0, taught: 0 };
  (w.codex ??= []).push(v); return v;
}

/** What one hearing leaves in one hearer. Returns how many things were newly taught. */
function hear(w: NativeCivilization, h: NativePerson, t: CodexText, perf: NativePerson): number {
  const lens = lensOf(w, h); let taught = 0;
  const weight = t.kind === 'manual' ? 0.5 + 0.5 * lens.credulity : 1, rate = TEXT_RATE[t.kind] * weight * (0.5 + lens.openness);
  for (const l of t.lines) {
    for (const [ref, f] of [[l.agent, l.fa], [l.patient, l.fp]] as const) {
      if (!h.known[ref]) { h.known[ref] = { form: [...f], receiptId: l.contactId }; touch(w, h, ref, SAL_FIRST); taught++; } else touch(w, h, ref, SAL_RECITED);
    }
    link(h, l.agent, l.patient); touch(w, h, l.agent, SAL_TEXT); touch(w, h, l.patient, SAL_TEXT);
    if (!l.marked) learnOrder(h, l.class, l.order === 'agent-first' ? 1 : -1, rate, w.ticks);
    if (l.compound && t.kind !== 'myth') {
      const c = ((h.compounds ??= {})[keyOf(l.agent, l.patient)] ??= { form: [], uses: 0, receiptId: l.contactId });
      if (!c.form.length) { c.form = [...l.form]; c.uses = Math.max(c.uses, COMPOUND_AT); taught++; }
    }
    // Only a manual states the marker outright.
    if (l.marked && t.kind === 'manual' && l.form.length > 1) {
      const m = ((h.markers ??= {})[l.pk] ??= { unit: '', uses: 0 });
      if (!m.unit) { m.unit = l.form[l.form.length - 1]!; m.uses = Math.max(m.uses, MARKER_AT); taught++; }
    }
  }
  void perf;
  return taught;
}

/** After a contact: the actor may set down a text, and may perform one she holds to her listener and the children about. */
export function codex(w: NativeCivilization, actor: NativePerson, listener: NativePerson, _e: NativeReceipt, kinds: Map<string, string>) {
  const r = rng(hash(`${w.descent.seed}:codex:${w.ticks}`));
  const lens = lensOf(w, actor);
  if (r() < COMPOSE_CHANCE * (0.5 + lens.reflexivity) && (w.codex?.length ?? 0) < TEXT_CAP) {
    const t = compose(w, actor, kinds, r);
    if (t) {
      (w.codex ??= []).push(t); actor.texts = [...(actor.texts ?? []), t.id];
      w.records.push({ id: t.id, parents: [actor.id, ...t.lines.map(l => l.contactId)], step: w.ticks, domain: 'usage', process: `a ${t.kind} set down from what was said and understood`,
        parts: ['template', 'tether'], values: { lines: t.lines.length }, reason: 'What a speaker has been understood saying is gathered into a fixed text, so it can be performed again without her.' });
    }
  }
  const held = actor.texts ?? []; if (!held.length || r() >= PERFORM_CHANCE) return;
  const byId = new Map((w.codex ?? []).map(t => [t.id, t])), t0 = byId.get(held[Math.floor(r() * held.length)]!); if (!t0) return;
  const t = slip(w, t0, actor, r);
  if (t !== t0) actor.texts = [...held, t.id];
  const audience = [listener, ...w.people.filter(c => c.diedAt === undefined && c.siteId === actor.siteId && c.id !== actor.id && c.id !== listener.id && juvenile(c, w.ticks) && r() < OVERHEAR)];
  t.performed++;
  for (const h of audience) {
    t.taught += hear(w, h, t, actor);
    const lh = lensOf(w, h);
    if (!(h.texts ?? []).includes(t.id) && r() < 0.3 + 0.5 * lh.retention + (juvenile(h, w.ticks) ? 0.2 : 0)) h.texts = [...(h.texts ?? []), t.id];
  }
}

export interface CodexReport { texts: number; byKind: Record<TextKind, number>; variants: number; holders: number; performances: number; taught: number; mostCopied: number }
export function codexReport(w: NativeCivilization): CodexReport {
  const cx = w.codex ?? [], byKind = { song: 0, myth: 0, manual: 0 } as Record<TextKind, number>; for (const t of cx) byKind[t.kind]++;
  const held = new Map<string, number>(); for (const p of w.people) for (const id of p.texts ?? []) held.set(id, (held.get(id) ?? 0) + 1);
  return { texts: cx.length, byKind, variants: cx.filter(t => t.parentId).length, holders: w.people.filter(p => (p.texts ?? []).length).length, performances: cx.reduce((a, t) => a + t.performed, 0), taught: cx.reduce((a, t) => a + t.taught, 0), mostCopied: Math.max(0, ...held.values()) };
}
