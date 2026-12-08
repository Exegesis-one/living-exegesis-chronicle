// Why a person speaks. What she tells is not the record read out: it is what her own state gives her a reason to say, to this listener (a stranger, here),
// and how she puts it. A wronged person tells what was done to her and who did it, and leaves out the doer's reasons if they were good. A doer who was found out
// says why (if the reason was a fair one) or denies it, and one who was not found out keeps quiet unless guilt and openness together break her silence.
// Someone afraid warns; someone proud tells what she took; someone with little pleads; an elder or keeper of the common store teaches the custom;
// someone open and at ease with others passes on what is said. Nothing is added to the record: a denial is a lie the record shows (`lie`), and a deed nobody
// has reason to tell goes untold. Each reason is read off what the world already holds on her: grudge, guilt, drive, standing, store, office, lens.
// Weights are this engine's own posits (labelled), after the uses of testimony in Goffman (face-work), Trivers (self-deception and deceit) and Habermas (what a claim is for).
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Deed, DeedKind, Norm } from './native-deeds';
import { LIVED } from './native-encounters';
import { say, named, frameOfDeed, frameOfNorm, DAYPRED, type Frame, type Spoken } from './native-clause';
import { driveOf, fameNow } from './native-acclaim';
import { lensOf } from './native-inner';
import { grudgeOf } from './native-grievance';
import { TALK } from './native-talk';
import { hash } from './library';
import { dreadOf } from './native-dread';
import { TEMPER, gapsOf } from './native-temper';

export type Stance = 'blame' | 'justify' | 'deny' | 'confess' | 'warn' | 'boast' | 'plead' | 'teach' | 'gossip' | 'deflect' | 'thank' | 'praise';
export interface Motives { grievance: number; fear: number; shame: number; guilt: number; pride: number; need: number; office: number; fellowship: number }
export interface Telling { stance: Stance; why: keyof Motives; score: number; frame: Frame; deedId?: string; normId?: string; lie?: boolean }
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const HARM: DeedKind[] = ['infect', 'poison', 'raid', 'injure', 'befoul'];

/** What gives this person a reason to speak, each 0..1, read from what the world holds on her. */
/** How her temper bends what she has reason to say (native-temper.ts, native-greed.ts): the wary fear more, the vain and bold are proud, the eager are needy, the levied are aggrieved. */
const bend = (w: NativeCivilization, p: NativePerson) => { const g = gapsOf(w, p); return { fear: 0.5 * Math.max(0, g.threat), pride: 0.5 * Math.max(0, g.worth) + 0.4 * Math.max(0, g.prospect), need: 0.6 * Math.max(0, g.bid) + 0.3 * Math.max(0, -g.prospect), grievance: 0.4 * c01(Object.values(p.levied ?? {}).reduce((a, b) => a + b, 0)), fellowship: 0.2 * c01(p.bent?.['kind'] ?? 0) } };
export function motivesOf(w: NativeCivilization, p: NativePerson): Motives {
  const b = TEMPER.on ? bend(w, p) : { fear: 0, pride: 0, need: 0, grievance: 0, fellowship: 0 };
  const md = w.mores, lens = lensOf(w, p), grudges = Object.values(p.grudge ?? {}), mine = (md?.deeds ?? []).filter(d => d.actor === p.id), recent = (md?.deeds ?? []).filter(d => d.siteId === p.siteId && HARM.includes(d.kind) && w.ticks - d.tick < 4096).length;
  const victim = (md?.deeds ?? []).some(d => d.victims.includes(p.id)), owes = (md?.debts ?? []).filter(d => d.debtor === p.id && d.paid < d.owed).length;
  const mates = w.people.filter(q => q.diedAt === undefined && q.siteId === p.siteId), siteMean = mates.reduce((a, q) => a + (q.store ?? 0), 0) / Math.max(1, mates.length);
  const age = p.bornAt === undefined ? 1 : c01((w.ticks - p.bornAt) / 8192);
  return { grievance: c01(2 * Math.max(0, ...grudges) + b.grievance), fear: c01(b.fear + 0.5 * Math.min(1, recent / 8) + (victim ? 0.3 : 0) + 0.3 * (1 - lens.security) + 0.4 * dreadOf(p)), shame: c01(0.3 * mine.filter(d => d.found).length + 0.3 * owes),
    guilt: c01(p.guilt ?? 0), pride: c01(2 * driveOf(p) + 3 * fameNow(w, p) + b.pride), need: c01((siteMean - (p.store ?? 0)) / (siteMean + 0.5) + b.need), office: c01(0.6 * ((p.judged ?? 0) > 0 || (p.stewed ?? 0) > 0 ? 1 : 0) + 0.4 * age), fellowship: c01(lens.openness + b.fellowship) };
}

