/**
 * EXEGESIS Atomic Engine
 * Signal, Agent, Coupling — the three primitive atoms.
 */

export interface Signal {
  id: string;
  value: number;
  previousValues: number[];
  label: string;
  type: "resource" | "belief" | "attention" | "pressure" | "schema_weight";
}

export interface Agent {
  id: string;
  label: string;
  observes: string[];
  responseFunction: AgentResponseFunction;
  threshold: number;
  sensitivity: number;
}

export type AgentResponseFunction = (observedValues: Record<string, number>) => number;

export interface Coupling {
  id: string;
  agentId: string;
  signalId: string;
  direction: "amplify" | "dampen" | "invert";
  strength: number;
  delay: number;
}

export interface AtomicSystem {
  signals: Map<string, Signal>;
  agents: Map<string, Agent>;
  couplings: Coupling[];
  tick: number;
  pendingEffects: Array<{ signalId: string; delta: number; applyAtTick: number }>;
}

export type LoopDynamics = "stable" | "oscillating" | "cascading" | "saturated";

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function computeDelta(agentOutput: number, coupling: Coupling): number {
  const magnitude = agentOutput * coupling.strength;
  switch (coupling.direction) {
    case "amplify": return magnitude;
    case "dampen":  return -magnitude;
    case "invert":  return -agentOutput * coupling.strength;
  }
}

export function tickSystem(system: AtomicSystem): AtomicSystem {
  const newSignals = new Map([...system.signals.entries()].map(([id, s]) => [id, { ...s }]));
  const stillPending: typeof system.pendingEffects = [];

  for (const effect of system.pendingEffects) {
    if (effect.applyAtTick <= system.tick) {
      const signal = newSignals.get(effect.signalId);
      if (signal) {
        signal.value = clamp(signal.value + effect.delta, 0, 1);
        signal.previousValues = [...signal.previousValues.slice(-9), signal.value];
      }
    } else {
      stillPending.push(effect);
    }
  }

  for (const agent of system.agents.values()) {
    const observedValues: Record<string, number> = {};
    for (const signalId of agent.observes) {
      const signal = system.signals.get(signalId);
      if (signal) observedValues[signalId] = signal.value;
    }
    const maxObserved = Math.max(...Object.values(observedValues), 0);
    if (maxObserved < agent.threshold) continue;
    const output = agent.responseFunction(observedValues) * agent.sensitivity;
    for (const coupling of system.couplings) {
      if (coupling.agentId !== agent.id) continue;
      const delta = computeDelta(output, coupling);
      if (coupling.delay === 0) {
        const signal = newSignals.get(coupling.signalId);
        if (signal) {
          signal.value = clamp(signal.value + delta, 0, 1);
        }
      } else {
        stillPending.push({ signalId: coupling.signalId, delta, applyAtTick: system.tick + coupling.delay });
      }
    }
  }

  // One observation per tick, including quiet ticks; never one per coupling.
  for (const signal of newSignals.values()) signal.previousValues = [...(system.signals.get(signal.id)?.previousValues ?? []).slice(-63), signal.value];
  return { ...system, signals: newSignals, pendingEffects: stillPending, tick: system.tick + 1 };
}

export function detectLoopDynamics(signal: Signal): LoopDynamics {
  const vals = signal.previousValues;
  if (vals.length < 4) return "stable";
  const recent = vals.slice(-4);
  const last = recent[recent.length - 1];
  if (last !== undefined && (last >= 0.95 || last <= 0.05)) return "saturated";
  const allIncreasing = recent.every((v, i) => i === 0 || v > (recent[i - 1] ?? v));
  const allDecreasing = recent.every((v, i) => i === 0 || v < (recent[i - 1] ?? v));
  if (allIncreasing || allDecreasing) return "cascading";
  const directions = recent.slice(1).map((v, i) => Math.sign(v - (recent[i] ?? v)));
  const alternating = directions.every((d, i) => i === 0 || d !== directions[i - 1]);
  if (alternating && directions.every(d => d !== 0)) return "oscillating";
  return "stable";
}

export function createScarcityPanicSystem(initialPerceivedScarcity: number = 0.3): AtomicSystem {
  const signals = new Map<string, Signal>([
    ["perceived_scarcity", { id: "perceived_scarcity", value: initialPerceivedScarcity, previousValues: [], label: "Perceived scarcity", type: "belief" }],
    ["actual_scarcity",    { id: "actual_scarcity",    value: 0.1, previousValues: [], label: "Actual scarcity",    type: "resource" }],
    ["hoarding_rate",      { id: "hoarding_rate",      value: 0.0, previousValues: [], label: "Hoarding rate",      type: "pressure" }],
  ]);
  const agents = new Map<string, Agent>([
    ["hoarder",   { id: "hoarder",   label: "Anxious resident",          observes: ["perceived_scarcity"], threshold: 0.25, sensitivity: 0.7, responseFunction: (obs) => obs["perceived_scarcity"] ?? 0 }],
    ["reporter",  { id: "reporter",  label: "Community signal amplifier", observes: ["hoarding_rate"],      threshold: 0.1,  sensitivity: 0.5, responseFunction: (obs) => obs["hoarding_rate"] ?? 0 }],
  ]);
  const couplings: Coupling[] = [
    { id: "c1", agentId: "hoarder",  signalId: "actual_scarcity",    direction: "amplify", strength: 0.15, delay: 0 },
    { id: "c2", agentId: "hoarder",  signalId: "hoarding_rate",      direction: "amplify", strength: 0.3,  delay: 0 },
    { id: "c3", agentId: "reporter", signalId: "perceived_scarcity", direction: "amplify", strength: 0.4,  delay: 1 },
  ];
  return { signals, agents, couplings, tick: 0, pendingEffects: [] };
}

