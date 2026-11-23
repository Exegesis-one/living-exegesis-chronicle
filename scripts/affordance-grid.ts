// Affordance grid: resource x operation cells, culled by what a world's IAS allows (gate) and tagged by what the engine has
// (status) and whether a read-time instrument could detect it (detect). Offline and deterministic; changes nothing in the engine.
// Usage: bun scripts/affordance-grid.ts [nSeeds=40]
import { hash, rng } from '../src/lib/library';
import { calendarOf } from '../src/lib/calendar';

const raw = (s: number, f: string) => rng(hash(`${s}:pav:${f}`))();
const opt = (s: number, f: string, n: number) => Math.floor(raw(s, f) * n);
export interface W { seed: number; amp: number; seasonal: boolean; flare: boolean; rot: number; flux: number; medium: number; mineral: number; density: number; inherit: number; decay: number }
export const worldOf = (seed: number): W => { const c = calendarOf(seed); return { seed, amp: c.amp, seasonal: c.seasonal, flare: c.flare, rot: c.rot, flux: opt(seed, 'energyFlux', 4), medium: opt(seed, 'fluidMedium', 4), mineral: opt(seed, 'mineralPrecipitation', 4), density: opt(seed, 'fluidDensity', 4), inherit: opt(seed, 'inheritanceChannel', 4), decay: opt(seed, 'dissipationRate', 3) }; };
// option order: flux [high-periodic, steady-thermal, chaotic-flaring, low-geothermal]; medium [aqueous-rapid, viscous-hydrocarbon, ammoniacal, vapor-sparse];
// mineral [carbon-neutral, silica-heavy, ferrous-alkaline, evaporite-brine]; density [thin-gaseous, dense-supercritical, shallow-marine, deep-abyssal];
// inherit [nucleic, mineral-epitaxy, hydrological-imprinting, symbiotic-inoculation]; decay [rapid-weathering, mineralizing-preservation, glass-static]

