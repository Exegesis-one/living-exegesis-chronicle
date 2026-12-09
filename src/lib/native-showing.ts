// The showing game (default off, `SHOWING.on`; needs ENCOUNTERS.on for what has lately been in view). Before there is a clause there is pointing:
// she turns to the thing that is in view at her place (what was lately found, hunted or made her ill there), points at it, and says her word for it if she holds
// one, or makes a noise if she does not. Nothing is said about it; the one beside her works it out from where the hand points and from what is said.
//  - The listener looks where she points (POINT), or at some other thing in view (a misreading, which happens often).
//  - A word said over a thing she has no word for is kept as a guess, firmer each time the same sound comes with the same thing, until it is held (LEARN).
//  - A sound that sits ill (she holds it, or guesses it, for another thing) is a failure she notices: she asks (points and says it again, ASK), and is set right.
//    If she does not ask, a wrong guess may harden and she learns the word badly, until a later showing contradicts it.
// A word she has no way to learn from the sound alone she can still learn from the pointing. Rates are this engine's posits, bounded.
import { nativeConcepts, type NativeCivilization, type NativePerson } from './native-civilization';
import { hash, rng } from './library';
import { juvenile } from './native-grammar';

export const SHOWING = { on: false, P: 0.2, POINT: 0.8, CONF0: 0.35, STEP: 0.25, LEARN: 0.7, ASK: 0.7, WINDOW: 800, TEACH: 0.6, CHILD: 2, ACTS: true, COIN: 3, COIN_EV: 1, CONFORM: 0.15, OPEN: false, PLAY: 0.02, RARE: 6, FASHION: 1.5, FRESH: 2000 };
export const SHSTATS = { shows: 0, play: 0, fashion: 0, borrowed: 0, acts: 0, coined: 0, conformed: 0, combos: 0, taught: 0, childLearned: 0, skipped: 0, noise: 0, said: 0, confirmed: 0, rival: 0, guessed: 0, hardened: 0, learned: 0, learnedWrong: 0, misread: 0, clash: 0, asked: 0, left: 0, log: [] as { tick: number; from: string; to: string; topic: string; sound: string; seen: string; out: string }[] };
const WEIGHT: Record<string, number> = { ill: 3, hunted: 2, found: 2 };
/** Within one unit of each other: the same word in a near form. (Also in native-talk.ts; kept here so this file loads on its own.) */
function near(a: string[], b: string[]): boolean {
  if (a.join('|') === b.join('|')) return true; if (Math.max(a.length, b.length) < 3) return false; /* one change in a one- or two-sound word is a different word */ if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) return a.filter((x, i) => x !== b[i]).length <= 1;
  const [s, l] = a.length < b.length ? [a, b] : [b, a]; for (let i = 0; i < l.length; i++) if (l.filter((_, j) => j !== i).join('|') === s.join('|')) return true; return false;
}
/** What she holds for a thing, or for an act (`act:hunt`...), kept apart from her words for things. */
/** Words for doings and happenings (act:hunt, ev:death:age, ev:deed:steal...) are kept apart from words for things. */
const isEv = (ref: string) => ref.startsWith('act:') || ref.startsWith('ev:');
const holds = (p: NativePerson, ref: string) => isEv(ref) ? p.verbs?.[ref]?.form : p.known[ref]?.form;
const nameOf = (p: NativePerson, id: string) => p.known[`name:${id}`]?.form;
/** A playful change to a word: one sound swapped for another she has heard, or one added. */
function variant(p: NativePerson, f: string[], r: () => number): string[] | undefined {
  const pool = [...new Set(Object.values(p.known).flatMap(k => k.form))]; if (!pool.length) return undefined;
  const u = pool[Math.floor(r() * pool.length)]!, i = Math.floor(r() * (f.length + 1)), v = r() < 0.5 && f.length > 1 ? f.map((x, j) => (j === Math.min(i, f.length - 1) ? u : x)) : [...f.slice(0, i), u, ...f.slice(i)];
  return v.join('|') === f.join('|') ? undefined : v;
}
function keep(q: NativePerson, ref: string, f: string[], from: string, tick: number) {
  if (isEv(ref)) (q.verbs ??= {})[ref] = { form: f, from, at: tick };
  else q.known[ref] = { form: f, receiptId: `show:${tick}`, heard: true, from };
}
const form = (f: string[]) => f.join(' ');
/** The noise she makes when she holds no word: one of the sounds her own people already use (the units in the words she holds, else her neighbours'), steady for her and the thing. */
function cry(w: NativeCivilization, p: NativePerson, topic: string): string[] {
  const units = [...new Set([...Object.values(p.known), ...w.people.filter(z => z.siteId === p.siteId).flatMap(z => Object.values(z.known))].flatMap(k => k.form))].sort();
  if (!units.length) return ['?'];
  // a sound already used for some other doing or happening among those about her is not taken for this one
  const used = new Set(w.people.filter(z => z.siteId === p.siteId).flatMap(z => Object.entries(z.verbs ?? {}).filter(([k]) => k !== topic).map(([, v]) => form(v.form))));
  for (let k = 0; k < 12; k++) { const f = [units[hash(`cry:${p.id}:${topic}:${k}`) % units.length]!]; if (!used.has(form(f))) return f; }
  return [units[hash(`cry:${p.id}:${topic}`) % units.length]!];
}
/** Everyday doing seen at a place, kept short (the encounter log keeps only what was notable: a first find, an illness). Gathering is the commonest act and has to be in view. */
export function noteSighting(w: NativeCivilization, kind: string, p: NativePerson, ref?: string) {
  if (!SHOWING.on) return; const ring = (w.sightings ??= []); ring.push({ t: w.ticks, k: kind, site: p.siteId, who: p.id, ...(ref ? { ref } : {}) });
  // everyday acts crowd the ring in a few ticks; happenings (births, deaths, deeds) are rare and are kept in their own share of it
  const ev = kind.startsWith('ev:'), cap = ev ? 200 : 300; let n = 0; for (const g of ring) if (g.k.startsWith('ev:') === ev) n++;
  if (ev) teachAt(w, kind, p);
  if (n > cap) { const i = ring.findIndex(g => g.k.startsWith('ev:') === ev); if (i >= 0) ring.splice(i, 1); }
}
/** A happening comes round again: those who have a word for it say it in front of the ones who have none (the young first), who take it in as they would a showing. */
function teachAt(w: NativeCivilization, kind: string, at: NativePerson) {
  const here = w.people.filter(z => z.siteId === at.siteId && z.diedAt === undefined && z !== at), tally = new Map<string, { f: string[]; n: number; from: string }>();
  for (const z of here) { const f = holds(z, kind); if (f) { const e = tally.get(form(f)) ?? tally.set(form(f), { f, n: 0, from: z.id }).get(form(f))!; e.n++; } }
  const top = [...tally.values()].sort((a, b) => b.n - a.n)[0]; if (!top) return;
  for (const z of here) { if (holds(z, kind)) continue; const gs = (z.guess ??= {}), g = gs[kind]; SHSTATS.taught++;
    if (g && near(g.form, top.f)) g.conf += SHOWING.STEP * (juvenile(z, w.ticks) ? SHOWING.CHILD : 1) * (1 - g.conf); else gs[kind] = { form: top.f, conf: SHOWING.CONF0, n: 1, from: top.from };
    const h = gs[kind]!; if (h.conf >= SHOWING.LEARN) { keep(z, kind, h.form, h.from, w.ticks); delete gs[kind]; SHSTATS.learned++; } }
}
const actor = new Map<string, string>();
function inView(w: NativeCivilization, siteId: string, tick: number): Map<string, number> {
  const out = new Map<string, number>(), es = w.encounters ?? []; actor.clear();
  for (const g of w.sightings ?? []) if (g.site === siteId && tick - g.t <= SHOWING.WINDOW) { const a = g.k.startsWith('ev:') ? g.k : `act:${g.k}`; out.set(a, (out.get(a) ?? 0) + (a.startsWith('ev:do:') ? 1 : a.startsWith('ev:') ? SHOWING.RARE : 1)); if (!actor.has(a)) actor.set(a, g.who); if (g.ref) out.set(g.ref, (out.get(g.ref) ?? 0) + 1); }
  for (let i = es.length - 1; i >= 0; i--) { const e = es[i]!; if (tick - e.t > SHOWING.WINDOW) break;
    if (SHOWING.ACTS && e.site === siteId) { const a = `act:${e.why === 'sick' ? 'ill' : e.k}`; out.set(a, (out.get(a) ?? 0) + 1.5); if (!actor.has(a)) actor.set(a, e.who[0]!); }
    if (e.site === siteId && e.ref) out.set(e.ref, (out.get(e.ref) ?? 0) + (e.why === 'sick' ? WEIGHT.ill! : e.why === 'first' ? WEIGHT.found! : e.k === 'hunt' && e.out === 1 ? WEIGHT.hunted! : 1)); }
  return out;
}
const pick = (m: Map<string, number>, r: () => number, not?: string): string | undefined => {
  const es = [...m].filter(([k]) => k !== not), tot = es.reduce((a, [, v]) => a + v, 0); if (!tot) return undefined;
  let x = r() * tot; for (const [k, v] of es) { x -= v; if (x <= 0) return k; } return es.at(-1)![0];
};
export function stepShowing(w: NativeCivilization, tick: number) {
  if (!SHOWING.on) return; if (SHOWING.OPEN) seeDoing(w, tick);
  const r = rng(hash(`${w.descent.seed}:show:${tick}`)), by = new Map<string, NativePerson[]>();
  for (const p of w.people) if (p.diedAt === undefined) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const [siteId, here] of by) {
    if (here.length < 2) continue; const view = inView(w, siteId, tick); if (!view.size) continue;
    for (const p of here) {
      if (r() >= SHOWING.P) continue;
      // Where words are already in place the game is a lesson: the grown show the young, who lack the words. Between those who both hold a word there is nothing to show.
      const kids = juvenile(p, w.ticks) ? [] : here.filter(z => z !== p && juvenile(z, w.ticks)), lesson = kids.length > 0 && r() < SHOWING.TEACH;
      const q = lesson ? (kids.find(z => z.parentIds?.includes(p.id) && r() < 0.7) ?? kids[Math.floor(r() * kids.length)]!) : here.filter(z => z.id !== p.id)[Math.floor(r() * (here.length - 1))]!;
      const lacking = new Map([...view].filter(([k]) => !holds(q, k) && holds(p, k)));
      const topic = lesson && lacking.size ? pick(lacking, r) : pick(view, r); if (!topic) continue;
      if (holds(p, topic) && holds(q, topic) && near(holds(p, topic)!, holds(q, topic)!)) { SHSTATS.skipped++; continue; }
      if (lesson) SHSTATS.taught++;
      // For the fun of it: she tries a new way of saying a word she already has (a change of a sound, a lengthening), unprompted by need. It may catch on.
      if (isEv(topic) && holds(p, topic) && r() < SHOWING.PLAY) { const v = variant(p, holds(p, topic)!, r); if (v) { (p.verbs ??= {})[topic] = { form: v, from: p.id, at: tick, play: true }; SHSTATS.play++; } }
      const held = holds(p, topic), sound = [...(held ?? cry(w, p, topic))]; SHSTATS.shows++;
      let seen = topic; if (r() >= SHOWING.POINT) { const o = pick(view, r, topic); if (o) { seen = o; SHSTATS.misread++; } }
      let out = '';
      if (!held) {
        SHSTATS.noise++; out = 'noise';
        // A sound she keeps making over the same act becomes her word for it (a verb has no naming game of its own to start from).
        if (isEv(topic)) {
          // She does not make up a sound while those about her already have one: she takes what most of them say (what she overhears, and asks about), and only if no one has a word does she keep her own sound until it is a word.
          const tally = new Map<string, { f: string[]; n: number; from: string }>(); for (const z of here) { const f = z !== p && holds(z, topic); if (f) { const e = tally.get(form(f)) ?? tally.set(form(f), { f, n: 0, from: z.id }).get(form(f))!; e.n++; } }
          const top = [...tally.values()].sort((a, b) => b.n - a.n)[0], gs = (p.guess ??= {});
          if (top) { SHSTATS.borrowed++; const g = gs[topic]; if (g && near(g.form, top.f)) g.conf += SHOWING.STEP * (juvenile(p, tick) ? SHOWING.CHILD : 1) * (1 - g.conf); else gs[topic] = { form: top.f, conf: SHOWING.CONF0, n: 1, from: top.from }; const h = gs[topic]!; if (h.conf >= SHOWING.LEARN) { keep(p, topic, h.form, h.from, tick); delete gs[topic]; SHSTATS.learned++; out = 'borrowed+held'; } else out = 'borrowing'; }
          else { const o = (gs[`own:${topic}`] ??= { form: cry(w, p, topic), conf: 0, n: 0, from: p.id }); if (++o.n >= (topic.startsWith('ev:') ? SHOWING.COIN_EV : SHOWING.COIN)) { (p.verbs ??= {})[topic] = { form: o.form, from: p.id, at: tick }; delete gs[`own:${topic}`]; SHSTATS.coined++; out = 'coined'; } }
        }
      } else {
        SHSTATS.said++; if (isEv(topic)) SHSTATS.acts++; const mine = holds(q, seen), gs = (q.guess ??= {});
        // a sound she holds (or guesses) for some other thing than the one she is looking at does not fit: she notices
        const all: [string, string[]][] = [...Object.entries(q.known).map(([k, v]) => [k, v.form] as [string, string[]]), ...Object.entries(q.verbs ?? {}).map(([k, v]) => [k, v.form] as [string, string[]]), ...Object.entries(gs).filter(([k]) => !k.startsWith('own:')).map(([k, v]) => [k, v.form] as [string, string[]])];
        const clash = all.find(([k, f]) => k !== seen && near(f, held))?.[0];
        if (clash && seen !== topic) {
          SHSTATS.clash++;
          if (r() < SHOWING.ASK) { SHSTATS.asked++; seen = topic; out = 'asked'; delete gs[clash]; }
          else { SHSTATS.left++; out = 'left'; }
        }
        if (!out) {
          if (mine) {
            if (near(mine, held)) { SHSTATS.confirmed++; out = 'confirmed'; }
            else { SHSTATS.rival++; out = 'rival'; { const fresh = (p.verbs?.[seen]?.at ?? -1e9) > tick - SHOWING.FRESH, nh = here.filter(z => z !== q && holds(z, seen) && near(holds(z, seen)!, held)).length, nm = here.filter(z => z !== q && holds(z, seen) && near(holds(z, seen)!, mine)).length; if (r() < Math.min(0.9, SHOWING.CONFORM * (juvenile(q, tick) ? SHOWING.CHILD : 1) * (fresh ? SHOWING.FASHION : 1) * (1 + 4 * nh / (nh + nm + 1)))) { if (fresh) SHSTATS.fashion++; keep(q, seen, held, p.id, tick); SHSTATS.conformed++; out = 'conformed'; } } }
          } else { const g = gs[seen]; if (g && near(g.form, held)) { g.conf += SHOWING.STEP * (juvenile(q, tick) ? SHOWING.CHILD : 1) * (1 - g.conf); g.n++; out = 'firmer'; } else if (g && g.conf - SHOWING.STEP > 0) { g.conf -= SHOWING.STEP; out = 'doubt'; } else { gs[seen] = { form: held, conf: SHOWING.CONF0, n: 1, from: p.id }; SHSTATS.guessed++; out = 'guess'; } }
        }
        const g = gs[seen];
        if (g && g.conf >= SHOWING.LEARN && !holds(q, seen)) { keep(q, seen, g.form, g.from, tick); delete gs[seen]; SHSTATS.learned++; if (juvenile(q, tick)) SHSTATS.childLearned++; if (seen !== topic) SHSTATS.learnedWrong++; out += '+held'; }
        // said of someone doing it: her word for the act, then the name of the one, so two things are said at once
        const who = actor.get(topic), nm = who && isEv(topic) ? nameOf(p, who) : undefined; if (nm) { SHSTATS.combos++; sound.push(...nm); }
      }
      if (SHSTATS.log.length < 80 || r() < 0.01) { const rec = { tick, from: p.name, to: q.name, topic, sound: form(sound), seen, out }; if (SHSTATS.log.length < 80) SHSTATS.log.push(rec); else SHSTATS.log[Math.floor(r() * 80)] = rec; }
    }
  }
}

