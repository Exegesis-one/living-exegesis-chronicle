// What a person says of the deeds and customs of her place, in her own position to them: she did it (kept it quiet, owned it, was shamed, shunned, made to put it right, put out), it was done to her, to her kin, she saw it or was told, or she was brought up under the custom it left.
// Everything said is read off the record (the deed, its motive, how the place met it, whether it was kept quiet) and the person's own lens; nothing is invented about what happened.
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { testimonyLens } from './native-testimony';
import { hash } from './library';
import { referentName } from './native-musing';
import type { Deed, DeedKind, Norm } from './native-deeds';
import { genealogyOf } from './native-genealogy';
import { ruleOf } from './native-property';
import { MET_POOL, FELL_ME, FELL_KIN, SAW_OPEN, ren, negVp, turn, closes, CLOSE, NORM_FRAME, NORM_STRONG, NORM_WEAK, NORM_FORGOTTEN, NORM_INNER } from './native-idiom';
import { CONCEPTS, conceptsOf, sayConcept, referentOf, nameOf as feelName, symbolOf, REL_WORDS, epithetFor, AXES, type Axis, type Concept } from './native-concepts';
import { desiresOf, pullOf, DESIRES, type Desire } from './native-desire';
import { craftLines } from './native-technique';
import { say, frameOfDeed, frameOfNorm, type Spoken } from './native-clause';
import { lensOf } from './native-inner';
import { receiptOf } from './native-account';