type Status = 'built' | 'partial' | 'none';
interface Cell { res: string; op: string; strategy: string; gate: (w: W) => boolean; gateWhy: string; status: Status; where: string; detect: 'ledger' | 'trace' | 'census' | 'none'; evidence?: string }
const any = () => true;
export const CELLS: Cell[] = [
  // plant fruit and seed
  { res: 'fruit/seed', op: 'harvest', strategy: 'gather standing fruit and seed', gate: any, gateWhy: 'always', status: 'built', where: 'FEED, forage', detect: 'trace' },
  { res: 'fruit/seed', op: 'time-shift', strategy: 'follow the fruiting calendar (indicator reading)', gate: w => w.seasonal, gateWhy: 'needs seasons', status: 'none', where: 'indicator learning, unbuilt', detect: 'trace' },
  { res: 'fruit/seed', op: 'store', strategy: 'cache and preserve a surplus for the lean season', gate: w => w.seasonal && w.rot < 0.25, gateWhy: 'seasons and slow spoilage', status: 'partial', where: 'carry/prepare practices; no caching', detect: 'trace' },
  { res: 'fruit/seed', op: 'partner', strategy: 'pay a carrier to pollinate or disperse', gate: any, gateWhy: 'always', status: 'built', where: 'POLL, NECTAR; no dispersal', detect: 'ledger', evidence: 'mutualism readable in 1/4 worlds' },
  { res: 'fruit/seed', op: 'deceive', strategy: 'mimic reward (fruit with no pay-off, mimic pollinator)', gate: any, gateWhy: 'always', status: 'none', where: 'unbuilt', detect: 'ledger' },
  { res: 'fruit/seed', op: 'steal', strategy: 'rob nectar or raid caches without carrying pollen', gate: any, gateWhy: 'always', status: 'none', where: 'unbuilt', detect: 'ledger' },
  { res: 'fruit/seed', op: 'farm', strategy: 'sow, tend and protect a stand', gate: any, gateWhy: 'always', status: 'none', where: 'STAND is plant self-thinning only', detect: 'census' },
  { res: 'fruit/seed', op: 'engineer', strategy: 'burn or clear ground to favour fire-adapted plants', gate: w => w.density === 0, gateWhy: 'oxidiser needed: thin-gaseous (posit)', status: 'none', where: 'fire unbuilt', detect: 'census' },
  // plant bulk
  { res: 'plant bulk', op: 'harvest', strategy: 'graze or browse', gate: any, gateWhy: 'always', status: 'built', where: 'HERB', detect: 'ledger', evidence: 'exploitation pairs in all worlds' },
  { res: 'plant bulk', op: 'defend', strategy: 'toxin and fibre protection against grazing', gate: any, gateWhy: 'always', status: 'partial', where: 'protection read from quality; not selected, plants do not evolve in play', detect: 'census' },
  { res: 'plant bulk', op: 'hide', strategy: 'grow where grazers cannot reach (refuge)', gate: any, gateWhy: 'always', status: 'none', where: 'unbuilt', detect: 'census' },
  { res: 'plant bulk', op: 'partner', strategy: 'house a bodyguard (ant-plant)', gate: any, gateWhy: 'always', status: 'none', where: 'unbuilt', detect: 'ledger' },
  // litter, dead matter
  { res: 'litter/dead matter', op: 'harvest', strategy: 'decompose and recycle (fungal economy)', gate: w => w.decay !== 2, gateWhy: 'not glass-static', status: 'none', where: 'fungus unbuilt; litter exists', detect: 'census' },
  { res: 'litter/dead matter', op: 'partner', strategy: 'mycorrhizal exchange (nutrients for sugar)', gate: w => w.decay !== 2, gateWhy: 'not glass-static', status: 'none', where: 'fungus unbuilt', detect: 'ledger' },
  { res: 'carcass', op: 'harvest', strategy: 'scavenge', gate: w => w.decay !== 0, gateWhy: 'carcass must last: not rapid-weathering', status: 'none', where: 'unbuilt', detect: 'trace' },
  { res: 'carcass', op: 'steal', strategy: 'follow hunters and take the kill (kleptoparasite)', gate: w => w.decay !== 0, gateWhy: 'carcass must last', status: 'none', where: 'unbuilt', detect: 'trace' },
  // animal bodies
  { res: 'prey', op: 'harvest', strategy: 'hunt by tracking and pursuit', gate: any, gateWhy: 'always', status: 'built', where: 'forage0', detect: 'trace', evidence: 'tracking +0.08 hit chance, 3/7 clear' },
  { res: 'prey', op: 'engineer', strategy: 'trap and snare', gate: any, gateWhy: 'always', status: 'built', where: 'HUNTTECH', detect: 'trace', evidence: 'emerged 3/8; yield unmeasured' },
  { res: 'prey', op: 'partner', strategy: 'group drive and ambush', gate: any, gateWhy: 'always', status: 'built', where: 'HUNTTECH', detect: 'trace', evidence: 'emerged 7/8; +0.15 hit chance' },
  { res: 'prey', op: 'time-shift', strategy: 'hunt where and when prey gathers (season, water)', gate: w => w.seasonal, gateWhy: 'needs seasons', status: 'none', where: 'seasonal foraging unbuilt', detect: 'trace' },
  { res: 'prey', op: 'deceive', strategy: 'lure and decoy; carnivorous-plant style bait', gate: any, gateWhy: 'always', status: 'none', where: 'unbuilt; sessile-ingestor census first', detect: 'ledger' },
  { res: 'prey', op: 'engineer', strategy: 'poison bait, arrow or water', gate: any, gateWhy: 'always', status: 'partial', where: 'intoxicant code exists; not on prey', detect: 'trace' },
  { res: 'prey', op: 'partner', strategy: 'animal helper (follower, then partner)', gate: any, gateWhy: 'always', status: 'none', where: 'needs interaction layer rules', detect: 'ledger' },
  { res: 'prey', op: 'farm', strategy: 'herd, pen and breed', gate: any, gateWhy: 'always', status: 'none', where: 'unbuilt', detect: 'census' },
  { res: 'prey', op: 'defend', strategy: 'prey herd or flock defence', gate: any, gateWhy: 'always', status: 'partial', where: 'FLOCK cohesion trait; no positions in the descent', detect: 'census', evidence: 'did not emerge' },
  // living hosts
  { res: 'host body', op: 'parasitise', strategy: 'live on a host (macro or micro parasite)', gate: any, gateWhy: 'always', status: 'partial', where: 'PARA acts on people via patches; no lineage pair', detect: 'trace', evidence: 'no distinguishable effect' },
  { res: 'host body', op: 'parasitise', strategy: 'brood parasitism (use another lineage to raise young)', gate: any, gateWhy: 'always', status: 'none', where: 'unbuilt', detect: 'ledger' },
  { res: 'gut/body', op: 'partner', strategy: 'symbiont digests what the host cannot', gate: w => w.inherit === 3, gateWhy: 'inheritance by symbiotic inoculation', status: 'none', where: 'unbuilt', detect: 'ledger' },
  // energy, medium, minerals
  { res: 'heat/light', op: 'time-shift', strategy: 'hibernate or seasonal torpor', gate: w => w.amp >= 0.4, gateWhy: 'strong seasons', status: 'none', where: 'unbuilt', detect: 'census' },
  { res: 'heat/light', op: 'harvest', strategy: 'exploit flare bursts (pulse feeding)', gate: w => w.flare, gateWhy: 'chaotic-flaring driver', status: 'none', where: 'unbuilt; flare varies year swing only', detect: 'trace' },
  { res: 'heat/light', op: 'harvest', strategy: 'non-solar primary production at geothermal vents', gate: w => w.flux === 3, gateWhy: 'low-geothermal flux', status: 'none', where: 'unbuilt', detect: 'census' },
  { res: 'heat/light', op: 'engineer', strategy: 'control fire for cooking, clearing, hunting', gate: w => w.density === 0, gateWhy: 'oxidiser: thin-gaseous (posit)', status: 'none', where: 'fire unbuilt', detect: 'trace' },
  { res: 'heat/light', op: 'hide', strategy: 'shelter from cold or heat stress', gate: w => w.amp >= 0.3, gateWhy: 'seasons strong enough to hurt', status: 'none', where: 'unbuilt', detect: 'trace' },
  { res: 'medium/water', op: 'relocate', strategy: 'migrate with the seasons', gate: w => w.seasonal, gateWhy: 'needs seasons', status: 'partial', where: 'mobility trait; no seasonal movement', detect: 'trace' },
  { res: 'medium/water', op: 'harvest', strategy: 'aquatic foraging (fish, shellfish, weirs)', gate: w => w.density === 2 || w.medium === 0, gateWhy: 'shallow-marine or aqueous medium', status: 'none', where: 'unbuilt', detect: 'trace' },
  { res: 'minerals', op: 'harvest', strategy: 'salt licks and mineral gathering', gate: w => w.mineral === 3, gateWhy: 'evaporite-brine precipitation', status: 'none', where: 'unbuilt', detect: 'trace' },
  { res: 'minerals', op: 'engineer', strategy: 'pigment, tool and ceramic from mineral (ochre, silica)', gate: w => w.mineral === 1 || w.mineral === 2, gateWhy: 'silica-heavy or ferrous-alkaline', status: 'none', where: 'unbuilt', detect: 'census' },
  // social
  { res: 'knowledge', op: 'trade', strategy: 'teach and copy practices', gate: any, gateWhy: 'always', status: 'built', where: 'shareSkill, COPY', detect: 'trace' },
  { res: 'knowledge', op: 'time-shift', strategy: 'place memory handed down (homing)', gate: w => w.inherit === 2, gateWhy: 'hydrological imprinting', status: 'none', where: 'unbuilt', detect: 'trace' },
  { res: 'labour', op: 'partner', strategy: 'division of labour (trackers, drivers, carriers)', gate: any, gateWhy: 'always', status: 'partial', where: 'roles emerge through practices; not specialised', detect: 'trace' },
  { res: 'toxin hazard', op: 'defend', strategy: 'process food to remove toxin (leach, cook)', gate: any, gateWhy: 'always', status: 'built', where: 'PREP', detect: 'trace' },
];

