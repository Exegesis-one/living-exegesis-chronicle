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
import { heritageOf } from './native-heritage';
import { needOf } from './native-motive';
import { juvenile } from './native-grammar';
import { leadingAct } from './work-route';

export interface LivedSpeech { segments: AccountSegment[]; text: string; sourceIds: string[] }
/** Match whole names longest-first; duplicate labels stay plain rather than guessing an identity. */
export function linkedSpeech(w: NativeCivilization, text: string, sourceIds: string[], extra: { text: string; target: string }[] = []): LivedSpeech {
  const names = [...w.people.map(p => ({ text: p.name, target: p.id })), ...w.sites.map(s => ({ text: s.name, target: s.ecologyId })), ...extra].filter(n => n.text.length > 1);
  const unique = names.filter(n => !names.some(o => o.text === n.text && o.target !== n.target)).sort((a, b) => b.text.length - a.text.length);
  const clean = cohereResponse(text), segments: AccountSegment[] = [];
  let plain = '', at = 0;
  while (at < clean.length) {
    const hit = unique.find(n => clean.startsWith(n.text, at) && (at === 0 || !/[\p{L}\p{N}]/u.test(clean[at - 1] ?? '')) && !/[\p{L}\p{N}]/u.test(clean[at + n.text.length] ?? ''));
    if (!hit) { plain += clean[at]; at++; continue; }
    if (plain) { segments.push({ text: plain }); plain = ''; }
    segments.push(hit); at += hit.text.length;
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
  if (a.id === `want:${p.id}`) return [p.id];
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
  // Desires link back to an exact personal topic, not a fictional event.
  const extra = a.id.startsWith('want:') ? [{ text: a.text.trim(), target: a.id }] : [];
  return linkedSpeech(w, `${a.text}${feeling ? ` ${feeling}` : ''}`, [a.id], extra);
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
export function wantSpeech(w: NativeCivilization, p: NativePerson): LivedSpeech {
  const c01 = (x: number) => Math.max(0, Math.min(1, x)), aff = (a: string, b: string) => w.affinity?.[`${a}>${b}`] ?? 0;
  const others = w.people.filter(q => q.diedAt === undefined && q.id !== p.id).map(q => ({ q, a: aff(p.id, q.id) }));
  const close = others.filter(x => x.a >= 1).sort((a, b) => b.a - a.a)[0], sore = others.filter(x => x.a <= -1.5).sort((a, b) => a.a - b.a)[0];
  const small = w.people.find(q => q.diedAt === undefined && q.parentIds?.includes(p.id) && juvenile(q, w.ticks));
  const need = needOf(w, p), mood = p.mood ?? 0, store = p.store ?? 1, pent = p.pent ?? {}, site = w.sites.find(x => x.id === p.siteId);
  const c: { w: number; text: string; who?: NativePerson }[] = [{ w: 0.15, text: 'You are welcome here. Ask what you will.' }];
  if (need?.need === 'food') c.push({ w: 0.4 + 2 * need.u, text: `We have little laid by${site ? ` at ${site.name}` : ''}. If you have food to spare I would be glad of it, and I would not forget it.` });
  if (need?.need === 'bond') c.push({ w: 0.4 + 1.8 * need.u, text: `${close ? `I have been missing ${close.q.name}. ` : ''}Few come by and the days are long. Will you stay and talk a while?`, ...(close ? { who: close.q } : {}) });
  if (need?.need === 'standing') c.push({ w: 0.4 + 1.5 * need.u, text: 'I want it known what I have done here, and that it was not nothing. Will you carry word of it?' });
  if (p.guilt) c.push({ w: 0.3 + 1.4 * c01(p.guilt), text: 'There is something I did that I carry. I will not tell all of it, but I would have you know I am not at ease.' });
  if (sore) c.push({ w: 0.2 + 1.2 * c01(-sore.a / 5), text: `${sore.q.name} wronged me, and it has not been put right. If you come to know them, you should know that.`, who: sore.q });
  if (pent['mate']) c.push({ w: 0.3 + 1.5 * c01(pent['mate']), text: 'I have wanted someone to share a roof with, and have not found them.' });
  if (pent['goods']) c.push({ w: 0.3 + 1.5 * c01(pent['goods']), text: 'I want more than I have laid by, and I do not yet see how to come by it.' });
  if (pent['belong']) c.push({ w: 0.3 + 1.5 * c01(pent['belong']), text: 'I want a place among these people that is truly mine.' });
  if (pent['standing']) c.push({ w: 0.3 + 1.5 * c01(pent['standing']), text: 'I want to be counted among those who are listened to here.' });
  if (pent['revenge']) c.push({ w: 0.3 + 1.5 * c01(pent['revenge']), text: 'There is a hurt I have not answered, and it does not leave me.' });
  if (small) c.push({ w: 0.7, text: `${small.name} is still small, and I do not leave them long. Whatever you want of me, ask it near the house.`, who: small });
  // A good season is told in terms of what she does, so people who work at different things do not say the same.
  const act = leadingAct(p.work, p.id), went: Record<string, string> = { hunt: 'The hunting has gone well', gather: 'The gathering has been good', forage: 'The gathering has been good', fish: 'The water has given well', boat: 'The water has given well', make: 'What I have been making has come out well', build: 'What I have been building has stood', keep: 'The keeping has gone well', serve: 'The hearth has been full', lead: 'People have listened to me lately', trade: 'The trading has gone well' };
  if (mood > 0.6 && store >= 0.5) c.push({ w: 0.3 + 0.35 * mood, text: `${went[act] ?? 'It has been a good season'}, and I am glad of company. Eat with us, if you will.` });
  if (mood < -0.2) c.push({ w: 0.3 + 1.2 * -mood, text: 'I have not been myself. The days weigh on me, and I do not know what to ask of them.' });
  const top = c.reduce((m, x) => x.w > m.w ? x : m, c[0]!);
  // Then what is really so, from the record (native-knots.ts): the blood, bond, roof or telling that ties her to whoever she is speaking of; otherwise her own house and who raised it, and what she has only by being told, and from whom.
  const real: string[] = [], ids = [`want:now:${p.id}`];
  if (top.who) { real.push(...personKnots(w, p, top.who).filter(x => !x.includes('They are dead')).slice(0, 3)); ids.push(top.who.id); }
  else {
    const past = heritageOf(w, p)[0]; if (past) { real.push(past.text); ids.push(...past.ids); }
    const home = !past && p.home ? shelterKnot(w, p, p.home) : undefined; if (home) { real.push(...home.text.split(/(?<=\.)\s+/).slice(0, 3).map(x => x.replace(/^That is where I sleep, (.*)\.$/, 'I sleep in $1.'))); ids.push(...home.sourceIds); }
    const taught = p.stories.filter(x => x.kind === 'received').at(-1), what = taught ? nativeConcepts(w).get(taught.referent)?.describe : undefined, teller = taught ? w.people.find(q => q.id === taught.fromId)?.name : undefined;
    if (taught && what) { real.push(`What I know of ${what} I had by telling${teller ? ` from ${teller}` : ''}.`); ids.push(taught.referent, taught.episodeId); }
  }
  return linkedSpeech(w, [top.text, ...real].join(' '), ids);
}

export function livedOpening(w: NativeCivilization, p: NativePerson, variant = 0): LivedSpeech | undefined {
  // People do not all open on their worst day: which kind of thing a person leads with is their own (a hash of who they are), and asking again moves on to the next.
  const stakes = personalAccounts(w, p), days = tellings(w, p), kinds: ('stake' | 'hunt' | 'gather' | 'path')[] = [...(stakes.length ? ['stake' as const] : []), ...days.map(d => d.kind)];
  const v = Math.max(0, Math.floor(variant));
  if (kinds.length) {
    const h = hash(`${w.descent.seed}:${p.id}:opens`) + v, kind = kinds[h % kinds.length]!, round = Math.floor(v / kinds.length); // the first telling of each kind starts at its first line
    if (kind === 'stake') return stakeSpeech(w, p, stakes[round % stakes.length]!);
    const d = days.find(x => x.kind === kind)!, start = (round * 2) % d.lines.length;
    return linkedSpeech(w, d.lines.slice(start, start + 3).join(' '), [`${kind}:${p.id}`]);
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
  const account = accounts[index]; if (account) return stakeSpeech(w, p, account);
  const contact = contacts[contacts.length - 1 - (index - accounts.length)];
  if (contact) { const sp = contactSpeech(w, p, contact), o = w.people.find(q => q.id === id && q.id !== p.id); if (!o || variant > 0) return sp; const k = personKnots(w, p, o).filter(x => !x.includes('They told me') && !x.includes('more than once')); return k.length ? linkedSpeech(w, `${k.join(' ')} ${sp.text}`, sp.sourceIds) : sp; }
  // Ties beyond shared work: homes, fixtures, local life and people (native-knots.ts).
  if (!(p.ledger?.[target] || p.known[target])) { const k = knotSpeech(w, p, target); if (k) return linkedSpeech(w, k.text, k.sourceIds); }
  const parent = w.people.find(q => q.id === id && p.parentIds?.includes(q.id));
  if (parent) return linkedSpeech(w, `${parent.name} is the one I came from. I have no shared work to tell you of.`, []);
  const child = w.people.find(q => q.id === id && q.parentIds?.includes(p.id));
  if (child) return linkedSpeech(w, `${child.name} is my own child. I have no shared work to tell you of.`, []);
  return undefined;
}