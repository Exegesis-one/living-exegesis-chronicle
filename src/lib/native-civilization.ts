// New-world accumulation is independent of legacy town/corpus machinery. Dimensionless action,
// learning and retention rates below are bounded engine hypotheses, not calibrated anthropology.
// A receipt records an executed attempt; a character's explanation is not objective causation.
import type { DescentWorld, DescentRecord } from './descent-types';
import { coinWord, type LexiconContext } from './word-lineage';
import { channelUnits } from './signal-channels';
import { hash, rng } from './library';

export interface NativeReceipt {
  id: string; tick: number; actor: string; listener: string; referent: string; gameId: string;
  parentIds: string[]; form: string[]; received: string[]; success: boolean; effort: number;
  response: 'repair' | 'coordinate' | 'repeat'; outcome: number;
}
export interface NativePractice {
  id: string; referent: string; parentIds: string[]; sequence: string[];
  criterion: 'outcome' | 'repetition'; usages: string[]; successes: number;
}
export interface NativeStory {
  id: string; episodeId: string; fromId: string; parentIds: string[];
  kind: 'witnessed' | 'received'; retainedForm: string[]; explanationHeld: boolean;
}
export interface NativePerson {
  id: string; name: string; nameParents: string[]; siteId: string; ancestorId: string;
  originEpisodeId: string; known: Record<string, { form: string[]; receiptId: string }>;
  stories: NativeStory[]; games: string[];
}
export interface NativeSite { id: string; name: string; parentIds: string[]; ecologyId: string; x: number; y: number }
export interface NativeCivilization {
  version: 1; descent: DescentWorld; sites: NativeSite[]; people: NativePerson[];
  episodes: NativeReceipt[]; practices: NativePractice[]; records: DescentRecord[];
  ticks: number; replayComplete: boolean; notebook: { personId: string; storyId: string }[];
}

const contextOf = (d: DescentWorld): LexiconContext | null => d.body && d.signals
  ? { worldSeed: d.seed, body: d.body, channels: d.body.channels, dense: d.pav.fluidDensity !== 'thin-gaseous', base: d.signals.best } : null;

export function foundNativeCivilization(descent: DescentWorld): NativeCivilization {
  const w: NativeCivilization = { version: 1, descent, sites: [], people: [], episodes: [], practices: [], records: [], ticks: 0, replayComplete: false, notebook: [] };
  const ctx = contextOf(descent);
  if (!ctx || descent.faults.length) return w;
  const lexicon = [...descent.lexicon];
  const nameFor = (id: string, features: string[], parents: string[]) => {
    const word = coinWord(ctx, { id, features, frequency: 0.25 }, lexicon, 40);
    lexicon.push(word);
    w.records.push({ id, parents: [...parents, word.parent.startsWith('need:') ? 'body:derived' : word.parent], step: 0,
      domain: 'usage', process: 'locally coined identifying form', parts: ['template', 'tether'], values: { distinct: word.homophone ? 0 : 1 },
      reason: 'Contrastive identification descends from held forms and bodily units; no borrowed personal or geographical names.' });
    return word.form.units.join(' ');
  };
  // Settled work gathers at standing producers first; where none survive, at recyclers or mats.
  const standing = descent.radiation.nodes.filter(n => n.extinctAt === undefined);
  const occupied = (['harvester', 'recycler', 'microbe'] as const).flatMap(k => standing.filter(n => n.niche === k)).slice(0, 3);
  if (!occupied.length || !descent.body) return w;
  for (const [i, ecology] of occupied.entries()) {
    const id = `site:${i}`, nameId = `name:${id}`;
    w.sites.push({ id, ecologyId: ecology.id, name: nameFor(nameId, ecology.parts.map(p => `part:${p}`), [ecology.id]), parentIds: [ecology.id, nameId],
      x: i === 0 ? 180 : i === 1 ? 820 : 500, y: i === 2 ? 570 : 140 });
  }
  // These are the SAME recorded proto participants, now placed where actual resource work occurs;
  // neither fictional childhoods nor book-built residents are substituted for them.
  const participants = [...new Set(descent.episodes.flatMap(e => [e.actor, e.listener]))];
  for (const [i, id] of participants.entries()) {
    const origin = descent.episodes.find(e => e.actor === id || e.listener === id), site = w.sites[i % w.sites.length];
    if (!origin || !site) continue;
    const parentIds = [origin.id, descent.body.ancestorId], nameId = `name:${id}`;
    w.people.push({ id, siteId: site.id, ancestorId: descent.body.ancestorId, originEpisodeId: origin.id,
      name: nameFor(nameId, [`participant:${origin.referent}`, `part:tether`, `site:${site.id}`], parentIds), nameParents: [nameId, ...parentIds],
      known: {}, stories: [], games: [] });
  }
  // Replay earlier contacts for their actual participants, preserving each received repair.
  for (const e of descent.episodes) {
    const actor = w.people.find(p => p.id === e.actor), listener = w.people.find(p => p.id === e.listener);
    if (actor) actor.known[e.referent] = { form: [...e.form], receiptId: e.id };
    if (listener) listener.known[e.referent] = { form: [...(e.received ?? e.form)], receiptId: e.id };
  }
  w.descent = { ...descent, lexicon };
  return w;
}

