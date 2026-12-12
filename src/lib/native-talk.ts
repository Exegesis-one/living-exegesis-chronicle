// People tell each other things, and what they tell is what changes a place (default off, `TALK.on`; needs SLOTS.on for the words).
// A person who has a reason to speak (native-telling.ts) picks a listener of her place she is easy with, says a deed or a custom in her own words, and the listener
// takes what she can from it: she understands a word only if she holds it in a near form (so dialect is felt as incomprehension), she hears a "not" only if she has the word
// for it (and a custom misheard without its "not" is heard as a practice), and she believes it as far as she trusts the speaker, the stance it came in, and whether it was
// seen or only told (and each hand it passed through). What she takes she keeps (`heard`), may tell on, and acts on: a believed blame sours her toward the one named, a
// believed teaching sets the custom firmer in her, a boast earns the boaster standing, a plea or a warning is kept. Each retelling can lose the doer or the reason, so a story
// shrinks and shifts as it goes (Allport & Postman 1947; Bartlett 1932). Nothing is told that the record does not hold, apart from the lies the record already marks.
// Rates are this engine's own posits, bounded; the tellers' reasons are posits too (native-telling.ts).
import { openSlot } from './native-showing';
import { TOLD, mayTell, noteTold, sinceSpoke } from './native-told';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { tellings, tell, type Telling, type Stance } from './native-telling';
import { credence } from './native-claims';
import { slight, } from './native-grievance';
import { lensOf } from './native-inner';
import { acclaimTo, ACCLAIM } from './native-acclaim';
import { SLOTS } from './native-slots';
import { hash, rng } from './library';
import { recordAttributedView, recordReasonAct, type ReasonActKind } from './native-reasons';

/** What hearing of an ordinary act does to what the hearer thinks of the one who did it (posit): a lie, a theft, a tease, a taking, two faces lower it; a gift, a feast, a pleasing raise it. */
const BADDAY: Record<string, number> = { fib: -1, filch: -1, tease: -0.7, switch: -0.8, levy: -0.8, watch: -0.2, judge: 0 };
const GOODDAY: Record<string, number> = { share: 0.5, feast: 0.7, learn: 0.2, please: 0.3, hire: 0.1, greet: 0.1, fair: 0.4 };
/** Meaning from context (default off, `CONTEXT.on`). People do not need every word to follow a line: what she can see, what has just happened where she stands, what she has lived herself, who is present, and what this kind of telling is usually about all narrow what a strange sound can mean (Quine 1960 on radical translation; Clark 1996 on common ground; Tomasello 2003 on reading intention; Gibson 1979). A word she does not hold, in a part of the telling that the context can carry, is read by a guess whose chance of being right is how much the context supports it; a right guess is a hunch about the word that firms with each fit and is kept once it has fitted twice; a guess that finds no support is not made, so what is far, long past or abstract stays not understood. Rates are posits. */
export const CONTEXT = { on: false, DRIFT: true, OUTCOME: 0.7, PLAUS: 0.6, WRONG: 0.6, EASE: 0.85, STEP: 0.35, LEARN: 0.7, VIEW: 0.35, LIVED: 0.3, SELF: 0.6, PRIOR: 0.15, NEAR: 120 };
export const CSTAT = { tries: 0, hits: 0, learned: 0, hardenedWrong: 0, fitted: 0, wrong: 0, misread: 0, dropped: 0, byGround: {} as Record<string, number>, noGround: 0 };
/** What a kind of telling is usually about: the small words it is likely to carry. */
const PRIOR: Record<string, string[]> = { warn: ['ill', 'hurt', 'took', 'here'], blame: ['took', 'hurt', 'gave'], teach: ['found', 'made'], boast: ['hunted', 'gave', 'found'], gossip: ['took', 'gave', 'saw', 'told'], justify: ['took', 'because'], plead: ['give', 'took'], confess: ['took', 'hurt'], praise: ['gave', 'hunted'], thank: ['gave'] };
export const TALK = { on: false, P: 0.12, MIN: 0.3, LOSS: 0.12, GRUDGE: 0.12, NORM: 0.08, AFF: 0.03, NEED: 0.6, CRED: 0.35 };
const reasonActOf = (stance: Stance): ReasonActKind => stance === 'justify' || stance === 'confess' || stance === 'teach' || stance === 'plead'
  ? 'reason' : stance === 'blame' || stance === 'deny' || stance === 'deflect' || stance === 'warn' ? 'challenge' : 'claim';
