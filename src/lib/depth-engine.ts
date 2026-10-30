// Pressure integrals are measured in generations, never in elapsed wall-clock time.
export const GENERATION_TICKS = 240;
export const CHANNELS = ['material_stress', 'kinetic_drag', 'social_strain', 'schema_pressure', 'boundary_friction'] as const;
export type SignalChannel = typeof CHANNELS[number];
export type SignalVector = Record<SignalChannel, number>;
export const THRESHOLDS: SignalVector = { material_stress: 0.4, kinetic_drag: 0.35, social_strain: 0.45, schema_pressure: 0.3, boundary_friction: 0.4 };
export type DepthType = 'quiet' | 'spike' | 'sustained' | 'oscillating' | 'cascading';
export interface PressureSample { tick: number; duration: number; values: SignalVector; eventIds: string[] }
export interface SignalHistory { samples: PressureSample[]; integrals: SignalVector; lastTick: number }
export interface SignalProfile { type: DepthType; integral: number; depth: number; correlation: number; duty: number; peak: number }
export interface CompoundDepth { firstCauseDepth: number; type: DepthType; profiles: Record<SignalChannel, SignalProfile>; correlated: [SignalChannel, SignalChannel][] }
export const clampUnit = (v: number) => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
export const zeroVector = (): SignalVector => ({ material_stress: 0, kinetic_drag: 0, social_strain: 0, schema_pressure: 0, boundary_friction: 0 });

export function crossCorrelation(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length); if (n < 3) return 0;
  const A = a.slice(-n), B = b.slice(-n);
  const ma = A.reduce((s, v) => s + v, 0) / n, mb = B.reduce((s, v) => s + v, 0) / n;
  let cov = 0, va = 0, vb = 0;
  for (let i = 0; i < n; i++) { const x = (A[i] ?? 0) - ma, y = (B[i] ?? 0) - mb; cov += x * y; va += x * x; vb += y * y; }
  return va * vb < 1e-12 ? 0 : Math.max(-1, Math.min(1, cov / Math.sqrt(va * vb)));
}
export function profileSignal(values: number[], threshold: number, integral?: number): SignalProfile {
  const xs = values.map(clampUnit), n = xs.length;
  const area = integral ?? xs.reduce((s, v) => s + Math.max(0, v - threshold) / (1 - threshold), 0);
  const peak = Math.max(0, ...xs), duty = xs.filter(v => v > threshold).length / Math.max(1, n);
  const correlation = crossCorrelation(xs.slice(0, -1), xs.slice(1));
  const changes = xs.slice(1).map((v, i) => v - (xs[i] ?? v));
  const rising = changes.filter(v => v > 0.01).length >= changes.length * 0.75 && (xs.at(-1) ?? 0) > (xs[0] ?? 0) + 0.15;
  const turns = changes.slice(1).filter((v, i) => v * (changes[i] ?? 0) < 0).length;
  let type: DepthType = 'quiet';
  if (peak > threshold) {
    if (n >= 4 && (correlation < -0.3 || turns >= (n - 2) * 0.65)) type = 'oscillating';
    else if (n >= 4 && correlation > 0.7 && rising) type = 'cascading';
    else if (duty >= 0.6 && n >= 2) type = 'sustained';
    else type = 'spike';
  }
  return { type, integral: area, depth: 2 * Math.log2(1 + Math.max(0, area)), correlation, duty, peak };
}
export function appendPressure(history: SignalHistory | undefined, sample: PressureSample): SignalHistory {
  if (history && sample.tick <= history.lastTick) return history;
  const integrals = { ...(history?.integrals ?? zeroVector()) };
  for (const k of CHANNELS) integrals[k] += Math.max(0, clampUnit(sample.values[k]) - THRESHOLDS[k]) / (1 - THRESHOLDS[k]) * Math.max(0, sample.duration) / GENERATION_TICKS;
  return { samples: [...(history?.samples ?? []), sample].slice(-64), integrals, lastTick: sample.tick };
}
export function composeDepths(history?: SignalHistory): CompoundDepth {
  const profiles = Object.fromEntries(CHANNELS.map(k => [k, profileSignal(history?.samples.map(p => p.values[k]) ?? [], THRESHOLDS[k], history?.integrals[k] ?? 0)])) as Record<SignalChannel, SignalProfile>;
  const correlated: [SignalChannel, SignalChannel][] = [];
  for (let i = 0; i < CHANNELS.length; i++) for (const b of CHANNELS.slice(i + 1)) {
    const a = CHANNELS[i]; if (!a) continue;
    if (profiles[a].integral > 0 && profiles[b].integral > 0 && crossCorrelation(history?.samples.map(p => p.values[a]) ?? [], history?.samples.map(p => p.values[b]) ?? []) > 0.6) correlated.push([a, b]);
  }
  const main = [...CHANNELS].sort((a, b) => profiles[b].depth - profiles[a].depth)[0] ?? 'material_stress';
  const involved = new Set(correlated.flat());
  const bonus = CHANNELS.filter(k => involved.has(k) && k !== main).reduce((s, k) => s + profiles[k].integral * 0.35, 0);
  const firstCauseDepth = 2 * Math.log2(1 + profiles[main].integral + bonus);
  const type = correlated.length && CHANNELS.some(k => involved.has(k) && profiles[k].type === 'cascading') ? 'cascading' : profiles[main].type;
  return { firstCauseDepth, type, profiles, correlated };
}