/** What the player meets when she turns to them: she speaks in English (she is fluent) about a word of hers, from the record of where it came from: that she made the sound herself, or had it from someone, who else says it, who says another. No stage direction; only her telling. */
export function showOpening(w: NativeCivilization, p: NativePerson): { segments: { text: string }[]; sourceIds: string[]; topic: string } | null {
  if (!SHOWING.on) return null; const view = inView(w, p.siteId, w.ticks); if (!view.size) return null;
  const r = rng(hash(`${w.descent.seed}:${p.id}:showplayer`)), topic = pick(view, r); if (!topic) return null;
  const ACT: Record<string, string> = new Proxy({ 'act:hunt': 'hunting', 'act:gather': 'gathering food', 'act:ill': 'falling ill', 'ev:birth': 'a child being born' } as Record<string, string>, { get: (t, k: string) => t[k] ?? (k.startsWith('ev:do:') ? `someone ${k.slice(6)}` : k.startsWith('ev:death:') ? `a death (${k.slice(9)})` : k.startsWith('ev:deed:') ? `someone doing ${k.slice(8)}` : undefined) });
  const thing = isEv(topic) ? ACT[topic] : nativeConcepts(w).get(topic)?.describe; if (!thing) return null;
  const held = holds(p, topic), meta = isEv(topic) ? p.verbs?.[topic] : p.known[topic];
  const kin = w.people.filter(z => z !== p && z.diedAt === undefined && z.siteId === p.siteId), same = kin.filter(z => holds(z, topic) && near(holds(z, topic)!, held ?? ['\0'])), other = kin.find(z => holds(z, topic) && held && !near(holds(z, topic)!, held));
  const from = meta?.from ? w.people.find(z => z.id === meta.from) : undefined, small = meta && 'at' in meta && p.bornAt !== undefined && (meta as { at: number }).at - p.bornAt < 600;
  const L: string[] = [];
  if (!held) { L.push(`I have no word for ${thing}. When I want to speak of it I point, and make a sound, like this: "${form(cry(w, p, topic))}".`); }
  else {
    L.push(`For ${thing} I say "${form(held)}".`);
    if (from === p) L.push(same.length ? `I made that sound myself, and ${same.length === 1 ? `${same[0]!.name} has` : `${same.length} others here have`} taken it up.` : `I made that sound myself; few here say it as I do.`);
    else if (from) L.push(`I had it from ${from.name}${small ? ' when I was small' : ''}.`);
    if (meta && 'play' in meta && meta.play) L.push(`I made that one up for the fun of it, and see if it catches.`);
    if (other) L.push(`${other.name} says "${form(holds(other, topic)!)}" instead.`);
  }
  return { segments: [{ text: L.join(' ') }], sourceIds: [`show:${p.id}:${topic}`], topic };
}