const SEENTOLD = new Set<string>();
export const TSTATS = { sameAgain: 0, talks: 0, understood: 0, partial: 0, failed: 0, negLost: 0, disbelieved: 0, believed: 0, newHeard: 0, retold: 0, maxHop: 0, grudge: 0, normUp: 0, normDown: 0, agentLost: 0, motiveLost: 0, crossSite: 0, byStance: {} as Record<string, number>, log: [] as { tick: number; from: string; to: string; stance: string; native: string; english: string; heard: string; cred: number }[] };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const aff = (w: NativeCivilization, a: string, b: string) => (w.affinity ?? {})[`${a}>${b}`] ?? 0;
/** Within one unit of each other: the same word in a near form (one unit changed, dropped or added). */
export function near(a: string[], b: string[]): boolean {
  if (a.join('|') === b.join('|')) return true; if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) return a.filter((x, i) => x !== b[i]).length <= 1;
  const [s, l] = a.length < b.length ? [a, b] : [b, a]; for (let i = 0; i < l.length; i++) if (l.filter((_, j) => j !== i).join('|') === s.join('|')) return true; return false;
}

/** Between the two of them, how much of what she said did he take, and did he hear the "not"? */
function understood(w: NativeCivilization, from: NativePerson, to: NativePerson, t: Telling, sp: ReturnType<typeof tell>, tick = 0, r?: () => number) {
  let ctxVerb = false, misread = false; const names = Object.entries(to.known).filter(([k]) => k.startsWith('name:')).map(([, v]) => v.form); let got = 0, total = 0, negOk = true, agentOk = !t.frame.agent || t.frame.agent === to.id;
  for (const k of sp.tokens) {
    total++; const ok = k.slot === 'name' ? names.some(f => near(f, k.form)) : (() => { const t = to.slots?.[k.slot] ?? openSlot(to, k.slot); return !!t && near(t.f, k.form); })();
    if (ok) got++; else if (k.slot === 'not') negOk = false;
    else if (CONTEXT.on && r && k.slot !== 'because' && k.slot !== 'not') {
      const key = k.form.join('|'), hn = (to.hunch ??= {})[key];
      if (hn) { // she holds a hunch for this sound: what follows is checked against it
        if (r() < CONTEXT.OUTCOME) { // the truth shows: what the telling was about is seen
          if (hn.slot === k.slot) { const was = hn.conf; hn.conf = Math.min(1, hn.conf + CONTEXT.STEP); if (was < CONTEXT.LEARN && hn.conf >= CONTEXT.LEARN) CSTAT.learned++; } else { hn.conf -= CONTEXT.STEP; if (hn.conf <= 0) { delete to.hunch![key]; CSTAT.dropped++; continue; } }
        } else if (CONTEXT.DRIFT && r() < support(w, to, t, hn.slot, tick).c) { // nothing settles it, but her reading looks plausible here: it firms
          const was = hn.conf; hn.conf = Math.min(1, hn.conf + CONTEXT.STEP * CONTEXT.PLAUS); if (was < CONTEXT.LEARN && hn.conf >= CONTEXT.LEARN) { CSTAT.learned++; if (hn.slot !== k.slot) CSTAT.hardenedWrong++; } }
        if (hn.conf >= CONTEXT.LEARN) { got++; if (hn.slot !== k.slot) { misread = true; CSTAT.misread++; } else { CSTAT.fitted++; if (k.slot === t.frame.pred) ctxVerb = true; } continue; }
      }
      const sp2 = support(w, to, t, k.slot === 'name' ? 'name' : k.slot, tick); if (k.slot === 'name' && !(t.frame.agent && w.people.find(x => x.id === t.frame.agent)?.siteId === to.siteId)) sp2.c = 0;
      if (sp2.c <= 0.05) { CSTAT.noGround++; continue; } CSTAT.tries++;
      if (r() < sp2.c * CONTEXT.EASE) { got++; CSTAT.hits++; for (const g of sp2.ground) CSTAT.byGround[g] = (CSTAT.byGround[g] ?? 0) + 1; if (!hn) to.hunch![key] = { slot: k.slot, conf: CONTEXT.STEP }; if (k.slot === t.frame.pred) ctxVerb = true; }
      else if (!hn && CONTEXT.DRIFT && r() < CONTEXT.WRONG) { const pool = [...(PRIOR[t.stance] ?? []), ...(w.sightings ?? []).filter(g => g.site === to.siteId).map(g => g.k.replace(/^act:|^ev:do:/, ''))].filter(x => x !== k.slot && x !== 'because' && x !== 'not' && x !== 'name'); if (pool.length) { to.hunch![key] = { slot: pool[Math.floor(r() * pool.length)]!, conf: CONTEXT.STEP }; CSTAT.wrong++; } }
    }
  }
  if (t.frame.agent && t.frame.agent !== from.id && sp.tokens.some(k => k.slot === 'name')) agentOk = agentOk || sp.tokens.filter(k => k.slot === 'name').some(k => names.some(f => near(f, k.form)));
  let verbOk = sp.tokens.some(k => k.slot === t.frame.pred) ? (() => { const x = to.slots?.[t.frame.pred] ?? openSlot(to, t.frame.pred); return !!x && near(x.f, (from.slots?.[t.frame.pred] ?? openSlot(from, t.frame.pred))?.f ?? ['\0']); })() : true;
  if (ctxVerb) verbOk = true;
  return { share: total ? got / total : 0, negOk, agentOk, verbOk, misread };
}