export function stepNativeCivilization(input: NativeCivilization): NativeCivilization {
  const ctx = contextOf(input.descent), body = input.descent.body;
  if (!ctx || !body || input.people.length < 2 || !input.sites.length) return input;
  const w: NativeCivilization = { ...input, ticks: input.ticks + 1, people: input.people.map(p => ({ ...p, known: { ...p.known }, stories: [...p.stories], games: [...p.games] })),
    episodes: [...input.episodes], practices: input.practices.map(g => ({ ...g, usages: [...g.usages] })), records: [...input.records] };
  const r = rng(hash(`${w.descent.seed}:native:${w.ticks}`));
  // Rotate initiators, but a partner is selected only among co-present inhabitants.
  const actor = w.people[(w.ticks - 1) % w.people.length];
  if (!actor) return w;
  const neighbours = w.people.filter(p => p.id !== actor.id && p.siteId === actor.siteId);
  const listener = neighbours[Math.floor(r() * neighbours.length)], site = w.sites.find(s => s.id === actor.siteId);
  if (!listener || !site) return w;
  const available = w.descent.lexicon.filter(l => l.referent === site.ecologyId || w.descent.tools.some(t => t.id === l.referent));
  const word = available[Math.floor(r() * available.length)];
  if (!word) return w;
  const tool = w.descent.tools.find(t => t.id === word.referent);
  const own = actor.known[word.referent], expected = listener.known[word.referent];
  // Direct demonstration licenses first learning: physical handling, not an omniscient teacher.
  const form = [...(own?.form ?? word.form.units)], pool = channelUnits(body, word.form.channel);
  const received = [...form];
  if (r() < 0.18 && pool.length > 1) received[Math.floor(r() * received.length)] = pool[Math.floor(r() * pool.length)] ?? received[0] ?? '';
  const repeated = form.join('|') === expected?.form.join('|');
  const prior = w.practices.filter(g => g.referent === word.referent && actor.games.includes(g.id));
  // A copying slip is sometimes retained for repeatability after participants can already work
  // together. The new criterion descends from an actual failed/changed form, not a game catalogue.
  const playful = prior.some(g => g.successes >= 2) && (received.join('|') !== form.join('|') || prior.some(g => g.criterion === 'repetition'));
  const criterion = playful ? 'repetition' as const : 'outcome' as const;
  let practice = prior.find(g => g.criterion === criterion);
  const id = `contact:${w.ticks}`;
  if (!practice) {
    practice = { id: `practice:${w.practices.length}`, referent: word.referent, parentIds: [word.referent, id, ...(prior.at(-1) ? [prior.at(-1)?.id ?? ''] : [])],
      sequence: [...(playful ? received : form)], criterion, usages: [], successes: 0 };
    w.practices.push(practice);
  }
  const success = criterion === 'repetition' ? expected?.form.join('|') === practice.sequence.join('|') : repeated;
  const effort = 1 / (1 + practice.successes * 0.15), outcome = success && !playful ? (tool?.values['yield'] ?? 0.3) : 0;
  const parentIds = [word.referent, site.ecologyId, actor.originEpisodeId, listener.originEpisodeId, ...(own ? [own.receiptId] : []), ...(expected ? [expected.receiptId] : [])];
  const e: NativeReceipt = { id, tick: w.ticks, actor: actor.id, listener: listener.id, referent: word.referent, gameId: practice.id, parentIds: [...new Set(parentIds)],
    form, received, success: !!success, effort, response: playful ? 'repeat' : success ? 'coordinate' : 'repair', outcome };
  w.episodes.push(e); practice.usages.push(id); if (success) practice.successes++;
  const taught = playful ? practice.sequence : form;
  actor.known[word.referent] = { form: [...taught], receiptId: id };
  listener.known[word.referent] = { form: [...(playful ? taught : received)], receiptId: id };
  for (const p of [actor, listener]) {
    if (!p.games.includes(practice.id)) p.games.push(practice.id);
    p.stories.push({ id: `${id}:${p.id}`, episodeId: id, fromId: p.id, parentIds, kind: 'witnessed', retainedForm: [...(p === actor ? form : received)], explanationHeld: !playful });
    // Actual telling of one earlier contact to the present partner; old forms can survive the reason.
    const older = p.stories.filter(s => s.episodeId !== id && s.kind === 'witnessed');
    const story = older[Math.floor(r() * older.length)], hearer = p === actor ? listener : actor;
    if (story && !hearer.stories.some(s => s.parentIds.includes(story.id))) hearer.stories.push({ ...story, id: `telling:${id}:${story.id}`, fromId: p.id,
      kind: 'received', parentIds: [story.id, id], explanationHeld: story.explanationHeld && r() > 0.25 });
  }
  w.records.push({ id, parents: e.parentIds, step: w.ticks, domain: 'usage', process: e.response === 'repeat' ? 'a changed form retained in shared repetition' : e.success ? 'coordinated local material work' : 'material work interrupted; overt repair',
    parts: tool?.parts ?? ['template', 'matrix'], values: { success: e.success ? 1 : 0, effort, outcome }, reason: 'Two recorded co-present participants act on a descended material or organism; each learns and remembers their own contact.' });
  return w;
}

