import type { AmnesiacState, Community } from './amnesiac';
import { tickSystem, type Signal, type Agent, type Coupling, type AtomicSystem } from './atomic';
import { appendPressure, CHANNELS, GENERATION_TICKS, THRESHOLDS, zeroVector, clampUnit, type SignalHistory, type SignalVector } from './depth-engine';
import { currentSignals, extractGenerationSignals } from './signal-extraction';
import { foundingAtoms, deriveFoundingCustoms, mutateCustom, customAccount, type AtomicCustom } from './superstition';
export interface CommunityAtomicState {
  version: 1; startTick: number; lastTick: number; systemTick: number; signals: Signal[];
  pendingEffects: AtomicSystem['pendingEffects']; totals: SignalVector; exposures: number; populationTotal: number; history?: SignalHistory;
}
/** Seed only missing foundations, retaining existing custom indices and inherited readings. */
export function ensureAtomicFoundations(s: AmnesiacState): AmnesiacState {
  if (!s.world) return s;
  let changed = false;
  const communities = s.world.communities.map(g => {
    if (g.customs.some(c => c.atomic)) return g;
    const founder = s.characters.find(c => g.residents.includes(c.id)); if (!founder) return g;
    const atoms = foundingAtoms(s, g, founder); if (!atoms) return g;
    changed = true;
    const customs = deriveFoundingCustoms(atoms).map(atomic => ({ text: atomic.practice, citation: { ...atoms.citation, note: atomic.warrant }, atomic }));
    return { ...g, customs: [...g.customs, ...customs] };
  });
  return changed ? { ...s, world: { ...s.world, communities } } : s;
}
function systemFor(g: Community, measured: SignalVector): AtomicSystem {
  const old = g.atomic;
  const signals = new Map(CHANNELS.map(id => {
    const prior = old?.signals.find(v => v.id === id);
    // Feedback changes interpretation pressure, never creates grain or ledger deeds.
    return [id, { id, label: id.replaceAll('_', ' '), type: 'pressure' as const, previousValues: prior?.previousValues ?? [], value: clampUnit(measured[id] * 0.8 + (prior?.value ?? measured[id]) * 0.2) }];
  }));
  const agents = new Map<string, Agent>(), couplings: Coupling[] = [];
  for (const custom of g.customs) {
    const a = custom.atomic; if (!a) continue;
    const stage = customAccount(a, old?.history).stage;
    const pressure = signals.get(a.channel)?.value ?? 0;
    if (pressure <= THRESHOLDS[a.channel]) continue;
    agents.set(a.id, { id: a.id, label: a.practice, observes: [a.channel], threshold: THRESHOLDS[a.channel], sensitivity: 0.3, responseFunction: obs => Math.max(0, (obs[a.channel] ?? 0) - THRESHOLDS[a.channel]) });
    const target = a.schema === 'contractual' ? 'boundary_friction' : 'schema_pressure';
    couplings.push({ id: `${a.id}:attention`, agentId: a.id, signalId: target, direction: 'amplify', strength: 0.25, delay: 1 });
    if (stage !== 'practice') couplings.push({ id: `${a.id}:repair`, agentId: a.id, signalId: a.channel, direction: 'dampen', strength: 0.15, delay: 0 });
  }
  return { signals, agents, couplings, tick: old?.systemTick ?? 0, pendingEffects: old?.pendingEffects ?? [] };
}
/** Bounded active-time sampling: intermediate exposure preserves sustained pressure, generation output every 240 ticks. */
export function runTransmissionTick(input: AmnesiacState): AmnesiacState {
  let s = ensureAtomicFoundations(input); const world = s.world; if (!world || world.ticks % 12 !== 0) return s;
  const tick = world.ticks;
  const communities = world.communities.map(g => {
    if (g.atomic?.lastTick === tick) return g;
    const start = g.atomic?.startTick ?? Math.max(g.foundedTick ?? tick, tick - 12);
    const duration = tick - (g.atomic?.lastTick ?? start); if (duration <= 0) return g;
    const measured = currentSignals(s, g), system = tickSystem(systemFor(g, measured));
    const totals = { ...(g.atomic?.totals ?? zeroVector()) };
    for (const k of CHANNELS) totals[k] += (system.signals.get(k)?.value ?? measured[k]) * duration;
    const exposures = (g.atomic?.exposures ?? 0) + duration;
    const populationTotal = (g.atomic?.populationTotal ?? 0) + g.residents.length * duration;
    let history = g.atomic?.history, customs = g.customs;
    let nextStart = start, nextTotals = totals, nextExposures = exposures, nextPopulation = populationTotal;
    if (tick % GENERATION_TICKS === 0) {
      const events = extractGenerationSignals(s, g, start, tick, populationTotal / exposures);
      const values = zeroVector(); for (const k of CHANNELS) values[k] = clampUnit(totals[k] / exposures + events.values[k]);
      const sampled = appendPressure(history, { tick, duration: exposures, values, eventIds: events.eventIds });
      history = sampled;
      customs = customs.map(c => c.atomic ? { ...c, atomic: mutateCustom(c.atomic, sampled, tick) } : c);
      nextStart = tick; nextTotals = zeroVector(); nextExposures = 0; nextPopulation = 0;
    }
    const atomic: CommunityAtomicState = { version: 1, startTick: nextStart, lastTick: tick, systemTick: system.tick, signals: [...system.signals.values()], pendingEffects: system.pendingEffects, totals: nextTotals, exposures: nextExposures, populationTotal: nextPopulation, ...(history ? { history } : {}) };
    return { ...g, customs, atomic };
  });
  s = { ...s, world: { ...world, communities } }; return s;
}
export function religiousCustoms(g: Community): AtomicCustom[] { return g.customs.flatMap(c => c.atomic ? [c.atomic] : []); }