/** How much the listener's context supports a telling's word in slot `slot`, 0..1, and what the ground is. */
function support(w: NativeCivilization, to: NativePerson, t: Telling, slot: string, tick: number): { c: number; ground: string[] } {
  const f = t.frame, ground: string[] = []; let miss = 1; const add = (g: string, e: number) => { ground.push(g); miss *= 1 - e; };
  const near = f.siteId === to.siteId; if (near && slot === t.frame.pred) add('place', CONTEXT.VIEW); else if (near) add('place', CONTEXT.VIEW * 0.6);
  if (f.victims?.includes(to.id) || f.agent === to.id || f.patient === to.id) add('self', CONTEXT.SELF);
  for (const g of w.sightings ?? []) if (g.site === to.siteId && tick - g.t <= CONTEXT.NEAR && (g.k.includes(slot) || g.k.includes(f.dayHow ?? '\0'))) { add('seen', CONTEXT.VIEW); break; }
  const kind = slot === 'hunted' ? 'hunt' : slot === 'found' || slot === 'ill' ? 'gather' : undefined; if (kind && (w.encounters ?? []).some(e => e.k === kind && (e.who.includes(to.id) || e.with?.includes(to.id)) && (slot !== 'ill' || e.why === 'sick'))) add('lived', CONTEXT.LIVED);
  if ((PRIOR[t.stance] ?? []).includes(slot)) add('manner', CONTEXT.PRIOR);
  // far in time or only told of: the context carries less (what is long past or passed on by hearsay is not in view)
  const age = f.dayT !== undefined ? Math.exp(-Math.max(0, tick - f.dayT) / 600) : 1, hearsay = f.know === 'told' ? 0.6 : 1;
  return { c: (1 - miss) * age * hearsay, ground };
}
export function stepTalk(w: NativeCivilization, tick: number) {
  if (!TALK.on || !SLOTS.on || !w.mores) return;
  const r = rng(hash(`${w.descent.seed}:talk:${tick}`)), by = new Map<string, NativePerson[]>();
  for (const p of w.people) if (p.diedAt === undefined && p.slots) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const [siteId, here] of by) {
    if (here.length < 2) continue;
    for (const p of here) {
      if (r() >= TALK.P) continue;
      const ts = tellings(w, p, TOLD.on ? 12 : 3); if (!ts.length) continue;
      // she tells the one she is easiest with (warmth, kin), not just anyone
      const cand = here.filter(q => q.id !== p.id), wt = cand.map(q => 0.2 + c01(aff(w, p.id, q.id) / 1.6) + ((q.parentIds?.includes(p.id) || p.parentIds?.includes(q.id)) ? 0.3 : 0));
      let x = r() * wt.reduce((a, b) => a + b, 0), q = cand[0]!; for (let i = 0; i < cand.length; i++) { x -= wt[i]!; if (x <= 0) { q = cand[i]!; break; } }
      const t = ts.find(z => !q.heard?.[z.deedId ?? z.normId ?? ''] && (!TOLD.on || mayTell(p, q.id, z.deedId ?? z.normId ?? '', tick)) && r() < z.score);
      if (!t) { if (TOLD.on) { TOLD.STATS.drifted++; if (sinceSpoke(p, q.id, tick) < TOLD.AGAIN && r() < TOLD.DRIFT) { TOLD.STATS.remarked++; noteTold(p, q.id, '*', tick, 1); } else TOLD.STATS.silent++; } continue; } const key = t.deedId ?? t.normId ?? '';
      const sp = tell(w, p, t); if (!sp.native) continue;
      { const sk = `${p.id}>${q.id}:${key}`; if (SEENTOLD.has(sk)) TSTATS.sameAgain++; SEENTOLD.add(sk); }
      TSTATS.talks++; TSTATS.byStance[t.stance] = (TSTATS.byStance[t.stance] ?? 0) + 1;
      const u = understood(w, p, q, t, sp, tick, r); let note = '';
      if (TOLD.on) noteTold(p, q.id, key, tick, u.share >= 0.5 && u.verbOk ? u.share : 0);
      if (u.share < 0.5 || !u.verbOk) { TSTATS.failed++; note = 'not understood'; }
      else {
        u.share < 0.95 ? TSTATS.partial++ : TSTATS.understood++;
        const d = t.deedId ? w.mores.deeds.find(z => z.id === t.deedId) : undefined, n = t.normId ? w.mores.norms.find(z => z.id === t.normId) : undefined, l = lensOf(w, q);
        const prior = p.heard?.[key], hop = (prior?.hop ?? 0) + 1, told = t.frame.know === 'told' || !!prior, actor = d?.actor;
        // how far she believes it
        const mod: Record<Stance, number> = { blame: 1 - 0.6 * c01(aff(w, q.id, actor ?? '') / 1.6) + 0.5 * (q.grudge?.[actor ?? ''] ?? 0), justify: 0.8, deny: 0.5, deflect: 0.5, confess: 1, warn: 1, boast: 0.7, plead: 0.9, teach: 0.8, gossip: 0.8, thank: 1, praise: 0.9 };
        const cred = c01(credence(w, q.id, p.id) * Math.max(0.2, mod[t.stance]) * (told ? 0.8 : 1) * 0.9 ** (hop - 1) * (0.55 + 0.45 * l.credulity) * (1 - 0.3 * l.skepticism) * (u.misread ? 0.6 : 1));
        const evidenceId = t.deedId ?? t.normId;
        if (evidenceId) {
          const act = reasonActOf(t.stance), topic = t.deedId ? { kind: 'event' as const, ref: t.deedId } : { kind: 'concept' as const, ref: t.normId! };
          recordReasonAct(w, p.id, q.id, act, topic, [evidenceId], tick, u.share);
          recordAttributedView(q, p.id, topic, act, 'direct', [evidenceId], tick, u.share);
        }
        const agent = u.agentOk && (prior ? prior.agent : true) && r() >= TALK.LOSS * (1 - c01(2 * (p.grudge?.[actor ?? ''] ?? 0))), motive = !!d?.motive && (prior ? prior.motive : true) && r() >= TALK.LOSS;
        if (!agent && (prior?.agent ?? true)) TSTATS.agentLost++; if (!motive && d?.motive && (prior?.motive ?? true)) TSTATS.motiveLost++;
        if (cred < TALK.CRED) { TSTATS.disbelieved++; note = `doubted ${cred.toFixed(2)}`; if (aff(w, q.id, actor ?? '') > 0.6) w.affinity = { ...(w.affinity ?? {}), [`${q.id}>${p.id}`]: aff(w, q.id, p.id) - TALK.AFF }; }
        else {
          TSTATS.believed++; if (!q.heard?.[key]) TSTATS.newHeard++; if (prior) TSTATS.retold++; TSTATS.maxHop = Math.max(TSTATS.maxHop, hop); if (q.siteId !== d?.siteId && d) TSTATS.crossSite++;
          const was = q.heard?.[key]; (q.heard ??= {})[key] = { from: p.id, at: tick, stance: t.stance, cred: Math.max(was?.cred ?? 0, cred), hop: Math.min(was?.hop ?? 99, hop), n: (was?.n ?? 0) + 1, agent, motive }; note = `believed ${cred.toFixed(2)}`;
          const warm = TALK.AFF * cred * (1 + 2 * (actor && (q.grudge?.[actor] ?? 0) > 0.2 ? 1 : 0)); w.affinity = { ...(w.affinity ?? {}), [`${q.id}>${p.id}`]: aff(w, q.id, p.id) + warm };
          if (d && actor && actor !== q.id && agent && (t.stance === 'blame' || t.stance === 'gossip' || t.stance === 'warn')) { const amt = TALK.GRUDGE * cred * (t.stance === 'blame' ? 1 : t.stance === 'gossip' ? 0.5 : 0.3); slight(w, q, actor, amt, d.id); TSTATS.grudge += amt; }
          if (d && actor === q.id && t.stance === 'blame') slight(w, q, p.id, TALK.GRUDGE * 0.5, d.id); // told to her face
          if (n) { const up = u.negOk, dv = TALK.NORM * cred * (0.5 + l.credulity) * (up ? 1 : -0.5); n.strength = c01(n.strength + dv); n.times++; if (dv > 0) TSTATS.normUp += dv; else TSTATS.normDown -= dv; if (!up) TSTATS.negLost++; }
          { const dk = t.frame.day, ag = t.frame.agent; if (dk && ag && ag !== q.id && agent) { const tone = (BADDAY[dk] ?? (dk === 'persona' && /^(bully|scheme|accuse|guard)/.test(t.frame.src ?? '') ? -0.5 : GOODDAY[dk] ?? 0)); if (tone) { w.affinity = { ...(w.affinity ?? {}), [`${q.id}>${ag}`]: aff(w, q.id, ag) + TALK.AFF * 2 * tone * cred }; if (tone < 0 && q.feel) q.feel.threat.b = Math.min(1, q.feel.threat.b + 0.03 * cred); } } }
          if (t.stance === 'boast' && ACCLAIM.on) acclaimTo(w, q, p, 0.03 * cred);
          if (t.stance === 'confess') p.guilt = (p.guilt ?? 0) * 0.85;
          if (t.stance === 'blame' && (p.grudge?.[actor ?? ''] ?? 0) > 0) p.grudge = { ...p.grudge, [actor!]: (p.grudge![actor!] ?? 0) * 0.97 }; // saying it eases it a little
        }
      }
      if (q.siteId !== siteId) TSTATS.crossSite++;
      if (TSTATS.log.length < 60 || r() < 0.01) { const rec = { tick, from: p.name, to: q.name, stance: t.stance, native: sp.native, english: sp.english, heard: note, cred: 0 }; if (TSTATS.log.length < 60) TSTATS.log.push(rec); else TSTATS.log[Math.floor(r() * 60)] = rec; }
    }
  }
}