export interface DeedAccount { id: string; role: 'doer' | 'hurt' | 'kin' | 'saw' | 'told' | 'raised' | 'put-out'; text: string; sourceIds?: string[]; sourceRefs?: string[]; sourceLinks?: { text: string; target: string }[]; desire?: Desire; /** The same deed or custom said in her own words and build, with its gloss and free translation (native-clause.ts), when she has the words (SLOTS.on). */ spoken?: Spoken }
export const DO: Record<DeedKind, string> = { hoard: 'kept back stores others needed', skim: 'skimmed from what was held in common', raid: 'raided another people\'s stores', befoul: 'fouled the water', poison: 'put poison in another\'s food', infect: 'carried sickness to those who lived close', take: 'took another\'s mate', accuse: 'was named for the sickness', steal: 'took what another had stored', injure: 'struck another down' };
export const NOT: Record<DeedKind, string> = { hoard: 'keep back stores others need', skim: 'skim from what is held in common', raid: 'raid another people\'s stores', befoul: 'foul the water', poison: 'put poison in anyone\'s food', infect: 'go among the well while sick', take: 'take another\'s mate', accuse: 'name one for sickness without knowing', steal: 'take what another has stored', injure: 'raise a hand against another' };
export const WHY: Record<string, string> = { spite: 'out of spite', careless: 'out of carelessness', want: 'for want of a mate', illness: 'being ill', need: 'out of need', rank: 'to be above the rest' };
const MET: Record<string, string> = { ridicule: 'made light of it until it was felt', shun: 'turned their backs and none would sit with the doer', repair: 'made the doer put it right', expel: 'put the doer out', hide: 'kept it quiet among themselves', accuse: 'laid it on one they held against' };
export const met = (w: NativeCivilization, p: NativePerson, k: string) => turn(w, p, `met:${k}`, MET_POOL[k] ?? [MET[k] ?? ''], 0);
const nameOf = (w: NativeCivilization, id: string) => w.people.find(p => p.id === id)?.name ?? 'someone whose name I no longer have';
const siteOf = (w: NativeCivilization, id: string) => w.sites.find(s => s.id === id)?.name ?? 'here';
/** How she ends a telling: by what it did to her. The state she was in when this thing took hold of her (kept as an imprint, native-concepts.ts) decides whether she says anything and what. Hunger hollows, a held-back wish to pay back cuts, guilt weighs, a sour mood turns bitter; contentment says nothing, so most tellings end plainly. */
const FEEL: Partial<Record<Axis, { at: number; say: string[] }>> = {
  hollow: { at: 0.3, say: ['It left me hollow.', 'Something went out of me then.', 'I came away emptier.', 'There is a space in me where that was.'] },
  edge: { at: 0.1, say: ['It cut, and it has not healed over.', 'The edge of it is in me yet.', 'I have not forgotten whose doing it was.', 'I keep it sharp.'] },
  weight: { at: 0.08, say: ['I carry it heavy.', 'It sits on me still.', 'It lies on me like a stone.', 'I have not been able to put it down.'] },
  bitter: { at: 0.05, say: ['It has a sour taste in me.', 'The bitterness of it has not left.', 'I taste it yet.', 'It soured what came after.'] },
};
function closing(w: NativeCivilization, p: NativePerson, r: number, ref?: string): string {
  const kept = ref ? p.felt?.[ref] : undefined; if (!kept) return ''; // only what took hold of her is ended by what it did to her
  const v = kept.q.map(x => x / 100); let best: Axis | undefined, top = 1;
  for (const a of Object.keys(FEEL) as Axis[]) { const x = (v[AXES.indexOf(a)] ?? 0) / FEEL[a]!.at; if (x > top) { top = x; best = a; } }
  return best ? turn(w, p, `feel:${best}`, FEEL[best]!.say, r) : '';
}
/** What this person has to say of deeds and customs, from where she stands to them. */
/** What this person has to say of deeds and customs; each is also given in her own language when she can say it (SLOTS.on). */
export function deedAccounts(w: NativeCivilization, p: NativePerson): DeedAccount[] {
  const out = deedAccountsEnglish(w, p); if (!w.mores || !p.slots) return out; // she has the words only if the world was grown with them (SLOTS.on at the time)
  return out.map(a => { const d = w.mores!.deeds.find(x => x.id === a.id), n = d ? undefined : w.mores!.norms.find(x => x.id === a.id), fr = d ? frameOfDeed(p, d, w.ticks) : n ? frameOfNorm(n) : undefined; if (!fr) return a; const s = say(w, p, fr); return s.native ? { ...a, spoken: s } : a; });
}
function deedAccountsEnglish(w: NativeCivilization, p: NativePerson): DeedAccount[] {
  const md = w.mores, out: DeedAccount[] = []; if (!md) return [...fixationAccounts(w, p), ...inheritanceAccounts(w, p), ...desireAccounts(w, p), ...craftAccounts(w, p), ...conceptAccounts(w, p)];
  const r = (k: string) => (hash(`${w.descent.seed}:${p.id}:${k}`) % 1000) / 1000, kin = (q?: NativePerson) => !!q && (q.parentIds?.includes(p.id) || p.parentIds?.includes(q.id) || (p.parentIds ?? []).some(x => q.parentIds?.includes(x)));
  for (const d of md.deeds) {
    if (d.kind === 'infect' && d.actor !== p.id && !d.victims.includes(p.id)) continue; // sickness among the many is not told of each case
    const actor = w.people.find(x => x.id === d.actor), at = siteOf(w, d.siteId), what = DO[d.kind], ep = d.victims.includes(p.id) && d.actor !== p.id ? epithetFor(w, p, d.actor) : undefined, who = ep ? `${nameOf(w, d.actor)}, ${ep}` : nameOf(w, d.actor), cl = closing(w, p, r(d.id), `deed:${d.kind}`);
    if (d.actor === p.id) {
      if (d.response === 'accuse') out.push({ id: d.id, role: 'put-out', text: `They said I had brought the sickness to ${at}, and I had not. ${d.response ? 'They ' + met(w, p, 'accuse') + '.' : ''} ${cl}` });
      else if (!d.found && !d.hidden) out.push({ id: d.id, role: 'doer', text: r(d.id + 'c') < 0.5 ? `I ${NOT[d.kind] ? NOT[d.kind].replace(/^(\w+)/, '$1') : ''}${d.motive ? ', ' + (WHY[d.motive] ?? '') : ''}, at ${at}, and no one has asked me about it. I do not mean to say.` : `Something was done at ${at}, and I will not say by whom.` });
      else if (d.hidden && !d.found) out.push({ id: d.id, role: 'doer', text: `${ren(w, p, 'I', d.kind, at, d.motive)}. Those who knew kept it quiet. It has not been spoken of since, and I have not spoken of it either.` });
      else if (d.response === 'expel') out.push({ id: d.id, role: 'put-out', text: `I was put out of ${at} for it. ${ren(w, p, 'I', d.kind, undefined, d.motive)}. ${cl}` });
      else out.push({ id: d.id, role: 'doer', text: `${ren(w, p, 'I', d.kind, at, d.motive)}, and it was found out. They ${met(w, p, d.response ?? 'ridicule')}. ${cl}` });
    } else if (d.victims.includes(p.id)) {
      out.push({ id: d.id, role: 'hurt', text: d.hidden && !d.found ? `${ren(w, p, who, d.kind, at, undefined, false, true)}, ${turn(w, p, 'fellme', FELL_ME, r(d.id + 'fm'))}. Those around me knew and said nothing. ${cl}` : `${ren(w, p, who, d.kind, at, undefined, false, true)}, ${turn(w, p, 'fellme', FELL_ME, r(d.id + 'fm'))}. ${d.found ? `The place ${met(w, p, d.response ?? 'ridicule')}.` : 'No one has answered for it.'} ${cl}` });
    } else if (d.victims.some(v => kin(w.people.find(x => x.id === v))) && d.kind !== 'infect') {
      out.push({ id: d.id, role: 'kin', text: `${ren(w, p, who, d.kind, at)}, ${turn(w, p, 'fellkin', FELL_KIN, r(d.id + 'fk'))}. ${d.found ? `The place ${met(w, p, d.response ?? 'ridicule')}.` : d.hidden ? 'Everyone knew and the place kept it quiet.' : ''} ${cl}` });
    } else if (d.found && d.siteId === p.siteId && d.kind !== 'infect' && actor && r(d.id + 's') < 0.6) {
      out.push({ id: d.id, role: 'saw', text: `${turn(w, p, 'sawopen', SAW_OPEN, r(d.id + 'so'))(at)} ${ren(w, p, who, d.kind, undefined, undefined, true)}. The place ${met(w, p, d.response ?? 'ridicule')}. ${cl}` });
    }
  }
  for (const n of md.norms) {
    if (n.siteId !== p.siteId || n.strength < 0.25) continue; const young = p.bornAt !== undefined && n.since > p.bornAt, elder = !young;
    const first = w.people.find(x => x.id === n.by);
    const g = genealogyOf(w, n), kept = g.forgotten ? turn(w, p, 'forgot', NORM_FORGOTTEN, r(n.id + 'f')) + ' ' : first ? (young ? [`I was told it began with ${first.name}. `, `${first.name} is said to have begun it. `, `It came from ${first.name}, I am told. `][hash(n.id + p.id) % 3] : [`It began in my time, with ${first.name}. `, `I saw ${first.name} begin it. `, `${first.name} was the first, and I was there. `][hash(n.id + p.id) % 3]) : '';
    const shift = g.eras.length > 1 && g.eras[0]!.function && g.eras[g.eras.length - 1]!.function && g.eras[0]!.function !== g.eras[g.eras.length - 1]!.function ? `It was once ${g.eras[0]!.function}; now it is ${g.eras[g.eras.length - 1]!.function}. ` : '';
    const inner = (p.guilt ?? 0) > 0.25 ? turn(w, p, 'inner', NORM_INNER, r(n.id + 'i')) + ' ' : '';
    out.push({ id: n.id, role: young ? 'raised' : 'told', text: `${(() => { const v = negVp(w, p, n.kind, NOT[n.kind]!); return (v.bare ? turn(w, p, 'normframe', NORM_FRAME, r(n.id + 'n')) : NORM_FRAME[0]!)(siteOf(w, n.siteId), v.neg, v.bare); })()} ${kept}${shift}${inner}${n.strength > 0.6 ? turn(w, p, 'strong', NORM_STRONG, r(n.id + 's')) : turn(w, p, 'weak', NORM_WEAK, r(n.id + 'w'))} ${closing(w, p, r(n.id))}`.replace(/ +/g, ' ').trim() });
    void elder;
  }
  return [...out, ...fixationAccounts(w, p), ...inheritanceAccounts(w, p), ...desireAccounts(w, p), ...craftAccounts(w, p), ...claimAccounts(w, p), ...conceptAccounts(w, p)];
}
export type { Deed, Norm };

