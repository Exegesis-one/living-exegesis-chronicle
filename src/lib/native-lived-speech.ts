// Read-time speech planning: personal stakes and exact accessible contacts, never new history.
import type { AccountSegment, NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { embodiedReferentPhrase, nativeConcepts } from './native-civilization';
import { deedAccounts, type DeedAccount } from './native-deed-testimony';
import { conceptFeeling } from './native-concepts';
import { cohereResponse } from './coherence';
import { deriveGlossProfile, glossForm } from './native-gloss';
import { knotSpeech, personKnots } from './native-knots';
import { huntTelling } from './native-hunt-testimony';
import { gatherTelling } from './native-gather-testimony';
import { pathTelling } from './native-path-testimony';
import { hash } from './library';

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