export function nativeReadiness(w: NativeCivilization) {
  const reasons: string[] = [];
  if (w.descent.faults.length) reasons.push(...w.descent.faults);
  if (!w.descent.body?.settled || !w.descent.signals) reasons.push('A descended body with working signals is required.');
  if (!w.people.length || !w.sites.length) reasons.push('No inhabited resource sites formed.');
  const names = [...w.people.map(p => p.name), ...w.sites.map(s => s.name)];
  if (new Set(names).size !== names.length) reasons.push('Identifying forms have not differentiated.');
  const ids = new Set(w.episodes.map(e => e.id));
  const unready = w.people.filter(p => p.stories.filter(s => ids.has(s.episodeId)).length < 3 || p.games.filter(id => w.practices.some(g => g.id === id && g.successes >= 2 && g.usages.some(e => w.episodes.some(x => x.id === e && (x.actor === p.id || x.listener === p.id))))).length < 2);
  if (unready.length) reasons.push(`${unready.length} inhabitants are still acquiring individual accounts and practiced games.`);
  return { ready: reasons.length === 0, reasons, unready: unready.map(p => p.id) };
}

export function canEnterNativeWorld(w: NativeCivilization) { return w.replayComplete && nativeReadiness(w).ready; }

export function nativeAccount(w: NativeCivilization, person: NativePerson, story: NativeStory) {
  const e = w.episodes.find(e => e.id === story.episodeId); if (!e) return null;
  const actor = w.people.find(p => p.id === e.actor), listener = w.people.find(p => p.id === e.listener);
  const game = w.practices.find(g => g.id === e.gameId), referent = w.descent.lexicon.find(l => l.referent === e.referent);
  const name = referent?.form.units.join(' ') ?? e.referent;
  const where = w.sites.find(s => s.id === actor?.siteId)?.name ?? '';
  const speaker = w.people.find(p => p.id === story.fromId)?.name ?? story.fromId;
  const opening = story.kind === 'received' ? `${speaker} told me about ` : person.id === e.actor ? 'I remember working with ' : 'I remember watching ';
  const partner = person.id === e.actor ? listener?.name : actor?.name;
  const result = e.response === 'repeat' ? 'We kept repeating the changed form; the repetition mattered, not a material result.'
    : e.success ? `Our forms matched and the work held. It took less effort after earlier attempts.` : `The response did not match. We stopped and demonstrated the form again.`;
  return { text: `${opening}${partner ?? speaker} at ${where}. We used ${story.retainedForm.join(' ')} for ${name}. ${result} ${story.explanationHeld ? '' : 'I have kept the form, but not the reason they first gave.'}`.trim(),
    episode: e, game, actor, listener, referent, where };
}