// Instrumentation only: Seed 23, 1,000 survey points -> spatial PhasePressure telemetry, then a
// trade-artery ignition test through committed runPreservationAudit. Writes .lovable/phase-geography-audit.json.
// ENGINE POSITS (ours, not measured): local surplus = base + 0.025(humidity-0.5) - 0.02(elevation-0.36);
// latent band 0.02 <= S < 0.04 (the ontology does not define a lower cutoff); hop = 15 survey units;
// corridor half-width 8 units. Preservation savings stay runPreservationAudit's declared +0.01.
import { writeFileSync } from 'node:fs';
import { connectedGeography } from '../src/lib/connected-geography';
import { elevation, humidity } from '../src/lib/hydrology';
import { beginAmnesiac } from '../src/lib/amnesiac';
import { planetaryAffordanceOf } from '../src/lib/planetary-affordance';
import { traverse } from '../src/lib/developmental-routing';
import { sapienceVectorOf, SURVIVAL_FLOOR, type SapienceVector } from '../src/lib/civilization-affordance';
import { phaseGeographyOf, type LocatedPopulation } from '../src/lib/phase-geography';
import { runPreservationAudit, type PreservationContact } from '../src/lib/phase-activation-audit';
import { rng, hash } from '../src/lib/library';

const HOP = 15, HALF_WIDTH = 8, GENERATIONS = 30;
const state = beginAmnesiac(rng(23)); const pav = planetaryAffordanceOf(state); const sites = state.places;
const xs = sites.map(p => p.x), ys = sites.map(p => p.y);
const [minX, maxX, minY, maxY] = [Math.min(...xs) - 25, Math.max(...xs) + 25, Math.min(...ys) - 25, Math.max(...ys) + 25];
const geo = connectedGeography(sites, [{ x: minX, y: minY }, { x: maxX, y: minY }, { x: maxX, y: maxY }, { x: minX, y: maxY }], 23);
const boundaries = [...geo.cells.filter(c => c.water), ...geo.rivers.flatMap(r => r.points)];
const r = rng(2323); const pops: (LocatedPopulation & { vector: SapienceVector; h: number })[] = [];
for (let i = 0; i < 1000; i++) {
  const x = minX + r() * (maxX - minX), y = minY + r() * (maxY - minY);
  const h = elevation({ x, y }, sites, 23), hum = humidity({ x, y }, sites, 23);
  const base = sapienceVectorOf(traverse({}, pav, rng(hash(`loc:${x.toFixed(2)},${y.toFixed(2)}:23`))).path, pav);
  const surplus = Math.max(0.005, Math.min(0.99, base[4] + (hum - 0.5) * 0.025 - (h - 0.36) * 0.02));
  const phase = surplus >= SURVIVAL_FLOOR ? 'active' : surplus >= 0.02 ? 'latent' : 'sub-sapient';
  pops.push({ id: `p${i}`, x, y, phase, surplus, h, vector: [base[0], base[1], base[2], base[3], surplus] });
}
const area = (maxX - minX) * (maxY - minY);
const telemetry = phaseGeographyOf(pops, boundaries, { hop: HOP, area });

// Trade artery: line from the active centroid through the latent centroid, across the whole survey.
const mean = (a: typeof pops, f: (p: typeof pops[0]) => number) => a.reduce((s, p) => s + f(p), 0) / a.length;
const act = pops.filter(p => p.phase === 'active'), lat = pops.filter(p => p.phase === 'latent');
const A = { x: mean(act, p => p.x), y: mean(act, p => p.y) }, B = { x: mean(lat, p => p.x), y: mean(lat, p => p.y) };
const len = Math.hypot(B.x - A.x, B.y - A.y) || 1; const ux = (B.x - A.x) / len, uy = (B.y - A.y) / len;
const offAxis = (p: { x: number; y: number }) => Math.abs((p.x - A.x) * -uy + (p.y - A.y) * ux);
const eligible = pops.filter(p => p.phase !== 'sub-sapient');
const edges = (keep: (p: typeof pops[0]) => boolean): PreservationContact[] => {
  const out: PreservationContact[] = []; const pool = eligible.filter(keep);
  for (const t of pool) if (t.phase === 'latent') for (const s of pool) if (s !== t && Math.hypot(s.x - t.x, s.y - t.y) <= HOP) out.push({ sourceId: s.id, targetId: t.id });
  return out;
};
const scenario = (name: string, contacts: PreservationContact[]) => {
  const run = runPreservationAudit(pops.map(p => ({ id: p.id, phase: p.phase, vector: p.vector })), contacts, GENERATIONS);
  const byId = new Map(pops.map(p => [p.id, p]));
  const births = run.births.map(b => ({ ...b, distanceFromSource: Math.hypot(byId.get(b.populationId)!.x - byId.get(b.sourceId)!.x, byId.get(b.populationId)!.y - byId.get(b.sourceId)!.y), secondary: byId.get(b.sourceId)!.phase === 'latent' }));
  const perGen: Record<number, number> = {}; for (const b of births) perGen[b.generation] = (perGen[b.generation] ?? 0) + 1;
  return { name, contacts: contacts.length, activations: births.length, secondaryActivations: births.filter(b => b.secondary).length,
    activationsByGeneration: perGen, meanDistanceFromSource: births.length ? mean(births as never, (b: any) => b.distanceFromSource) : 0,
    pressureStart: run.timeline[0]!.pressure.worldPhasePressure, pressureEnd: run.timeline.at(-1)!.pressure.worldPhasePressure,
    latentEnd: run.timeline.at(-1)!.pressure.latentCount, assumptions: run.assumptions };
};
const corridorActives = act.filter(p => offAxis(p) <= HALF_WIDTH).length;
const corridorLatents = lat.filter(p => offAxis(p) <= HALF_WIDTH);
const out = { seed: 23, posits: { HOP, HALF_WIDTH, GENERATIONS, latentLowerCutoff: 0.02, surplusLandscape: 'base + 0.025(hum-0.5) - 0.02(h-0.36)' },
  telemetry, deficitHistogram: { 'ΔS<=0.01 (ignitable by +0.01)': lat.filter(p => SURVIVAL_FLOOR - p.surplus <= 0.01).length, 'ΔS>0.01': lat.filter(p => SURVIVAL_FLOOR - p.surplus > 0.01).length },
  corridor: { activesInCorridor: corridorActives, latentsInCorridor: corridorLatents.length, ignitableInCorridor: corridorLatents.filter(p => SURVIVAL_FLOOR - p.surplus <= 0.01).length },
  scenarios: [scenario('no-contact', []), scenario('trade-artery', edges(p => offAxis(p) <= HALF_WIDTH)), scenario('full-hop-connectivity', edges(() => true))] };
writeFileSync('.lovable/phase-geography-audit.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify({ ...out, scenarios: out.scenarios.map(({ assumptions, ...s }) => s) }, null, 2));