if (import.meta.main) {
  const n = +(process.argv[2] ?? 40), worlds = Array.from({ length: n }, (_, i) => worldOf(i + 1));
  const rows = CELLS.map(c => ({ c, open: worlds.filter(w => c.gate(w)).length }));
  const pct = (x: number) => `${Math.round((100 * x) / n)}%`;
  console.log(`# Affordance grid, ${CELLS.length} cells, ${n} worlds (seeds 1..${n})\n`);
  for (const st of ['built', 'partial', 'none'] as Status[]) {
    console.log(`## ${st} (${rows.filter(r => r.c.status === st).length})`);
    for (const r of rows.filter(r => r.c.status === st)) console.log(`- [${pct(r.open)} open] ${r.c.res} / ${r.c.op}: ${r.c.strategy}. ${r.c.where}. detect:${r.c.detect}${r.c.evidence ? ' | ' + r.c.evidence : ''}${r.open < n ? ` | gate: ${r.c.gateWhy}` : ''}`);
    console.log();
  }
  const gaps = rows.filter(r => r.c.status !== 'built').sort((a, b) => b.open - a.open);
  console.log('## Largest gaps (open in most worlds, not built)');
  for (const r of gaps.slice(0, 12)) console.log(`- ${pct(r.open)} ${r.c.strategy} (${r.c.res}/${r.c.op}, ${r.c.status})`);
  const per = worlds.map(w => CELLS.filter(c => c.gate(w)).length), unb = worlds.map(w => CELLS.filter(c => c.gate(w) && c.status !== 'built').length);
  console.log(`\n## Per world: open cells min ${Math.min(...per)} max ${Math.max(...per)} mean ${(per.reduce((a, b) => a + b, 0) / n).toFixed(1)}; open and unbuilt mean ${(unb.reduce((a, b) => a + b, 0) / n).toFixed(1)}`);
  const sig = (w: W) => CELLS.filter(c => c.gate(w)).map(c => CELLS.indexOf(c)).join(',');
  console.log(`distinct strategy sets across worlds: ${new Set(worlds.map(sig)).size} of ${n}`);
}
