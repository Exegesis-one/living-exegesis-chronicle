// Births, clone lines and bonds by choice in a native civilization. Tony's rules:
//  - a clone is born identical to its parent; it differs only by mutation (like plants);
//  - kin are made by choice: two people who keep meeting decide to live among one another (one moves
//    to the other's site) -- that is a bond; a sexual child needs a bonded female and male;
//  - in worlds with both, clones are a third sex and bud from one parent without a bond.
// The pace (a birth chance every BIRTH_EVERY contacts, a bond after BOND_AT meetings each way, a
// ceiling of MAX_PEOPLE) is this engine's posit, not research.
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { DescentRecord } from './descent-types';
import type { LexiconContext } from './word-lineage';
import { coinWord } from './word-lineage';

export interface Bond { a: string; b: string; tick: number; siteId: string; moved?: string }
export const BIRTH_EVERY = 90, BOND_AT = 3, MAX_PEOPLE = 14, CLONE_MUTATION = 0.35;

/** Called once per contact. Tallies meetings, forms bonds, and sometimes bears a child. */
export function kinStep(w: NativeCivilization, ctx: LexiconContext, actorId: string, listenerId: string, r: () => number) {
  const rp = w.descent.reproduction; if (!rp) return;
  const key = [actorId, listenerId].sort().join('>');
  w.meetings ??= {}; w.meetings[`${actorId}>${listenerId}`] = (w.meetings[`${actorId}>${listenerId}`] ?? 0) + 1;
  const both = Math.min(w.meetings[`${actorId}>${listenerId}`] ?? 0, w.meetings[`${listenerId}>${actorId}`] ?? 0);
  const bonds = w.bonds ?? (w.bonds = []);
  const a = w.people.find(p => p.id === actorId), b = w.people.find(p => p.id === listenerId);
  if (a && b && a.sex !== 'clone' && b.sex !== 'clone' && a.sex !== b.sex && both >= BOND_AT && !bonds.some(x => [x.a, x.b].sort().join('>') === key)) {
    // They decide to live among one another: the one with fewer meetings at home goes to the other's site.
    const moved = a.siteId !== b.siteId ? (b.id) : undefined;
    if (moved) b.siteId = a.siteId;
    bonds.push({ a: a.id, b: b.id, tick: w.ticks, siteId: a.siteId, ...(moved ? { moved } : {}) });
    w.records.push({ id: `bond:${a.id}:${b.id}`, parents: [a.id, b.id], step: w.ticks, domain: 'usage', process: 'two chose to live among one another', parts: ['tether'], values: { meetings: both },
      reason: 'Kin are made by choice: after repeated meetings each way, two of different sex live at one site; a child may follow.' });
  }
  if (w.ticks % BIRTH_EVERY !== 0 || w.people.length >= MAX_PEOPLE || r() > 0.8) return;
  const clones = w.people.filter(p => p.sex === 'clone'), pairs = bonds.filter(x => x.siteId && w.people.find(p => p.id === x.a)?.siteId === w.people.find(p => p.id === x.b)?.siteId);
  const budding = clones.length > 0 && (rp.mode === 'clonal' || !pairs.length || r() < rp.cloneShare);
  const bear = (parents: NativePerson[], sex: NonNullable<NativePerson['sex']>, extra: Partial<NativePerson>) => {
    const site = w.sites.find(s => s.id === parents[0]?.siteId); if (!site) return;
    const id = `person:born:${w.ticks}`, nameId = `name:${id}`, from = parents[0]; if (!from) return;
    const word = coinWord(ctx, { id: nameId, features: [`participant:kin:${from.id}`, 'part:tether', `site:${site.id}`], frequency: 0.25 }, w.descent.lexicon, 40);
    w.descent.lexicon.push(word);
    const rec: DescentRecord = { id: nameId, parents: [...parents.map(p => p.id), word.parent.startsWith('need:') ? 'body:derived' : word.parent], step: w.ticks, domain: 'usage', process: 'locally coined identifying form', parts: ['template', 'tether'], values: { distinct: word.homophone ? 0 : 1 }, reason: 'A child is named from the parent\'s held forms, varied until contrastive.' };
    w.records.push(rec, { id, parents: parents.map(p => p.id), step: w.ticks, domain: 'body', process: extra.mutations !== undefined ? 'a clone budded from one parent' : 'a child born of two bonded parents', parts: ['template'], values: { mutations: extra.mutations ?? 0 }, reason: 'Reproduction by the world\'s recorded mode; a clone is identical at first and differs only by mutation.' });
    w.people.push({ id, name: word.form.units.join(' '), nameParents: [nameId, ...parents.map(p => p.id)], siteId: site.id, ancestorId: from.ancestorId, originEpisodeId: from.originEpisodeId,
      known: {}, stories: [], games: [], sex, bornAt: w.ticks, parentIds: parents.map(p => p.id), ...extra });
  };
  if (budding) {
    const parent = clones[Math.floor(r() * clones.length)]; if (!parent) return;
    bear([parent], 'clone', { mutations: (parent.mutations ?? 0) + (r() < CLONE_MUTATION ? 1 : 0), lineId: parent.lineId ?? parent.id });
  } else {
    const pair = pairs[Math.floor(r() * pairs.length)], pa = w.people.find(p => p.id === pair?.a), pb = w.people.find(p => p.id === pair?.b);
    if (pa && pb) bear([pa, pb], r() < 0.5 ? 'female' : 'male', {});
  }
}
