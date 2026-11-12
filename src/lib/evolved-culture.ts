// Working language grows through attempted coordination over existing referents. Steels (1995)
// language-game experiments motivate feedback; our bounded rates and games are engine posits.
import type { DescentRecord, DescentWorld, EvolvedGame } from './descent-types';
import { coinWord, type LexiconContext } from './word-lineage';
import { channelUnits } from './signal-channels';
import { hash, rng } from './library';

export function growTools(world: DescentWorld): DescentRecord[] {
  const body = world.body, ancestor = world.origin.ancestor;
  if (!body || !ancestor) return [];
  const substrate = world.records.filter(n => n.domain === 'chemistry').at(-1);
  if (!substrate) return [];
  const materials = [substrate.id, ancestor.id];
  const tools: DescentRecord[] = [];
  const trials = [
    { process: 'retaining container', parts: ['envelope', 'compartment'] as const, yield: ancestor.boundary.retention },
    { process: 'extended contact probe', parts: ['axis', 'tether'] as const, yield: ancestor.boundary.flexibility },
    { process: 'separating edge', parts: ['axis', 'aperture'] as const, yield: 1 - ancestor.boundary.flexibility },
    { process: 'interlaced support', parts: ['matrix', 'tether'] as const, yield: ancestor.organization.coupling },
  ];
  for (const trial of trials) {
    const id = `tool:${tools.length}`;
    if (trial.yield <= 0.08) continue;
    tools.push({ id, parents: [body.ancestorId, ...materials], step: tools.length, domain: 'tool', process: trial.process,
      parts: [...trial.parts], values: { yield: trial.yield, effort: 1 / (1 + trial.yield) },
      reason: 'A manipulating descendant recombines physically retained boundary, axis, attachment and lattice functions; effective yield gates retention.' });
  }
  return tools;
}

export function evolveCulture(world: DescentWorld, rounds = 96): DescentWorld {
  if (!world.body || !world.signals) return world;
  const tools = growTools(world), lexicon: DescentWorld['lexicon'] = [], episodes: DescentWorld['episodes'] = [], games: EvolvedGame[] = [];
  const ctx: LexiconContext = { worldSeed: world.seed, body: world.body, channels: world.body.channels, dense: world.pav.fluidDensity !== 'thin-gaseous', base: world.signals.best };
  const referents = [...tools, ...world.radiation.records.filter(n => n.values['surviving'] === 1).slice(-6)];
  const learned = new Map<string, Map<string, string[]>>();
  const actors = Array.from({ length: 8 }, (_, i) => `proto-agent:${i}`);
  for (const a of actors) learned.set(a, new Map());
  const records: DescentRecord[] = [];
  for (let step = 0; step < rounds; step++) {
    const r = rng(hash(`${world.seed}:culture:${step}`)), ref = referents[Math.floor(r() * referents.length)]; if (!ref) break;
    const actor = actors[step % actors.length], listener = actors[(step + 1 + Math.floor(r() * (actors.length - 1))) % actors.length];
    if (!actor || !listener) continue;
    let word = lexicon.find(w => w.referent === ref.id);
    if (!word) { word = coinWord(ctx, { id: ref.id, features: ref.parts.map(p => `part:${p}`), frequency: 0.5 }, lexicon, 20); lexicon.push(word); }
    const own = learned.get(actor), other = learned.get(listener), form = own?.get(ref.id) ?? word.form.units;
    const expected = other?.get(ref.id), success = !!expected && expected.join('|') === form.join('|');
    const id = `usage:${step}`, game = games.find(g => g.referent === ref.id), cost = 1 / (1 + (game?.repetitions ?? 0) * 0.15);
    episodes.push({ id, parents: [ref.id, ...(word.parent.startsWith('need:') ? ['body:derived'] : [word.parent]), ...(game?.usages.slice(-1) ?? [])], step,
      actor, listener, referent: ref.id, form: [...form], channel: word.form.channel, success, cost });
    // Public repair teaches a form, but imperfect reception can mutate a unit. It never changes facts.
    const received = [...form], pool = channelUnits(world.body, word.form.channel);
    if (r() < 0.12 && pool.length > 1) { const i = Math.floor(r() * received.length); received[i] = pool[Math.floor(r() * pool.length)] ?? received[i] ?? ''; }
    const episode = episodes.at(-1);
    if (episode) episode.received = [...received];
    own?.set(ref.id, [...form]); other?.set(ref.id, received);
    if (game) { game.usages.push(id); if (success) game.repetitions++; game.currentCost = cost; }
    else games.push({ id: `game:${games.length}`, parents: [ref.id, id], referent: ref.id, sequence: [...form], repetitions: success ? 1 : 0, firstCost: 1, currentCost: cost, usages: [id], interpretation: 'practical' });
    records.push({ id, parents: episodes[episodes.length - 1]?.parents ?? [], step, domain: 'usage', process: success ? 'successful shared coordination' : 'failed coordination and overt repair', parts: ref.parts,
      values: { success: success ? 1 : 0, cost }, reason: 'Listener response is checked against their own acquired form; instruction follows the public failure, not private omniscience.' });
  }
  for (const g of games) records.push({ id: g.id, parents: g.parents, step: rounds, domain: 'game', process: 'worn coordination sequence', parts: ['template', 'tether'],
    values: { repetitions: g.repetitions, firstCost: g.firstCost, currentCost: g.currentCost }, reason: 'Repeated successful usage lowers effort and leaves specific usage records another learner can follow.' });
  // Jones transition: explanatory posits follow publicly observed successes/failures; self-ascription
  // follows received instruction. Sellars (1956); the threshold here is an engine posit.
  const publicFailures = episodes.filter(e => !e.success), repaired = episodes.filter(e => e.success);
  if (publicFailures.length >= 3 && repaired.length >= 3) {
    records.push({ id: 'mind:public-posit', parents: [...publicFailures.slice(0, 3).map(e => e.id), ...repaired.slice(0, 3).map(e => e.id)], step: rounds + 1, domain: 'mind', process: 'public prediction of acquired readiness', parts: ['template', 'tether'], values: { failures: publicFailures.length, successes: repaired.length }, reason: 'Different overt responses to one form motivate an explanatory learned-readiness posit, not direct inspection of an inner state.' });
    records.push({ id: 'mind:self-report', parents: ['mind:public-posit', ...(episodes.at(-1) ? [episodes.at(-1)?.id ?? ''] : [])], step: rounds + 2, domain: 'mind', process: 'instructed self-ascription', parts: ['template', 'compartment'], values: { instruction: 1 }, reason: 'A participant learns to apply the publicly taught readiness distinction to their own response history.' });
  }
  return { ...world, tools, lexicon, episodes, games, records: [...world.records, ...tools, ...records] };
}