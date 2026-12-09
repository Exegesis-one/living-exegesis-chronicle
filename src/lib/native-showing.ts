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

export const SHOWING = { on: false, P: 0.2, POINT: 0.8, CONF0: 0.35, STEP: 0.25, LEARN: 0.7, ASK: 0.7, WINDOW: 800, TEACH: 0.6, CHILD: 2 };
export const SHSTATS = { shows: 0, taught: 0, childLearned: 0, skipped: 0, noise: 0, said: 0, confirmed: 0, rival: 0, guessed: 0, hardened: 0, learned: 0, learnedWrong: 0, misread: 0, clash: 0, asked: 0, left: 0, log: [] as { tick: number; from: string; to: string; topic: string; sound: string; seen: string; out: string }[] };
const WEIGHT: Record<string, number> = { ill: 3, hunted: 2, found: 2 };
/** Within one unit of each other: the same word in a near form. (Also in native-talk.ts; kept here so this file loads on its own.) */
function near(a: string[], b: string[]): boolean {
  if (a.join('|') === b.join('|')) return true; if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) return a.filter((x, i) => x !== b[i]).length <= 1;
  const [s, l] = a.length < b.length ? [a, b] : [b, a]; for (let i = 0; i < l.length; i++) if (l.filter((_, j) => j !== i).join('|') === s.join('|')) return true; return false;
}
const form = (f: string[]) => f.join(' ');
/** The noise she makes when she holds no word: one of the sounds her own people already use (the units in the words she holds, else her neighbours'), steady for her and the thing. */
function cry(w: NativeCivilization, p: NativePerson, topic: string): string[] {
  const units = [...new Set([...Object.values(p.known), ...w.people.filter(z => z.siteId === p.siteId).flatMap(z => Object.values(z.known))].flatMap(k => k.form))].sort();
  return units.length ? [units[hash(`cry:${p.id}:${topic}`) % units.length]!] : ['?'];
}
function inView(w: NativeCivilization, siteId: string, tick: number): Map<string, number> {
  const out = new Map<string, number>(), es = w.encounters ?? [];
  for (let i = es.length - 1; i >= 0; i--) { const e = es[i]!; if (tick - e.t > SHOWING.WINDOW) break; if (e.site === siteId && e.ref) out.set(e.ref, (out.get(e.ref) ?? 0) + (e.why === 'sick' ? WEIGHT.ill! : e.why === 'first' ? WEIGHT.found! : e.k === 'hunt' && e.out === 1 ? WEIGHT.hunted! : 1)); }
  return out;
}
const pick = (m: Map<string, number>, r: () => number, not?: string): string | undefined => {
  const es = [...m].filter(([k]) => k !== not), tot = es.reduce((a, [, v]) => a + v, 0); if (!tot) return undefined;
  let x = r() * tot; for (const [k, v] of es) { x -= v; if (x <= 0) return k; } return es.at(-1)![0];
};
export function stepShowing(w: NativeCivilization, tick: number) {
  if (!SHOWING.on) return;
  const r = rng(hash(`${w.descent.seed}:show:${tick}`)), by = new Map<string, NativePerson[]>();
  for (const p of w.people) if (p.diedAt === undefined) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const [siteId, here] of by) {
    if (here.length < 2) continue; const view = inView(w, siteId, tick); if (!view.size) continue;
    for (const p of here) {
      if (r() >= SHOWING.P) continue;
      // Where words are already in place the game is a lesson: the grown show the young, who lack the words. Between those who both hold a word there is nothing to show.
      const kids = juvenile(p, w.ticks) ? [] : here.filter(z => z !== p && juvenile(z, w.ticks)), lesson = kids.length > 0 && r() < SHOWING.TEACH;
      const q = lesson ? (kids.find(z => z.parentIds?.includes(p.id) && r() < 0.7) ?? kids[Math.floor(r() * kids.length)]!) : here.filter(z => z.id !== p.id)[Math.floor(r() * (here.length - 1))]!;
      const lacking = new Map([...view].filter(([k]) => !q.known[k] && p.known[k]));
      const topic = lesson && lacking.size ? pick(lacking, r) : pick(view, r); if (!topic) continue;
      if (p.known[topic] && q.known[topic] && near(p.known[topic]!.form, q.known[topic]!.form)) { SHSTATS.skipped++; continue; }
      if (lesson) SHSTATS.taught++;
      const held = p.known[topic]?.form, sound = held ?? cry(w, p, topic); SHSTATS.shows++;
      let seen = topic; if (r() >= SHOWING.POINT) { const o = pick(view, r, topic); if (o) { seen = o; SHSTATS.misread++; } }
      let out = '';
      if (!held) { SHSTATS.noise++; out = 'noise'; }
      else {
        SHSTATS.said++; const mine = q.known[seen]?.form, gs = (q.guess ??= {});
        // a sound she holds (or guesses) for some other thing than the one she is looking at does not fit: she notices
        const clash = Object.entries(q.known).find(([k, v]) => k !== seen && near(v.form, held))?.[0] ?? Object.entries(gs).find(([k, v]) => k !== seen && near(v.form, held))?.[0];
        if (clash && seen !== topic) {
          SHSTATS.clash++;
          if (r() < SHOWING.ASK) { SHSTATS.asked++; seen = topic; out = 'asked'; delete gs[clash]; }
          else { SHSTATS.left++; out = 'left'; }
        }
        if (!out) {
          if (mine) { if (near(mine, held)) { SHSTATS.confirmed++; out = 'confirmed'; } else { SHSTATS.rival++; out = 'rival'; } }
          else { const g = gs[seen]; if (g && near(g.form, held)) { g.conf += SHOWING.STEP * (juvenile(q, tick) ? SHOWING.CHILD : 1) * (1 - g.conf); g.n++; out = 'firmer'; } else if (g && g.conf - SHOWING.STEP > 0) { g.conf -= SHOWING.STEP; out = 'doubt'; } else { gs[seen] = { form: held, conf: SHOWING.CONF0, n: 1, from: p.id }; SHSTATS.guessed++; out = 'guess'; } }
        }
        const g = gs[seen];
        if (g && g.conf >= SHOWING.LEARN && !q.known[seen]) { q.known[seen] = { form: g.form, receiptId: `show:${tick}`, heard: true, from: g.from }; delete gs[seen]; SHSTATS.learned++; if (juvenile(q, tick)) SHSTATS.childLearned++; if (seen !== topic) SHSTATS.learnedWrong++; out += '+held'; }
      }
      if (SHSTATS.log.length < 80 || r() < 0.01) { const rec = { tick, from: p.name, to: q.name, topic, sound: form(sound), seen, out }; if (SHSTATS.log.length < 80) SHSTATS.log.push(rec); else SHSTATS.log[Math.floor(r() * 80)] = rec; }
    }
  }
}

/** What the player meets when she turns to them: she points at what is in view at her place, and says her word for it or makes a noise. Only what she does is told; what it means is the player's to work out. */
export function showOpening(w: NativeCivilization, p: NativePerson): { segments: { text: string }[]; sourceIds: string[]; topic: string } | null {
  if (!SHOWING.on) return null; const view = inView(w, p.siteId, w.ticks); if (!view.size) return null;
  const r = rng(hash(`${w.descent.seed}:${p.id}:showplayer`)), topic = pick(view, r); if (!topic) return null;
  const thing = nativeConcepts(w).get(topic)?.describe; if (!thing) return null;
  const held = p.known[topic]?.form, sound = form(held ?? cry(w, p, topic));
  const text = held ? `*${p.name} points at the ${thing} and says, "${sound}", watching you.*` : `*${p.name} points at the ${thing} and makes a sound, "${sound}", watching you.*`;
  return { segments: [{ text }], sourceIds: [`show:${p.id}:${topic}`], topic };
}
