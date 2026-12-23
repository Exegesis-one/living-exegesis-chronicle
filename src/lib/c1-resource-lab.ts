// C1 experimental posit, not a physical or biological law.
// Isolated from playable worlds. Explicit finite patches and organism state replace
// a success-probability draw; no learning, reproduction, or evolution is assumed.
export type C1Patch = { id: string; x: number; food: number };
export type C1Agent = { x: number; energy: number; speed: number; sense: number; capacity: number };
export type C1State = { tick: number; patches: C1Patch[]; agent: C1Agent; consumed: number; spent: number };
export type C1Event = { tick: number; from: number; to: number; patchId?: string; taken: number; cost: number };

export function c1Step(state: C1State): { state: C1State; event: C1Event } {
  const { agent } = state;
  if (![agent.x, agent.energy, agent.speed, agent.sense, agent.capacity].every(Number.isFinite) ||
      agent.speed < 0 || agent.sense < 0 || agent.capacity < 0 || agent.energy < 0 ||
      state.patches.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.food) || p.food < 0)) {
    throw new Error('Invalid C1 state');
  }
  // Baseline: immediate sensing only, nearest visible nonempty patch; no memory or planning.
  const visible = state.patches.filter(p => p.food > 0 && Math.abs(p.x - agent.x) <= agent.sense)
    .sort((a, b) => Math.abs(a.x - agent.x) - Math.abs(b.x - agent.x) || a.id.localeCompare(b.id));
  const target = visible[0];
  const distance = target ? target.x - agent.x : 0;
  const dx = Math.sign(distance) * Math.min(Math.abs(distance), agent.speed, agent.energy);
  const x = agent.x + dx;
  const cost = Math.abs(dx);
  const reached = target && Math.abs(target.x - x) < 1e-9;
  const taken = reached ? Math.min(target.food, Math.max(0, agent.capacity - (agent.energy - cost))) : 0;
  const patches = state.patches.map(p => p.id === target?.id ? { ...p, food: p.food - taken } : { ...p });
  const next: C1State = {
    tick: state.tick + 1, patches,
    agent: { ...agent, x, energy: agent.energy - cost + taken },
    consumed: state.consumed + taken, spent: state.spent + cost,
  };
  return { state: next, event: { tick: next.tick, from: agent.x, to: x, patchId: target?.id, taken, cost } };
}

export function c1Run(initial: C1State, steps: number): { state: C1State; events: C1Event[] } {
  if (!Number.isSafeInteger(steps) || steps < 0 || steps > 10000) throw new Error('Invalid C1 duration');
  let state = initial;
  const events: C1Event[] = [];
  for (let i = 0; i < steps; i++) {
    const result = c1Step(state);
    state = result.state;
    events.push(result.event);
  }
  return { state, events };
}

export function c1Audit(initial: C1State, result: ReturnType<typeof c1Run>) {
  const initialFood = initial.patches.reduce((n, p) => n + p.food, 0);
  const finalFood = result.state.patches.reduce((n, p) => n + p.food, 0);
  const massError = Math.abs(initialFood - finalFood - result.state.consumed + initial.consumed);
  const energyError = Math.abs((result.state.agent.energy - initial.agent.energy) -
    ((result.state.consumed - initial.consumed) - (result.state.spent - initial.spent)));
  return {
    massError, energyError,
    acquired: result.state.consumed - initial.consumed,
    moved: result.events.some(e => e.from !== e.to),
    // This baseline has no persistent sensory memory; acquisition alone cannot certify strategy.
    learnedStrategyDemonstrated: false,
    ceiling: 'reactive-resource-acquisition' as const,
  };
}