/** What a person holds from a fear or a rite her place took up, and what she knows of how it began (nothing, if no one living saw it). */
function fixationAccounts(w: NativeCivilization, p: NativePerson): DeedAccount[] {
  const out: DeedAccount[] = []; for (const f of w.fixations ?? []) {
    if (f.holders[p.id] === undefined) continue;
    const at = siteOf(w, f.siteId), r = (hash(`${w.descent.seed}:${p.id}:${f.id}`) % 1000) / 1000, saw = f.by.some(id => w.people.some(q => q.id === id && q.diedAt === undefined)) && f.by.includes(p.id), start = f.by.map(id => w.people.find(q => q.id === id)).find(Boolean);
    const why = f.kind === 'fear' ? (saw ? `I was there when ${f.origin}, and I have not forgotten.` : 'Many died here once, I was told, and since then it has been so.') : (saw ? 'It began with me, after a good season; I have not dared stop.' : start && start.diedAt === undefined ? `It began with ${start.name}, after a good season.` : 'No one now living knows why; it was always done.');
    out.push({ id: f.id, role: 'told', text: `At ${at} we ${f.response}. ${why} ${closing(w, p, r, `place:${f.siteId}`)}` });
  } return out;
}

const GROUND: Record<string, string> = { eldest: 'to the eldest', youngest: 'to the youngest', sameSex: 'from like to like', mate: 'to the mate', carer: 'to the one who cared', household: 'to the household', commons: 'among the living', grave: 'with the dead' };
/** What she knows of what the dead left: what came to her, what she was passed over for, and how her place passes things on. */
function inheritanceAccounts(w: NativeCivilization, p: NativePerson): DeedAccount[] {
  const out: DeedAccount[] = [], est = w.property?.estates ?? [], r = (k: string) => (hash(`${w.descent.seed}:${p.id}:${k}`) % 1000) / 1000;
  const got = [...est].reverse().find(e => e.heirs.some(h => h.id === p.id)), passed = [...est].reverse().find(e => e.contested?.includes(p.id)), rule = ruleOf(w, p.siteId);
  if (got) out.push({ id: got.id + ':got', role: 'told', text: `When ${nameOf(w, got.from)} died, what ${got.from === p.id ? 'I' : 'they'} held came ${got.ground === 'grave' ? 'to no one' : got.heirs.length > 1 ? 'to several of us, and I had a share' : 'to me'}, ${GROUND[got.ground]}. ${closing(w, p, r(got.id), `person:${got.from}`)}` });
  if (passed) out.push({ id: passed.id + ':passed', role: 'hurt', text: `When ${nameOf(w, passed.from)} died I was as near as the one who was given it, and I was passed over. I have not forgotten who it went to. ${closing(w, p, r(passed.id), `person:${passed.from}`)}` });
  if (rule && rule.n >= 3 && !got && !passed) out.push({ id: `rule:${p.siteId}`, role: 'told', text: `At ${siteOf(w, p.siteId)} what a person leaves goes ${rule.label}. It was not decided; it is what was done each time, and so it is done. ${closing(w, p, r('rule'))}` });
  return out;
}
interface DesireMemory { receipt: NativeReceipt; partner: NativePerson; storyId: string }
function desireMemories(w: NativeCivilization, p: NativePerson): DesireMemory[] {
  const people = new Map(w.people.map(q => [q.id, q])), out: DesireMemory[] = [];
  for (const story of p.stories) {
    if (story.kind !== 'witnessed') continue;
    const receipt = receiptOf(w, story.episodeId);
    if (!receipt || (receipt.actor !== p.id && receipt.listener !== p.id) || receipt.tick > (p.diedAt ?? w.ticks)) continue;
    const partner = people.get(receipt.actor === p.id ? receipt.listener : receipt.actor);
    if (partner) out.push({ receipt, partner, storyId: story.id });
  }
  return out.sort((a, b) => a.receipt.tick - b.receipt.tick);
}
const contactOutcome = (e: NativeReceipt) => e.success ? e.outcome > 0 ? 'we came away with more laid by' : 'what we tried held' : e.outcome < 0 ? 'we came away with less than we had' : 'the work came to nothing';
function contactTopic(w: NativeCivilization, p: NativePerson, e: NativeReceipt) {
  const topic = referentName(w, p, e.referent, true, () => 0.5);
  return topic.startsWith('something I could not') ? 'what we spoke of' : topic;
}
function memoryRank(w: NativeCivilization, p: NativePerson, m: DesireMemory, retention: number) {
  const age = Math.max(0, w.ticks - m.receipt.tick), rehearsal = p.rehearsed?.[m.storyId] ?? 0;
  return 0.4 * Math.log1p(rehearsal) + 0.3 * (m.receipt.success ? 1 : 0) + 0.3 * (1 - retention) / (1 + age / 1200);
}
/** A bounded read-time thread: a few held encounters stand for a long relationship history. */
function contactThread(w: NativeCivilization, p: NativePerson, d: Desire, memories: DesireMemory[]) {
  if (!memories.length) return undefined;
  const L = lensOf(w, p), grouped = new Map<string, DesireMemory[]>();
  const target = d === 'revenge' ? Object.entries(p.grudge ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0] : undefined;
  if (d === 'revenge' && !target) return undefined;
  for (const memory of memories) {
    if (target && memory.partner.id !== target) continue;
    const key = d === 'goods' ? `${memory.partner.id}:${memory.receipt.referent}` : memory.partner.id;
    (grouped.get(key) ?? grouped.set(key, []).get(key)!).push(memory);
  }
  const groups = [...grouped.values()].sort((a, b) => {
    const contrast = (xs: DesireMemory[]) => xs.some(x => x.receipt.outcome > 0) && xs.some(x => x.receipt.outcome < 0) ? 0.7 : 0;
    return b.length + contrast(b) + memoryRank(w, p, b[b.length - 1]!, L.retention) - (a.length + contrast(a) + memoryRank(w, p, a[a.length - 1]!, L.retention));
  });
  const group = groups[0]; if (!group?.length) return undefined;
  const selected = L.retention > 0.62 && group.length > 1
    ? [group[0]!, group[group.length - 1]!]
    : [group.reduce((best, item) => memoryRank(w, p, item, L.retention) > memoryRank(w, p, best, L.retention) ? item : best, group[0]!)];
  const items = [...new Map(selected.map(x => [x.receipt.id, x])).values()];
  const first = items[0]!, partner = first.partner;
  const account = items.length > 1
    ? contactOutcome(items[0]!.receipt) === contactOutcome(items[1]!.receipt)
      ? `I have spoken with ${partner.name} about ${contactTopic(w, p, first.receipt)} more than once; each time, ${contactOutcome(items[0]!.receipt)}`
      : `I have spoken with ${partner.name} about ${contactTopic(w, p, first.receipt)} more than once: first, ${contactOutcome(items[0]!.receipt)}; later, ${contactOutcome(items[1]!.receipt)}`
    : `When ${partner.name} and I spoke of ${contactTopic(w, p, first.receipt)}, ${contactOutcome(first.receipt)}`;
  return { text: account, partner, sourceIds: items.map(x => x.receipt.id), refs: items.flatMap(x => [x.receipt.referent, x.partner.id, x.receipt.siteId ?? x.receipt.visitSiteId].filter((v): v is string => !!v)), links: items.map(x => ({ text: contactTopic(w, p, x.receipt), target: x.receipt.referent })) };
}
const WANT_ENDING: Record<Desire, string[]> = {
  mate: ['I want someone beside me after the talking is done.', 'I find myself wishing there were more between us than the thing we spoke of.'],
  goods: ['I still want more to lay by; the good day did not leave me full.', 'I keep looking at what I have, and thinking it will not be enough.'],
  revenge: ['I keep looking at it from this side; I cannot tell whether I see the whole of it.', 'It stays with me. I cannot tell whether I hold the whole story.'],
  standing: ['I want my own name to carry further than this one exchange.', 'I find myself wanting to be heard, and wonder if I have earned it.'],
  belong: ['I want to belong to more than the work between us.', 'I would like to know whether I have a place with them when nothing needs doing.'],
};
export function desireAccount(w: NativeCivilization, p: NativePerson, d: Desire): DeedAccount | undefined {
  const r = (hash(`${w.descent.seed}:${p.id}:want`) % 1000) / 1000, memories = desireMemories(w, p);
  if (!memories.length && d !== 'revenge') return;
  const L = lensOf(w, p); let thread = contactThread(w, p, d, memories);
  if (d === 'revenge') {
    const target = Object.entries(p.grudge ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0], grievance = (w.lifeEvents ?? []).filter(e => e.personId === p.id && e.kind === 'grievance' && e.other === target).at(-1);
    const other = target ? w.people.find(q => q.id === target) : undefined;
    if (!target || !other) return;
    if (!thread && !grievance) return;
    if (!thread && grievance?.ref) {
      const cause = receiptOf(w, grievance.ref), deed = w.mores?.deeds.find(x => x.id === grievance.ref);
      if (cause && (cause.actor === p.id || cause.listener === p.id)) thread = { text: `Since ${other.name} and I spoke of ${contactTopic(w, p, cause)}`, partner: other, sourceIds: [cause.id], refs: [other.id, cause.referent, cause.siteId ?? cause.visitSiteId].filter((v): v is string => !!v), links: [{ text: contactTopic(w, p, cause), target: cause.referent }] };
      else if (deed) thread = { text: `After what happened at ${siteOf(w, deed.siteId)}`, partner: other, sourceIds: [deed.id], refs: [other.id, deed.siteId], links: [] };
    }
    if (!thread) thread = { text: `I have held ${other.name} against me`, partner: other, sourceIds: [], refs: [other.id], links: [] };
    if (grievance && !thread.sourceIds.includes(grievance.id)) thread.sourceIds.push(grievance.id);
    if (!thread.refs.includes(other.id)) thread.refs.push(other.id);
  }
  if (!thread) return;
  const uncertainty = L.skepticism > 0.58 ? ` I cannot say what ${thread.partner.name} made of it.` : '';
  const inward = L.reflexivity > 0.62 ? ' I keep turning over what it says about me.' : '';
  const held = (p.pent?.[d] ?? 0) > 0.1 ? ' I have carried the wish through more than one season.' : '';
  const feeling = turn(w, p, `want:${d}`, WANT_ENDING[d], r);
  return { id: `want:${p.id}`, role: 'told', desire: d, sourceIds: thread.sourceIds, sourceRefs: thread.refs, sourceLinks: thread.links, text: `${thread.text}.${uncertainty}${held}${inward} ${feeling}` };
}
/** What she wants most now, rendered through a few encounters she actually holds. */
function desireAccounts(w: NativeCivilization, p: NativePerson): DeedAccount[] {
  if (p.diedAt !== undefined) return [];
  const here = w.people.filter(q => q.diedAt === undefined && q.siteId === p.siteId), adults = here.filter(q => q.bornAt === undefined || w.ticks - q.bornAt > 600), wants = desiresOf(w, p, here, adults), pull = pullOf(p, wants), r = (hash(`${w.descent.seed}:${p.id}:want`) % 1000) / 1000;
  const lead = DESIRES.reduce((b, d) => (pull[d] > pull[b] ? d : b), DESIRES[0]!), held = DESIRES.find(d => (p.pent?.[d] ?? 0) > 0.1);
  if (wants[lead] < 0.25) return [];
  const desire = held ?? lead, account = desireAccount(w, p, desire);
  return account ? [{ ...account, text: `${account.text} ${closing(w, p, r)}`.trim() }] : [];
}