export function createSchemaCascadeSystem(initialSchemaSalience: number = 0.4): AtomicSystem {
  const signals = new Map<string, Signal>([
    ["schema_salience",       { id: "schema_salience",       value: initialSchemaSalience, previousValues: [], label: "Schema dominance",      type: "schema_weight" }],
    ["claim_generation_rate", { id: "claim_generation_rate", value: 0.2,                  previousValues: [], label: "Claim generation rate",  type: "attention" }],
    ["warrant_integrity",     { id: "warrant_integrity",     value: 0.8,                  previousValues: [], label: "Warrant integrity",      type: "belief" }],
  ]);
  const agents = new Map<string, Agent>([
    ["claim_generator", { id: "claim_generator", label: "Community claim crystallizer",  observes: ["schema_salience"],       threshold: 0.3, sensitivity: 0.6, responseFunction: (obs) => obs["schema_salience"] ?? 0 }],
    ["warrant_eroder",  { id: "warrant_eroder",  label: "Generational transmission loss", observes: ["claim_generation_rate"], threshold: 0.2, sensitivity: 0.4, responseFunction: (obs) => obs["claim_generation_rate"] ?? 0 }],
  ]);
  const couplings: Coupling[] = [
    { id: "c1", agentId: "claim_generator", signalId: "schema_salience",       direction: "amplify", strength: 0.2,  delay: 1 },
    { id: "c2", agentId: "claim_generator", signalId: "claim_generation_rate", direction: "amplify", strength: 0.25, delay: 0 },
    { id: "c3", agentId: "warrant_eroder",  signalId: "warrant_integrity",     direction: "dampen",  strength: 0.15, delay: 2 },
    { id: "c4", agentId: "warrant_eroder",  signalId: "schema_salience",       direction: "amplify", strength: 0.1,  delay: 0 },
  ];
  return { signals, agents, couplings, tick: 0, pendingEffects: [] };
}

export function createTradeRouteOscillationSystem(): AtomicSystem {
  const signals = new Map<string, Signal>([
    ["route_congestion",    { id: "route_congestion",    value: 0.1, previousValues: [], label: "Route congestion",    type: "resource" }],
    ["agent_flow",          { id: "agent_flow",          value: 0.3, previousValues: [], label: "Agent flow on route", type: "attention" }],
    ["route_attractiveness",{ id: "route_attractiveness",value: 0.7, previousValues: [], label: "Route attractiveness", type: "belief" }],
  ]);
  const agents = new Map<string, Agent>([
    ["router",              { id: "router",              label: "Merchant routing agent", observes: ["route_attractiveness"], threshold: 0.2, sensitivity: 0.8, responseFunction: (obs) => obs["route_attractiveness"] ?? 0 }],
    ["congestion_reporter", { id: "congestion_reporter", label: "Congestion signal",      observes: ["agent_flow"],           threshold: 0.1, sensitivity: 0.6, responseFunction: (obs) => obs["agent_flow"] ?? 0 }],
  ]);
  const couplings: Coupling[] = [
    { id: "c1", agentId: "router",              signalId: "agent_flow",           direction: "amplify", strength: 0.3, delay: 0 },
    { id: "c2", agentId: "congestion_reporter", signalId: "route_congestion",     direction: "amplify", strength: 0.4, delay: 0 },
    { id: "c3", agentId: "congestion_reporter", signalId: "route_attractiveness", direction: "invert",  strength: 0.5, delay: 1 },
  ];
  return { signals, agents, couplings, tick: 0, pendingEffects: [] };
}

export function createCascadeCollapseSystem(initialValue: number = 0.6): AtomicSystem {
  const signals = new Map<string, Signal>([
    ["asset_value",  { id: "asset_value",  value: initialValue, previousValues: [], label: "Asset value",  type: "resource" }],
    ["sell_pressure",{ id: "sell_pressure",value: 0.1,          previousValues: [], label: "Sell pressure", type: "pressure" }],
    ["panic_level",  { id: "panic_level",  value: 0.0,          previousValues: [], label: "Panic level",   type: "belief" }],
  ]);
  const agents = new Map<string, Agent>([
    ["automated_seller", { id: "automated_seller", label: "Automated response agent", observes: ["asset_value"],                threshold: 0.0, sensitivity: 0.9, responseFunction: (obs) => 1.0 - (obs["asset_value"] ?? 1.0) }],
    ["panic_amplifier",  { id: "panic_amplifier",  label: "Human panic response",     observes: ["sell_pressure","panic_level"], threshold: 0.2, sensitivity: 0.7, responseFunction: (obs) => ((obs["sell_pressure"] ?? 0) + (obs["panic_level"] ?? 0)) / 2 }],
  ]);
  const couplings: Coupling[] = [
    { id: "c1", agentId: "automated_seller", signalId: "asset_value",   direction: "dampen",  strength: 0.3, delay: 0 },
    { id: "c2", agentId: "automated_seller", signalId: "sell_pressure", direction: "amplify", strength: 0.4, delay: 0 },
    { id: "c3", agentId: "panic_amplifier",  signalId: "panic_level",   direction: "amplify", strength: 0.5, delay: 0 },
    { id: "c4", agentId: "panic_amplifier",  signalId: "sell_pressure", direction: "amplify", strength: 0.3, delay: 0 },
  ];
  return { signals, agents, couplings, tick: 0, pendingEffects: [] };
}
