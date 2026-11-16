/** Instrumentation only. How deep are the NPCs? Per world: distinctness, biography, interpretation, embedding, traceability.
 *  Run: bun scripts/audit-npc-depth.ts [seeds] [ticks]  (default seeds 23,7,11; 2000 ticks). Writes nothing. */
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization, type NativeCivilization, type NativePerson } from '../src/lib/native-civilization';
import { express, LOCI } from '../src/lib/native-temperament';
import { attachOf, resentOf, willOf } from '../src/lib/native-psyche';
import { craftOf, standingOf } from '../src/lib/native-power';
import { LENS_FACETS, lensOf } from '../src/lib/native-inner';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const vector = (w: NativeCivilization, p: NativePerson) => [
  ...LOCI.map(l => express(w, p, l)),
  attachOf(p), clamp(resentOf(p)), willOf(w, p), craftOf(p), 1 - (p.scars ?? 0), clamp((p.trials ?? 0) / 10), clamp(standingOf(w, p)), clamp((p.store ?? 0) / 10), (p.mood + 1) / 2, p.health];
const NAMES = [...LOCI, 'attach', 'resent', 'will', 'craft', 'unscarred', 'trials', 'standing', 'store', 'mood', 'health'];
const sd = (xs: number[]) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); };

function audit(seed: number, ticks: number) {
  const w = growNativeCivilization(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)), ticks, false);
  const alive = w.people.filter(p => p.diedAt === undefined), V = alive.map(p => vector(w, p));
  const live = NAMES.map((n, i) => ({ n, sd: sd(V.map(v => v[i]!)) })), varying = live.filter(x => x.sd >= 0.05);
  const dist = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]!) ** 2, 0));
  const nearest = V.map((v, i) => Math.min(...V.filter((_, j) => j !== i).map(u => dist(v, u))));
  const kinds = (id: string) => new Set((w.lifeEvents ?? []).filter(l => l.personId === id).map(l => l.kind));
  const posits = (p: NativePerson) => new Set((p.posits ?? []).map(x => `${x.state}:${x.aboutId === p.id ? 'self' : 'other'}`));
  const partners = (p: NativePerson) => new Set(w.episodes.filter(e => e.actor === p.id || e.listener === p.id).flatMap(e => [e.actor, e.listener]).filter(x => x !== p.id));
  const evt = (p: NativePerson, k: string) => (w.lifeEvents ?? []).some(l => l.personId === p.id && l.kind === k);
  // Traceability: a nonzero trait should have at least one recorded event behind it.
  const trace = { scars: [0, 0], craft: [0, 0], attach: [0, 0], will: [0, 0], resent: [0, 0] } as Record<string, number[]>;
  for (const p of alive) {
    const t = (k: string, has: boolean, grounded: boolean) => { if (has) { trace[k]![0]!++; if (grounded) trace[k]![1]!++; } };
    t('scars', (p.scars ?? 0) > 0, evt(p, 'wound')); t('craft', craftOf(p) > 0, evt(p, 'craft')); t('attach', p.attach !== undefined && p.attach !== 0.5, evt(p, 'imprint') || p.bornAt === undefined);
    const tk = (w.takings ?? []).some(x => x.takerId === p.id || x.hostId === p.id);
    t('will', (p.willShift ?? 0) !== 0, tk || evt(p, 'deed')); t('resent', (p.resent ?? 0) > 0, tk || evt(p, 'grievance'));
  }
  const mean = (f: (p: NativePerson) => number) => +(alive.reduce((s, p) => s + f(p), 0) / alive.length).toFixed(2);
  // The newer layers: a living from water and food, spoken language, descent, and character.
  const byId = new Map(w.people.map(p => [p.id, p])), depth = (p: NativePerson, d = 0): number => d > 12 ? d : Math.max(d, ...((p.parentIds ?? []).map(id => byId.get(id)).filter((x): x is NativePerson => !!x).map(q => depth(q, d + 1))));
  const speaker = new Set((w.utterances ?? []).flatMap(u => [u.actor, u.listener])), devisers = new Set(Object.values(w.eco?.sites ?? {}).flatMap(s => s.access.map(a => a.by)));
  const sites = Object.values(w.eco?.sites ?? {}), living = alive.map(p => w.eco?.sites[p.siteId]);
  const evCount = (p: NativePerson, k: string) => (w.lifeEvents ?? []).filter(l => l.personId === p.id && l.kind === k).length;
  const extra = {
    living: { sitesWithPractice: sites.filter(x => x.access.length).length, practiceKinds: [...new Set(sites.flatMap(x => x.access.map(a => a.kind)))].sort(), peopleAtSiteWithPractice: living.filter(x => x && x.access.length).length, devisers: devisers.size, withDeed: alive.filter(p => evCount(p, 'deed')).length, foodWebAlive: sites.filter(x => x.plants > 0.02 && x.herb > 0.005).length + '/' + sites.length, stats: w.eco?.stats },
    language: { spoke: alive.filter(p => speaker.has(p.id)).length, meanUtterances: mean(p => (w.utterances ?? []).filter(u => u.actor === p.id).length), withOrderHabit: alive.filter(p => Object.keys(p.order ?? {}).length).length, withCompound: alive.filter(p => Object.values(p.compounds ?? {}).some(c => c.form.length)).length, withMarker: alive.filter(p => Object.values(p.markers ?? {}).some(m => m.unit)).length, displacedLearned: alive.filter(p => Object.values(p.known).some(k => k.heard)).length },
    lineage: { maxGenerations: Math.max(...alive.map(p => depth(p))), withKnownParents: alive.filter(p => (p.parentIds ?? []).length).length, withChildren: alive.filter(p => w.people.some(c => (c.parentIds ?? []).includes(p.id))).length, founders: alive.filter(p => p.bornAt === undefined).length },
    character: { withGrudge: alive.filter(p => Object.keys(p.grudge ?? {}).length).length, resentSd: +sd(alive.map(p => resentOf(p))).toFixed(3), willSd: +sd(alive.map(p => willOf(w, p))).toFixed(3), grievances: (w.lifeEvents ?? []).filter(l => l.kind === 'grievance').length, deeds: (w.lifeEvents ?? []).filter(l => l.kind === 'deed').length },
  };
  return { seed, ticks, ...extra, alive: alive.length, born: alive.filter(p => p.bornAt !== undefined).length,
    distinctness: { dims: NAMES.length, varyingDims: varying.length, flat: live.filter(x => x.sd < 0.05).map(x => x.n), meanNearestNeighbour: +(nearest.reduce((a, b) => a + b, 0) / nearest.length).toFixed(3), nearTwins: nearest.filter(d => d < 0.15).length },
    biography: { meanLifeEventKinds: mean(p => kinds(p.id).size), withNoLifeEvent: alive.filter(p => !kinds(p.id).size).length, meanKnownReferents: mean(p => Object.keys(p.known).length) },
    interpretation: { meanPositKinds: mean(p => posits(p).size), withSelfAscription: alive.filter(p => [...posits(p)].some(x => x.endsWith('self'))).length, withEtiology: alive.filter(p => (p.etiologies ?? []).length).length,
      receivedStoryShare: +(alive.reduce((s, p) => s + p.stories.filter(x => x.kind === 'received').length, 0) / Math.max(1, alive.reduce((s, p) => s + p.stories.length, 0))).toFixed(2) },
    embedding: { meanPartners: mean(p => partners(p).size), withBond: alive.filter(p => (w.bonds ?? []).some(b => !b.endedAt && (b.a === p.id || b.b === p.id))).length },
    // Human-comparison rubric: solitary episodes, shared episodes seen by others, kinds of language game, lens facets.
    inner: { meanSolitaryEpisodes: mean(p => (w.lifeEvents ?? []).filter(l => l.personId === p.id && ['recall', 'anticipate', 'brood'].includes(l.kind)).length), kinds: mean(p => new Set((w.lifeEvents ?? []).filter(l => l.personId === p.id && ['recall', 'anticipate', 'brood'].includes(l.kind)).map(l => l.kind)).size), meanStoriesRehearsed: mean(p => Object.keys(p.rehearsed ?? {}).length), reasonsLost: alive.reduce((n, p) => n + p.stories.filter(x => !x.explanationHeld).length, 0) },
    shared: { contactsWitnessedShare: +(w.episodes.filter(e => e.witnesses?.length).length / Math.max(1, w.episodes.length)).toFixed(2), meanBeliefsAsWitness: mean(p => (w.lifeEvents ?? []).filter(l => l.personId === p.id && l.kind === 'witness').length), warnings: (w.lifeEvents ?? []).filter(l => l.kind === 'warn').length },
    games: { meanPractices: mean(p => p.games.length), meanGameKinds: mean(p => new Set([...(w.episodes.filter(e => e.actor === p.id || e.listener === p.id).map(e => e.response)), ...(p.stories.some(x => x.kind === 'received') ? ['told'] : []), ...((w.lifeEvents ?? []).some(l => l.personId === p.id && l.kind === 'warn') ? ['warned'] : [])]).size) },
    lens: { varyingFacets: LENS_FACETS.filter(f => sd(alive.map(p => lensOf(w, p)[f])) >= 0.05), meanFacetSd: +(LENS_FACETS.reduce((a, f) => a + sd(alive.map(p => lensOf(w, p)[f])), 0) / LENS_FACETS.length).toFixed(3) },
    traceable: Object.fromEntries(Object.entries(trace).map(([k, [n, g]]) => [k, n ? `${g}/${n}` : 'none'])),
  };
}
const seeds = (process.argv[2] ?? '23,53,13,26,17,48,52,55,50,38').split(',').map(Number), ticks = Number(process.argv[3] ?? 4096);
for (const s of seeds) console.log(JSON.stringify(audit(s, ticks)));