/** With SHOWING.OPEN the clause reads her small words (tier 1 and up) from what she has learned by pointing, not from the hand-made list: a slot is whatever doing she has a word for (`ev:do:greet`, `act:hunt`...). */
const ALIAS: Record<string, string[]> = { hunted: ['act:hunt', 'ev:do:hunted'], ill: ['act:ill', 'ev:do:ill'], take: ['ev:deed:steal', 'ev:deed:take', 'ev:deed:raid', 'ev:deed:skim', 'ev:deed:hoard'], hurt: ['ev:deed:injure', 'ev:deed:poison'], foul: ['ev:deed:befoul'], sicken: ['ev:deed:infect'], accuse: ['ev:deed:accuse'], give: ['ev:do:share', 'ev:do:feast'] };
export function openSlot(p: NativePerson, slot: string): { f: string[]; ref: string } | undefined {
  if (!SHOWING.OPEN) return undefined;
  for (const k of ALIAS[slot] ?? [`ev:do:${slot}`]) { const v = p.verbs?.[k]; if (v) return { f: v.form, ref: `open:${slot}` }; }
  return undefined;
}
/** What was done in everyday life at a place since last looked: each doing is something seen, and so something to point at. */
function seeDoing(w: NativeCivilization, tick: number) {
  const last = w.showSeen ?? tick - 16; w.showSeen = tick;
  for (const p of w.people) if (p.diedAt === undefined) for (const x of p.dayRing ?? []) if (x.t > last && x.t <= tick) noteSighting(w, `ev:do:${x.how ? `do:${x.how}` : x.kind}`, p);
}
