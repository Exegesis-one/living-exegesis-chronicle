// Scorecard for choosing worlds to ship. One seed per process: bun scripts/curate-seeds.ts <seed>   env: CEILING (default 120)  Stage 1 is cheap (cloud and materials); stage 2 runs the rich tree.
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { phenotypeOf, CHEMISTRY } from '../src/lib/organism-phenotype';
import { RADIATE } from '../src/lib/trophic-fork';
import { CLOUD, cloudWorldOf } from '../src/lib/cloud-field';
import { materialsOf } from '../src/lib/native-materials';
RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; RADIATE.ceiling = +(process.env.CEILING ?? 120); CLOUD.on = true;
if (process.env.SIGMA) RADIATE.SIGMA = +process.env.SIGMA; if (process.env.SHARE) RADIATE.SHARE = +process.env.SHARE; if (process.env.DETRITUS) RADIATE.DETRITUS = +process.env.DETRITUS; if (process.env.SETTLE) RADIATE.SETTLE = +process.env.SETTLE; if (process.env.SHARP) CHEMISTRY.SHARP = +process.env.SHARP;
const s = +(process.argv[2] ?? 1), sd = (xs: number[]) => { const m = xs.reduce((p, q) => p + q, 0) / (xs.length || 1); return +Math.sqrt(xs.reduce((p, q) => p + (q - m) ** 2, 0) / (xs.length || 1)).toFixed(3); };
const t0 = Date.now(), w = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: s }, true), cl = cloudWorldOf(w.seed, w.pav), ms = materialsOf({ descent: w } as never);
const alive = w.radiation.nodes.filter(x => x.population > 0 && x.extinctAt === undefined), mk = alive.filter(x => x.niche === 'harvester'), ea = alive.filter(x => x.niche === 'ingestor'), rc = alive.filter(x => x.niche === 'recycler');
const ph = mk.map(x => phenotypeOf({ descent: w }, x.id)).filter(Boolean) as NonNullable<ReturnType<typeof phenotypeOf>>[], forms = new Set(ph.map(p => ['form', 'support', 'organ', 'fruit', 'surface'].map(k => p.s[k as never]).join('|')));
const card = {
  seed: s, knobs: { sigma: RADIATE.SIGMA, share: RADIATE.SHARE, sharp: CHEMISTRY.SHARP }, ias: [w.pav.energyFlux, w.pav.fluidMedium, w.pav.mineralPrecipitation, w.pav.fluidDensity, w.pav.inheritanceChannel, w.pav.dissipationRate],
  cloud: { founders: cl.founders.length, hues: cl.hues, tries: cl.tries }, materials: { fuel: ms.filter(x => x.latent.burns > 0.4).length, edge: ms.filter(x => x.latent.edge > 0.6).length, pair: ms.some(x => x.latent.pole) && ms.some(x => x.latent.pullable) },
  tree: { plants: mk.length, animals: ea.length, decomposers: rc.length, forms: forms.size, alive: alive.length, atCeiling: mk.length >= RADIATE.ceiling || ea.length >= RADIATE.ceiling, chainSd: sd(ph.map(p => p.chem?.chain ?? 0)), sweetSd: sd(ph.map(p => p.chem?.sweet ?? 0)), toxicSd: sd(ph.map(p => p.chem?.toxic ?? 0)) }, secs: Math.round((Date.now() - t0) / 1000),
};
console.log('CARD ' + JSON.stringify(card));
