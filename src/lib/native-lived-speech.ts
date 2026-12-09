// Read-time speech planning: personal stakes and exact accessible contacts, never new history.
import type { AccountSegment, NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { embodiedReferentPhrase, nativeConcepts } from './native-civilization';
import { deedAccounts, type DeedAccount } from './native-deed-testimony';
import { conceptFeeling } from './native-concepts';
import { cohereResponse } from './coherence';
import { deriveGlossProfile, glossForm } from './native-gloss';
import { knotSpeech, personKnots, shelterKnot } from './native-knots';
import { huntTelling } from './native-hunt-testimony';
import { gatherTelling } from './native-gather-testimony';
import { pathTelling } from './native-path-testimony';
import { hash } from './library';
import { wordsOf } from './native-thing-names';
import { becauseOf, type Because } from './native-because';
import { rootOf, makeupOf } from './native-biography';
import { resentOf } from './native-psyche';
import { voiceOf } from './native-pursuit';
import { needOf } from './native-motive';
import { juvenile } from './native-grammar';
import { leadingAct } from './work-route';
import { attributedReasonSpeech, reasonSpeech } from './native-reasons';

export interface LivedSpeech { segments: AccountSegment[]; text: string; sourceIds: string[] }
/** Match whole names longest-first; duplicate labels stay plain rather than guessing an identity. */
export function linkedSpeech(w: NativeCivilization, text: string, sourceIds: string[], extra: { text: string; target: string }[] = []): LivedSpeech {
  const words = sourceIds.filter(i => i.startsWith('life:')).flatMap(i => wordsOf(w, i).map(t => ({ text: t, target: i })));
  const names = [...w.people.map(p => ({ text: p.name, target: p.id })), ...words, ...w.sites.map(s => ({ text: s.name, target: s.ecologyId })), ...extra].filter(n => n.text.length > 1);
  const unique = names.filter(n => !names.some(o => o.text === n.text && o.target !== n.target)).sort((a, b) => b.text.length - a.text.length);
  const clean = cohereResponse(text), segments: AccountSegment[] = [];
  let plain = '', at = 0;
  while (at < clean.length) {
    const hit = unique.find(n => clean.slice(at, at + n.text.length).toLowerCase() === n.text.toLowerCase() && (at === 0 || !/[\p{L}\p{N}]/u.test(clean[at - 1] ?? '')) && !/[\p{L}\p{N}]/u.test(clean[at + n.text.length] ?? ''));
    if (!hit) { plain += clean[at]; at++; continue; }
    if (plain) { segments.push({ text: plain }); plain = ''; }
    segments.push({ ...hit, text: clean.slice(at, at + hit.text.length) }); at += hit.text.length;
  }
  if (plain) segments.push({ text: plain });
  return { text: clean, segments, sourceIds: [...new Set(sourceIds)] };
}

function stakeRefs(w: NativeCivilization, p: NativePerson, a: DeedAccount): string[] {
  const d = w.mores?.deeds.find(d => a.id === d.id || a.id === `${d.id}:say`);
  if (d) return [d.actor, ...d.victims, d.siteId, `deed:${d.kind}`];
  const estate = w.property?.estates.find(e => a.id === `${e.id}:got` || a.id === `${e.id}:passed`);
  if (estate) return [estate.from, ...estate.heirs.map(h => h.id)];
  const f = w.fixations?.find(f => f.id === a.id);
  if (f) return [f.siteId, ...f.by];
  if (a.id === `rule:${p.siteId}`) return [p.siteId];
  if (a.id === `want:${p.id}`) return a.sourceRefs?.length ? a.sourceRefs : [p.id];
  return [];
}

export function personalAccounts(w: NativeCivilization, p: NativePerson): DeedAccount[] {
  // Undisclosed deeds stay withheld: greeting a stranger must not become an automatic confession.
  return deedAccounts(w, p).filter(a => !a.id.startsWith('concept:') && !(a.role === 'doer' && w.mores?.deeds.some(d => (a.id === d.id || a.id === `${d.id}:say`) && !d.found)))
    .sort((a, b) => score(b) - score(a));
}
const score = (a: DeedAccount) => a.role === 'hurt' || a.role === 'put-out' ? 5 : a.id.includes(':got') ? 4 : a.id.startsWith('want:') ? 3 : a.role === 'kin' ? 2 : 1;
const feelRefs = (refs: string[]) => refs.flatMap(id => id.startsWith('deed:') || id.startsWith('life:') || id.startsWith('person:') || id.startsWith('place:') ? [id] : [`person:${id}`, `place:${id}`]);
function stakeSpeech(w: NativeCivilization, p: NativePerson, a: DeedAccount): LivedSpeech {
  const refs = stakeRefs(w, p, a), feeling = conceptFeeling(w, p, feelRefs(refs));
  const sourceIds = a.sourceIds?.length ? a.sourceIds : [a.id];
  return linkedSpeech(w, `${a.text}${feeling ? ` ${feeling}` : ''}`, sourceIds, a.sourceLinks ?? []);
}
function withReason(w: NativeCivilization, p: NativePerson, personId: string, speech: LivedSpeech): LivedSpeech {
  const additions = [reasonSpeech(w, p, `person:${personId}`), attributedReasonSpeech(w, p, personId)].filter((line): line is { text: string; sourceIds: string[] } => !!line);
  return additions.length ? linkedSpeech(w, `${speech.text} ${additions.map(line => line.text).join(' ')}`, [...speech.sourceIds, ...additions.flatMap(line => line.sourceIds)]) : speech;
}

/** What a person has to tell, by kind: the hurt or deed that marks them, and the ordinary days (hunting, gathering, the way they came). Each kind is said only if the record holds it. */
function tellings(w: NativeCivilization, p: NativePerson): { kind: 'stake' | 'hunt' | 'gather' | 'path'; lines: string[] }[] {
  const out: { kind: 'stake' | 'hunt' | 'gather' | 'path'; lines: string[] }[] = [];
  const hunt = huntTelling(w, p).lines, gather = gatherTelling(w, p), path = pathTelling(w, p, p.siteId, 'both');
  if (hunt.length) out.push({ kind: 'hunt', lines: hunt }); if (gather.length) out.push({ kind: 'gather', lines: gather }); if (path.length) out.push({ kind: 'path', lines: path });
  return out;
}

/** What she wants to get across to the stranger now, read from her own state and never new history: the need that presses on her (food, company, standing), a wrong done her, desires she has held back,
 * a guilt she carries, small children she will not leave, how her days have gone. Each is weighed by how strongly the record has it; the strongest is what she says first. */
const by_ = (w: NativeCivilization, id: string) => w.people.find(q => q.id === id);
export function wantSpeech(w: NativeCivilization, p: NativePerson): LivedSpeech {
  const c01 = (x: number) => Math.max(0, Math.min(1, x)), aff = (a: string, b: string) => w.affinity?.[`${a}>${b}`] ?? 0;
  const others = w.people.filter(q => q.diedAt === undefined && q.id !== p.id).map(q => ({ q, a: aff(p.id, q.id) }));
  const close = others.filter(x => x.a >= 1).sort((a, b) => b.a - a.a)[0], sore = others.filter(x => x.a <= -1.5).sort((a, b) => a.a - b.a)[0];
  const small = w.people.find(q => q.diedAt === undefined && q.parentIds?.includes(p.id) && juvenile(q, w.ticks));
  const need = needOf(w, p), mood = p.mood ?? 0, store = p.store ?? 1, pent = p.pent ?? {}, site = w.sites.find(x => x.id === p.siteId);
  // Each candidate is what she wants of you (ask), the record that left her wanting it (why, if one bears on her), and what pulls against it (but).
  type Cand = { key?: 'food' | 'bond' | 'standing' | 'sore'; w: number; ask: string; why?: Because | undefined; but?: string; who?: NativePerson | undefined };
  const c: Cand[] = [{ w: 0.15, ask: 'You are welcome here. Ask what you will.' }];
  if (need?.need === 'food') c.push({ key: 'food', w: 0.4 + 2 * need.u, ask: `If you have food to spare I would be glad of it, and I would not forget it`, why: becauseOf(w, p, 'food'), but: `we have little laid by${site ? ` at ${site.name}` : ''}` });
  if (need?.need === 'bond') { const why = becauseOf(w, p, 'bond'); c.push({ key: 'bond', w: 0.4 + 1.8 * need.u, ask: `Will you stay and talk a while?`, why, but: close ? `I have been missing ${close.q.name}` : 'few come by and the days are long', who: why?.who ?? close?.q }); }
  if (need?.need === 'standing') c.push({ key: 'standing', w: 0.4 + 1.5 * need.u, ask: 'I want it known that what I have done here was not nothing. Will you carry word of it?', why: becauseOf(w, p, 'standing') });
  if (p.guilt) c.push({ w: 0.3 + 1.4 * c01(p.guilt), ask: 'I will not tell all of it, but I would have you know I am not at ease', why: becauseOf(w, p, 'guilt') });
  if (sore) { const why = becauseOf(w, p, 'sore', sore.q); c.push({ key: 'sore', w: 0.2 + 1.2 * c01(-sore.a / 5) + (why ? 0.3 : 0), ask: why ? 'If you come to know them, you should know that it has not been put right' : `${sore.q.name} wronged me, and it has not been put right. If you come to know them, you should know that`, why, who: sore.q }); }
  const heldWant = personalAccounts(w, p).find(a => a.desire);
  if (heldWant?.desire && (pent[heldWant.desire] ?? 0) > 0.1) {
    const refPerson = (heldWant.sourceRefs ?? []).map(id => by_(w, id)).find((q): q is NativePerson => !!q && q.id !== p.id);
    c.push({ w: 0.3 + 1.5 * c01(pent[heldWant.desire] ?? 0), ask: 'Would you hear me out, if I told you what I keep returning to?', why: { text: heldWant.text, ids: heldWant.sourceIds ?? [], ...(refPerson ? { who: refPerson } : {}) } });
  }
  if (small) { const why = becauseOf(w, p, 'child', small); c.push({ w: 0.7, ask: 'Whatever you want of me, ask it near the house', why, but: `${small.name} is still small, and I do not leave them long`, who: small }); }
  const act = leadingAct(p.work, p.id), went: Record<string, string> = { hunt: 'The hunting has gone well', gather: 'The gathering has been good', forage: 'The gathering has been good', fish: 'The water has given well', boat: 'The water has given well', make: 'What I have been making has come out well', build: 'What I have been building has stood', keep: 'The keeping has gone well', serve: 'The hearth has been full', lead: 'People have listened to me lately', trade: 'The trading has gone well' };
  if (mood > 0.6 && store >= 0.5) c.push({ w: 0.3 + 0.35 * mood, ask: `${went[act] ?? 'It has been a good season'}, and I am glad of company. Eat with us, if you will` });
  if (mood < -0.2) c.push({ w: 0.3 + 1.2 * -mood, ask: 'I have not been myself. The days weigh on me, and I do not know what to ask of them' });
  const mk = makeupOf(w, p);
  if (mk.wary || mk.orphaned) { const r = rootOf(w, p, 'bond'); if (r) c.push({ key: 'bond', w: 0.35 + (mk.orphaned ? 0.2 : 0), ask: mk.wary ? 'Forgive me if I watch you a while before I say more' : 'Stay a little, if you can spare it', why: { text: r.text, ids: r.ids } }); }
  if (mk.grudge && !sore) { const g = mk.grudge.other, d = becauseOf(w, p, 'sore', g); c.push({ w: 0.2 + Math.min(0.45, 2 * resentOf(p)), ask: `If you meet ${g.name}, you should know I have not forgiven that`, who: g, why: d ?? { text: mk.grudge.why ? `When ${mk.grudge.why} I blamed ${g.name}` : `${g.name} wronged me, and I have not let it go`, ids: [mk.grudge.id], who: g } }); }
  if (mk.hungerScar && need?.need !== 'food') { const r = rootOf(w, p, 'food'); if (r) c.push({ key: 'food', w: 0.4, ask: 'Do not waste food near me. Eat what you are given here', why: { text: r.text, ids: r.ids } }); }
  const pur = voiceOf(w, p); if (pur) c.push({ w: pur.w, ask: pur.ask, why: { text: pur.say, ids: pur.ids, ...(pur.who && by_(w, pur.who) ? { who: by_(w, pur.who)! } : {}) } });
  const ranked = [...c].sort((a, b) => b.w - a.w), top = ranked[0]!, second = ranked.find(x => x !== top && x.w >= 0.6 * top.w && x.ask !== top.ask);
  const ids = [`want:now:${p.id}`], parts: string[] = [], end = (t: string) => /[.?!]$/.test(t) ? t : `${t}.`, cap = (t: string) => t[0]!.toUpperCase() + t.slice(1);
  // The cause first, as a person gives a reason: what happened, then what it left her with, then what she asks.
  const root = top.key ? rootOf(w, p, top.key) : undefined; if (root && root.text !== top.why?.text) { ids.push(...root.ids); parts.push(end(cap(root.text))); }
  if (top.why) { ids.push(...top.why.ids); parts.push(end(cap(top.why.text) + (top.but ? `; ${top.but}` : ''))); }
  else if (top.but) parts.push(end(cap(top.but)));
  parts.push(end(cap(top.ask)));
  if (second?.why && !second.why.ids.some(i => top.why?.ids.includes(i))) { ids.push(...second.why.ids); parts.push(end(`${cap(second.why.text)}, and that is on my mind too`)); }
  const aboutWho = top.who ?? top.why?.who;
  return linkedSpeech(w, parts.join(' '), aboutWho ? [...ids, aboutWho.id] : ids);
}

export function livedOpening(w: NativeCivilization, p: NativePerson, variant = 0): LivedSpeech | undefined {
  // People do not all open on their worst day: which kind of thing a person leads with is their own (a hash of who they are), and asking again moves on to the next.
  const stakes = personalAccounts(w, p), days = tellings(w, p), kinds: ('stake' | 'hunt' | 'gather' | 'path')[] = [...(stakes.length ? ['stake' as const] : []), ...days.map(d => d.kind)];
  const v = Math.max(0, Math.floor(variant));
  if (kinds.length) {
    const h = hash(`${w.descent.seed}:${p.id}:opens`) + v, kind = kinds[h % kinds.length]!, round = Math.floor(v / kinds.length); // the first telling of each kind starts at its first line
    if (kind === 'stake') return stakeSpeech(w, p, stakes[round % stakes.length]!);
    const d = days.find(x => x.kind === kind)!, start = round * 3; // three lines at a time, none said twice
    if (start < d.lines.length) return linkedSpeech(w, d.lines.slice(start, start + 3).join(' '), [`${kind}:${p.id}`]);
  }
  const e = ownContacts(w, p).at(-1);
  return e ? contactSpeech(w, p, e) : undefined;
}

export const ownContacts = (w: NativeCivilization, p: NativePerson) => w.episodes.filter(e => (e.actor === p.id || e.listener === p.id) && e.tick <= (p.diedAt ?? w.ticks)).sort((a, b) => a.tick - b.tick);
export function contactSpeech(w: NativeCivilization, p: NativePerson, e: NativeReceipt): LivedSpeech {
  const partner = w.people.find(q => q.id === (e.actor === p.id ? e.listener : e.actor));
  const site = w.sites.find(s => s.id === (e.siteId ?? e.visitSiteId));
  const thing = embodiedReferentPhrase(w, p.id, e.referent, nativeConcepts(w).get(e.referent));
  const before = e.tick < w.ticks - 800 ? 'I remember working with ' : 'The last time I worked with ';
  const result = e.success ? e.outcome > 0 ? 'We came away with more laid by.' : 'What we tried held.' : e.outcome < 0 ? 'We came away with less than we had.' : 'The work came to nothing.';
  const mismatch = e.mismatch ? ' We did not hold the same meaning, and had to try to make ourselves understood.' : '';
  const profile = w.glossProfile ?? deriveGlossProfile(w.descent);
  const words = e.form.length ? ` ${e.actor === p.id ? 'I' : partner?.name ?? 'They'} called it “${glossForm(e.form, profile)}”${e.received.length && e.mismatch ? `; what came back was “${glossForm(e.received, profile)}”` : ''}.` : '';
  const feeling = conceptFeeling(w, p, [e.referent, ...(partner ? [`person:${partner.id}`] : [])]);
  const text = `${before}${partner?.name ?? 'someone whose name I no longer have'}${site ? ` at ${site.name}` : ''}, it was over ${thing}.${words} ${result}${mismatch}${feeling ? ` ${feeling}` : ''}`;
  return linkedSpeech(w, text, [e.id], [{ text: thing, target: e.referent }]);
}

/** Scope to the asked-about referent before choosing any personal stake or contact. */
export function livedInquiry(w: NativeCivilization, p: NativePerson, target: string, variant = 0): LivedSpeech | undefined {
  const site = w.sites.find(s => s.id === target || s.ecologyId === target);
  // Saved resident IDs already begin with "person:"; strip a navigation prefix only if needed.
  const id = w.people.some(q => q.id === target) || w.sites.some(s => s.id === target) ? target : target.replace(/^(person|place):/, '');
  const accounts = personalAccounts(w, p).filter(a => a.id === target || stakeRefs(w, p, a).some(ref => ref === id || ref === site?.id));
  const contacts = ownContacts(w, p).filter(e => e.id === target || e.referent === target || e.actor === id || e.listener === id || (site && (e.siteId ?? e.visitSiteId) === site.id));
  const count = accounts.length + contacts.length, index = Math.max(0, Math.floor(variant)) % Math.max(1, count);
  const account = accounts[index]; if (account) { const speech = stakeSpeech(w, p, account); return w.people.some(q => q.id === id) ? withReason(w, p, id, speech) : speech; }
  const contact = contacts[contacts.length - 1 - (index - accounts.length)];
  if (contact) { const sp = contactSpeech(w, p, contact), o = w.people.find(q => q.id === id && q.id !== p.id); if (!o) return sp; const speech = !variant ? (() => { const k = personKnots(w, p, o).filter(x => !x.includes('They told me') && !x.includes('more than once')); return k.length ? linkedSpeech(w, `${k.join(' ')} ${sp.text}`, sp.sourceIds) : sp; })() : sp; return withReason(w, p, id, speech); }
  // Ties beyond shared work: homes, fixtures, local life and people (native-knots.ts).
  if (!(p.ledger?.[target] || p.known[target])) { const k = knotSpeech(w, p, target); if (k) { const speech = linkedSpeech(w, k.text, k.sourceIds); return w.people.some(q => q.id === id) ? withReason(w, p, id, speech) : speech; } }
  const parent = w.people.find(q => q.id === id && p.parentIds?.includes(q.id));
  if (parent) return linkedSpeech(w, `${parent.name} is the one I came from. I have no shared work to tell you of.`, []);
  const child = w.people.find(q => q.id === id && q.parentIds?.includes(p.id));
  if (child) return linkedSpeech(w, `${child.name} is my own child. I have no shared work to tell you of.`, []);
  return undefined;
}