const normFor = (w: NativeCivilization, siteId: string, kind: DeedKind) => (w.mores?.norms ?? []).find(n => n.siteId === siteId && n.kind === kind)?.strength ?? 0;
const GOOD: Record<string, boolean> = { need: true, want: false, illness: true, careless: true, spite: false, rank: false };

/** What she has reason to tell, ranked. At most one telling per deed, and a stance is not repeated more than twice, so a person with one reason does not say only that. */
export function tellings(w: NativeCivilization, p: NativePerson, max = 5): Telling[] {
  const md = w.mores; if (!md) return []; const m = motivesOf(w, p), out: Telling[] = [], kin = (id: string) => { const q = w.people.find(x => x.id === id); return !!q && (q.parentIds?.includes(p.id) || p.parentIds?.includes(id) || (p.parentIds ?? []).some(x => q.parentIds?.includes(x))); };
  for (const d of md.deeds) {
    const mine = d.actor === p.id, vic = d.victims.includes(p.id), kinVic = d.victims.some(kin), here = d.siteId === p.siteId, seen = d.found && here, g = grudgeOf(p, d.actor), hd = p.heard?.[d.id];
    let fr = frameOfDeed(p, d, w.ticks);
    // With talk on, she only knows what she was in, saw, or was told: nobody is told of what she has no way to know, and what she was told is told as heard, with what was lost along the way lost.
    if (TALK.on && !mine && !vic && !kinVic && !seen) { if (!hd) continue; { const { because: _b, ...rest } = fr; fr = { ...(hd.motive ? fr : rest), know: 'told', actorKnown: hd.agent }; } }
    const add = (stance: Stance, why: keyof Motives, score: number, frame: Frame = fr, lie?: boolean) => { if (score > 0.05) out.push({ stance, why, score, frame, deedId: d.id, ...(lie ? { lie } : {}) }); };
    if (mine) {
      if (d.found) {
        if (d.said === 'denied') add('deny', 'shame', 0.5 + 0.5 * m.shame, { ...fr, neg: true, know: 'did' }, true);
        else if (d.said === 'blamed' && d.blamed) add('deflect', 'shame', 0.5 + 0.5 * m.shame, { ...fr, neg: true, know: 'did' }, true);
        else add('justify', 'shame', 0.35 + 0.6 * m.shame + (d.motive && GOOD[d.motive] ? 0.2 : 0));
        if (['take', 'steal', 'raid', 'skim', 'hoard'].includes(d.kind)) add('boast', 'pride', m.pride * 1.2 * (1 - 0.7 * normFor(w, d.siteId, d.kind)));
      } else add('confess', 'guilt', m.guilt * (0.3 + 0.7 * lensOf(w, p).openness) * 1.1);
    } else if (vic) { add('blame', 'grievance', 0.35 + 1.2 * g + 0.3 * m.grievance); if (['steal', 'raid', 'skim', 'take'].includes(d.kind)) add('plead', 'need', m.need * 0.9); }
    else if (kinVic && (d.found || !d.hidden)) { add('blame', 'grievance', 0.25 + 1.2 * g); add('warn', 'fear', m.fear * 0.8); }
    else if (seen) { add('warn', 'fear', 0.15 + 0.8 * m.fear); if (g > 0.15) add('blame', 'grievance', 0.2 + 1.2 * g); add('gossip', 'fellowship', 0.6 * m.fellowship); }
    else if (d.found || hd) add('gossip', 'fellowship', 0.4 * m.fellowship);
  }
  // The ordinary acts of the day that she did, was done to, or saw (native-days.ts): she boasts of her own gifts and marks, thanks who fed her, praises another's.
  for (const q of w.people) if (q.diedAt === undefined && q.siteId === p.siteId) for (const x of q.dayRing ?? []) {
    const dp = DAYPRED[x.kind]; if (!dp || x.t < w.ticks - 1200 || ((x.kind === 'feasted' || x.kind === 'levied' || x.kind === 'hired' || x.kind === 'judged' || x.kind === 'taught') && q.id !== p.id) || (x.kind === 'switch' && q.id === p.id) || (x.kind === 'fair' && q.id === p.id)) continue; const pred = x.kind === 'learn' ? 'learn' : x.how ? `do:${x.how}` : dp.pred; const key = `day:${q.id}:${x.t}:${x.kind}`, mine = q.id === p.id && x.kind !== 'feasted', got = x.with === p.id, gift = x.kind === 'share' || x.kind === 'mark' || x.kind === 'work' || x.kind === 'feast' || x.kind === 'learn' || x.kind === 'show' || x.kind === 'surge';
    const fr: Frame = { pred, ...(dp.obj ? { obj: dp.obj } : {}), ...(x.obj ? { objId: x.obj } : {}), dayT: x.t, ...(x.how ? { dayHow: x.how } : {}), ...(x.src ? { src: x.src } : {}), day: x.kind, agent: x.kind === 'feasted' || x.kind === 'levied' || x.kind === 'hired' || x.kind === 'judged' || x.kind === 'taught' ? x.with! : q.id, ...(x.kind === 'levied' || x.kind === 'hired' || x.kind === 'judged' || x.kind === 'taught' ? { patient: q.id } : x.with ? { patient: x.with } : {}), siteId: p.siteId, actorKnown: true, ...(mine || got ? {} : { know: 'saw' as const }) };
    const add = (stance: Stance, why: keyof Motives, score: number) => { if (score > 0.05) out.push({ stance, why, score, frame: fr, deedId: key }); };
    if (LIVED.on && mine && (x.kind === 'found' || x.kind === 'ill' || x.kind === 'hunted')) { if (x.kind === 'ill') add('warn', 'fear', 0.7 * m.fear + 0.25); else if (x.kind === 'found') add('teach', 'fellowship', 0.5 * m.fellowship + 0.15); else add('boast', 'pride', 0.5 * m.pride + 0.1); continue; }
    if (mine) { if (gift) add('boast', 'pride', 0.7 * m.pride + 0.1); else if (x.kind === 'watch') add('warn', 'fear', 0.6 * m.fear + 0.1); else if (x.kind === 'low') add('plead', 'need', 0.6 * m.need + 0.1); else if (x.kind === 'please') add('thank', 'need', 0.3 * m.need); else if (x.kind === 'persona') { const c0 = (x.src ?? '').split('+')[0]!; if (['flaunt', 'boast', 'give', 'dare'].includes(c0)) add('boast', 'pride', 0.6 * m.pride + 0.1); else if (['guard', 'accuse'].includes(c0)) add('warn', 'fear', 0.6 * m.fear + 0.1); else if (['flatter', 'withdraw'].includes(c0)) add('plead', 'need', 0.5 * m.need + 0.1); } else if (x.kind === 'envy' || x.kind === 'jeal') add('blame', 'grievance', 0.5 * m.grievance + 0.1); else if (x.kind === 'grat' || x.kind === 'loyal') add('thank', 'fellowship', 0.5 * m.fellowship + 0.1); else if (x.kind === 'grief') add('plead', 'need', 0.5 * m.need + 0.1); else if (x.kind === 'copyerr') add(x.obj === 'better' ? 'boast' : 'justify', x.obj === 'better' ? 'pride' : 'office', 0.3 * (x.obj === 'better' ? m.pride : m.office) + 0.1); else if (x.kind === 'mishap') add('warn', 'fear', 0.6 * m.fear + 0.1); else if (x.kind === 'devise' || x.kind === 'refine') add('boast', 'pride', 0.4 * m.pride + 0.1); else if (x.kind === 'strayed') add('justify', 'office', 0.4 * m.office + 0.1); else if (x.kind === 'wronged') add('blame', 'grievance', 0.8 * m.grievance + 0.1); else if (x.kind === 'forgave') add('boast', 'pride', 0.3 * m.pride + 0.1); else if (x.kind === 'spite') add('blame', 'grievance', 0.6 * m.grievance + 0.1); else if (x.kind === 'steady') add('boast', 'pride', 0.3 * m.pride + 0.1); else if (x.kind === 'fickle') add('justify', 'office', 0.2 * m.office + 0.05); else if (x.kind === 'teach') add('boast', 'pride', 0.4 * m.pride + 0.1); else if (x.kind === 'taught') add('thank', 'fellowship', 0.5 * m.fellowship + 0.1); else if (x.kind === 'circle') add('boast', 'fellowship', 0.3 * m.fellowship); else if (x.kind === 'ramble') add('teach', 'fellowship', 0.5 * m.fellowship + 0.1); else if (x.kind === 'charm') add('boast', 'pride', 0.4 * m.pride + 0.05); else if (x.kind === 'judged') add('blame', 'grievance', 0.6 * m.grievance + 0.1); else if (x.kind === 'judge') add('justify', 'office', 0.7 * m.office + 0.1); else if (x.kind === 'ply') add('boast', 'pride', 0.5 * m.pride + 0.1); else if (x.kind === 'ail') add('plead', 'need', 0.6 * m.need + 0.2); else if (x.kind === 'levied') add('blame', 'grievance', 0.8 * m.grievance + 0.1); else if (x.kind === 'levy') add('justify', 'pride', 0.5 * m.pride + 0.1); else if (x.kind === 'hired') add('thank', 'need', 0.4 * m.need + 0.1); else if (x.kind === 'hire') add('boast', 'pride', 0.6 * m.pride + 0.1); } else if ((got && x.kind === 'share') || x.kind === 'feasted') add('thank', 'need', 0.4 + 0.6 * m.need); else if (x.kind === 'charm') add('praise', 'fellowship', 0.5 * m.fellowship + 0.05); else if (x.kind === 'fair') add('praise', 'fellowship', 0.4 * m.fellowship + 0.05); else if (gift && x.kind !== 'show' && x.kind !== 'surge') add('praise', 'fellowship', 0.5 * m.fellowship); else add('gossip', 'fellowship', 0.25 * m.fellowship);
  }
  for (const n of md.norms) if (n.siteId === p.siteId && n.strength >= 0.25) out.push({ stance: 'teach', why: 'office', score: m.office * 0.9 + 0.3 * n.strength, frame: frameOfNorm(n), normId: n.id });
  out.sort((a, b) => b.score - a.score || (a.deedId ?? a.normId ?? '') .localeCompare(b.deedId ?? b.normId ?? ''));
  const seenDeed = new Set<string>(), per = new Map<Stance, number>(), pick: Telling[] = [];
  for (const t of out) { if (!say(w, p, t.frame).native) continue; const key = t.deedId ?? t.normId ?? ''; if (seenDeed.has(key) || (per.get(t.stance) ?? 0) >= 2) continue; seenDeed.add(key); per.set(t.stance, (per.get(t.stance) ?? 0) + 1); pick.push(t); if (pick.length >= max) break; }
  return pick;
}