/** What was said when a deed was put to the doer, and whether it was believed: told by the doer, the one blamed, and those who heard. */
function claimAccounts(w: NativeCivilization, p: NativePerson): DeedAccount[] {
  const out: DeedAccount[] = [], r = (k: string) => (hash(`${w.descent.seed}:${p.id}:${k}`) % 1000) / 1000;
  for (const d of w.mores?.deeds ?? []) {
    if (!d.said || d.said === 'confessed') continue;
    const doer = nameOf(w, d.actor), fate = d.said === 'caught' ? 'caught' : d.lie ? 'believed' : 'doubted', cl = closing(w, p, r(d.id + 'say'), `deed:${d.kind}`);
    if (d.actor === p.id) out.push({ id: d.id + ':say', role: 'doer', text: `When it was put to me I ${d.blamed ? `said it was ${nameOf(w, d.blamed)}` : 'said it was not me'}. ${fate === 'caught' ? 'They believed me, and then they learned it was a lie, and it went harder for me than if I had owned it.' : fate === 'believed' ? 'They believed me.' : 'They did not believe me, and it went harder for me.'} ${cl}` });
    else if (d.blamed === p.id) out.push({ id: d.id + ':say', role: 'hurt', text: `${doer} said it was I who ${DO[d.kind]}, and it was not. ${fate === 'caught' ? 'It came out in the end that it was not I.' : 'I was held to it.'} ${cl}` });
    else if (d.siteId === p.siteId && p.diedAt === undefined && out.length < 2) out.push({ id: d.id + ':say', role: 'saw', text: `${doer} said it was ${d.blamed ? nameOf(w, d.blamed) : 'not so'}, and ${fate === 'caught' ? 'we believed it, and then we learned it was so; I look at what ' + doer + ' says differently now' : fate === 'believed' ? 'we took it as said' : 'we did not believe it'}. ${cl}` });
  }
  return out;
}