const pick1 = (k: string, xs: string[]) => xs[hash(k) % xs.length]!;
const WARN: Record<string, string> = { befoul: 'Do not drink there without looking.', poison: 'Watch what is put in your food.', infect: 'Keep away from the sick.', raid: 'Do not sleep unguarded.', steal: 'Keep your stores close.', skim: 'Count what is given.', take: 'Keep your mate near.', injure: 'Go armed.', accuse: 'Do not trust a name given in fear.', hoard: 'Do not count on the common store.' };
/** What she says, in her own words and in English: the same clause as before, taken up by her reason for telling it. */
export function tell(w: NativeCivilization, p: NativePerson, t: Telling): Spoken & { stance: Stance; why: keyof Motives; lie?: boolean } {
  if (t.frame.day) { const sp = say(w, p, t.frame), en0 = sp.english.replace(/^I saw it\. /, ''), k = `${t.deedId}:${t.stance}`, tail = t.stance === 'thank' ? pick1(k, [' I will not forget it.', ' I was hungry.', ' It was kindly done.', ' I owe them.']) : t.stance === 'praise' ? pick1(k, [' It was well done.', ' Others could learn from it.', ' I watched them do it.', ' Not everyone would.']) : t.stance === 'boast' ? pick1(k, [' Few do as much.', ' Ask anyone here.', ' I do not say it to be praised.', ' It is not the first time.']) : ''; return { ...sp, english: (t.stance === 'gossip' ? `They say that ${(en0.match(/^[^,]{2,18}, /) && !/^At /.test(en0) ? en0.replace(/^[^,]{2,18}, /, '') : en0.replace(/^(\S)/, c => c.toLowerCase()))}` : en0 + tail).trim(), stance: t.stance, why: t.why }; }
  const sp = say(w, p, t.frame), d = t.deedId ? w.mores?.deeds.find(x => x.id === t.deedId) : undefined; let en = sp.english;
  const strip = (s: string) => s.replace(/^I (saw it|was told)\. /, ''), bad = d?.motive && !GOOD[d.motive], lc = (s: string) => s[0]!.toLowerCase() + s.slice(1);
  switch (t.stance) {
    case 'blame': { const g = d ? grudgeOf(p, d.actor) : 0; en = strip(bad || !d?.motive ? en : en.replace(/, (out of want|out of carelessness|being ill)\.$/, '.')); en += g > 0.3 ? ' I have not forgiven it.' : ' It was not right.'; break; }
    case 'justify': en = strip(en.replace(/, (out of spite|to be above the rest)\.$/, '.')); en += d?.response === 'repair' ? ' I put it right.' : ''; break;
    case 'deny': case 'deflect': en = `${strip(en.replace(/^Here, |^At [^,]+, /, '').replace(/^[Ll]ong ago, /, ''))}`; en = en.replace(/^I (does|do) not/, 'I did not'); if (d?.blamed) en += ` ${named(w, p, d.blamed)} did.`; break;
    case 'confess': en = `I will tell you what I have told no one. ${strip(en)}`; break;
    case 'warn': en = `${strip(en)} ${WARN[d?.kind ?? 'injure'] ?? ''}`; break;
    case 'boast': en = `${strip(en)} ${d?.response ? 'They talk of it still.' : 'None stopped me.'}`; break;
    case 'plead': en = `${strip(en)} I have little, and no one has put it right.`; break;
    case 'teach': en = `${en} We keep it so.`; break;
    case 'gossip': en = `They say that ${lc(strip(en))}`; break;
  }
  return { ...sp, english: en.replace(/\s+/g, ' ').replace(/\.\./g, '.').trim(), stance: t.stance, why: t.why, ...(t.lie ? { lie: true } : {}) };
}
void ({} as Deed | Norm);