/** What she has made, learned and suffered at the craft of building, boating and the rest (native-technique.ts). */
function craftAccounts(w: NativeCivilization, p: NativePerson): DeedAccount[] {
  if (p.diedAt !== undefined) return []; return craftLines(w, p, (k, n) => hash(`${w.descent.seed}:${p.id}:${k}`) % n).map(c => ({ id: c.id, role: 'told' as const, text: c.text }));
}

/** What her days have come to mean to her, said in her own qualities (native-concepts.ts): the symbol chains, and what each stands for. */
function conceptAccounts(w: NativeCivilization, p: NativePerson): DeedAccount[] {
  if (!(CONCEPTS.on || (w as { systems?: boolean }).systems) || p.diedAt !== undefined) return [];
  return conceptsOf(w, p).sort((x, y) => (y.level ?? 0) - (x.level ?? 0) || y.w - x.w).slice(0, 2).map((c, i) => ({ id: `concept:${p.id}:${i}`, role: 'told' as const, text: conceptLine(w, p, c) }));
}
const REL_I: Record<Concept['r'], string> = { taint: 'seep into', contain: 'shelter', cause: 'lead to', kin: 'am bound to', give: 'feed', oppose: 'strike at', make: 'turn into', hold: 'hold' };
/** The real thing a concept is about, in her own words: a person's name, a place, the food itself as she knows it. */
function thingOf(w: NativeCivilization, p: NativePerson, ref: string): string {
  if (ref.startsWith('life:')) { const t = referentName(w, p, ref, true, () => 0.5); return t.startsWith('something I could not') ? 'what I eat' : t; }
  if (ref.startsWith('deed:')) return 'what was done here';
  return referentOf(w, ref);
}
/** A concept spoken as she would: the metaphor is her word for a real thing in her life, never an explanation of how she thinks. */
function conceptLine(w: NativeCivilization, p: NativePerson, c: Concept): string {
  const cap = (t: string) => t.replace(/^\S/, x => x.toUpperCase()), said = sayConcept(w, p, c);
  const other = c.a === 'self' ? c.b : c.a, who = thingOf(w, p, other), tone = c.v > 0.5 ? 'gladly ' : c.v < -0.5 ? 'without mercy ' : '';
  if (c.level === 2) return `${cap(said)}. That is what my days come to, one thing held against the other, and I have no plainer word for it.`;
  if (c.level === 1) return c.v < 0 ? `${cap(who)}? ${cap(said)}. I have said it so often I do not need more words.` : `${cap(who)} is ${said} to me. That is all I need to say of it.`;
  const feel = feelName(symbolOf(w, p, other));
  if (c.a === 'self') return c.r === 'kin' ? `I am ${tone}bound to ${who}, ${feel}.` : `I ${tone}${REL_I[c.r]} ${who}, ${feel}.`;
  if (c.b === 'self') return `${cap(who)}, ${feel}, ${tone}${REL_WORDS[c.r]} me.`;
  return `${cap(who)}, ${feel}, ${tone}${REL_WORDS[c.r]} ${thingOf(w, p, c.b)}.`;
}

