// Everything the lab can say about ONE world, as plain text sections, for the /caf-lab page to show
// and for pasting into a conversation. It RUNS the real stages and prints what they recorded; it
// invents nothing and changes nothing. Cost for one world: well under a second.
import { planetaryAffordanceOf } from '../planetary-affordance';
import type { AmnesiacState } from '../amnesiac';
import { globCascade } from '../glob-cascade';
import { biology } from '../organism-lineage';
import { positSapientBody } from '../sapient-body';
import { phonemeLineage } from '../phoneme-lineage';
import { coinWord, type Lexeme } from '../word-lineage';
import { composeTrade } from '../composed-trades';
import { readWorld } from './world-reading';
import { cafTrial, renderTrial } from './trial';
import { TELOS_POINTS } from './telos';
import { historyOf } from './narrative-grammar';
import { generateSeed, renderSeed } from './narrative-grammar';
import { generateWorldSeed, renderWorldSeed } from './world-seed';
import { generateKindScenario, joinKinds, renderJoin } from './kind-seeds';

export interface Section { id: string; title: string; text: string }
const f = (x: number, d = 2) => x.toFixed(d);

export function labReport(worldSeed: number, telosId?: string, nSeeds = 6): Section[] {
  const pav = planetaryAffordanceOf({ worldSeed } as unknown as AmnesiacState), world = readWorld(pav);
  const cascade = globCascade(worldSeed, pav, telosId), bio = biology(worldSeed, cascade);
  const body = positSapientBody(worldSeed, world.carrying);
  const out: Section[] = [];

  out.push({ id: 'trial', title: 'Trial sheet (IAS, body, free attributes, CAFs, globs, end-state point)', text: renderTrial(cafTrial(worldSeed, telosId)) });

  const last = cascade.rounds[cascade.rounds.length - 1] ?? [];
  out.push({ id: 'cascade', title: 'Origin of the substrate: one glob dividing and pushing', text: [
    `IAS drives the substrate: ${(['energyFlux', 'fluidMedium', 'mineralPrecipitation', 'fluidDensity', 'inheritanceChannel', 'dissipationRate'] as const).map(k => `${k}=${pav[k]}`).join('; ')}`,
    `${cascade.rounds.length} rounds, ${last.length} pieces at the end; settled: ${cascade.settled}`,
    `energy: started ${f(cascade.initialEnergy)}; injected by the driver ${f(cascade.tally.injected)}, lost ${f(cascade.tally.lost)}`,
    `posit: spin0 ${f(cascade.posit.spin0)}, heat0 ${f(cascade.posit.heat0)}, skew ${f(cascade.posit.skew)}`,
    ...cascade.rejected.map(r => `REJECTED posit (spin0 ${f(r.posit.spin0)}, heat0 ${f(r.posit.heat0)}, skew ${f(r.posit.skew)}): failed ${r.failed.join(', ')}`),
    ...cascade.guesses.map(g => `telos guess: ${g.need} -> ${g.feature ?? 'no feature in the cascade can answer it'}; ${g.met ? `met${g.by ? ` by ${g.by}` : ''}` : 'NOT met'} (${g.why})`),
    `most contained glob (where biology begins): ${cascade.bioSeed.id}, mass ${f(cascade.bioSeed.mass)}, density ${f(cascade.bioSeed.density)}, viscosity ${f(cascade.bioSeed.viscosity)}`,
    '', 'FIRST STEPS', ...cascade.steps.slice(0, 12).map(s => `  round ${s.round} ${s.kind}: ${s.note}`),
  ].join('\n') });

  const sexual = bio.origin?.established !== undefined;
  out.push({ id: 'biology', title: 'Biology: dividing, inheriting, and whether exchange (sex) arises', text: [
    `environment: ${bio.env.why}`, `optima: ${bio.env.names.map((n, i) => `${n}=${f(bio.env.optimum[i] ?? 0)}`).join(', ')}`, `damage per locus per division: ${f(bio.env.baseDamage, 3)}`,
    bio.origin ? `exchange first appeared in generation ${bio.origin.first}${sexual ? `, took hold in generation ${bio.origin.established}` : ' but never took hold'} (damage ${f(bio.origin.at.damageRate, 3)}, load ${f(bio.origin.at.load)}, competence ${f(bio.origin.at.competence)})` : 'exchange never appeared: this world\'s living things are clones',
    `mean fitness over the last 50 generations: with exchange ${f(bio.advantage.withSex, 3)}, clones only (control) ${f(bio.advantage.clonal, 3)}`,
    `reproduction in this world: ${sexual ? 'sexual' : 'clonal'}`,
  ].join('\n') });

  const lin = phonemeLineage(worldSeed, body, pav, body.channels, telosId);
  out.push({ id: 'phonemes', title: 'Phonemes: needs, descent, and the repertoire that survived', text: [
    `channels that carry: ${body.channels.join(', ') || 'none'}`,
    `descent: ${lin.lineage.nodes.length} nodes, ${lin.lineage.trace.length} divisions (${lin.lineage.trace.filter(t => t.kept).length} kept)`,
    ...Object.entries(lin.best.forms).map(([id, form]) => `  ${id}: ${form.channel} ${form.units.join(' ')}`),
    `inventory: ${Object.entries(lin.best.inventory).filter(([, u]) => u.length).map(([c, u]) => `${c}: ${u.join(' ')}`).join('; ')}`,
    ...lin.unmet.map(u => `UNMET ${u.need}: ${u.why}`),
  ].join('\n') });

  const trades = ['heron', 'reed', 'otter', 'fig', 'moss', 'clay'].flatMap((n, i) => ['granular', 'viscous', 'fibrous'].map(r => composeTrade({ id: n + r, name: n, value: 'food', kind: i % 2 ? 'fauna' : 'flora', regime: r as never }))).filter((t, i, a) => t && a.findIndex(x => x?.trade === t.trade) === i).slice(0, 10);
  if (body.channels.length) {
    const ctx = { worldSeed, body, channels: body.channels, dense: pav.fluidDensity !== 'thin-gaseous', base: lin.best }, lex: Lexeme[] = [];
    trades.forEach((t, i) => lex.push(coinWord(ctx, { id: t!.trade, features: [`regime:${t!.regime}`, `kit:${t!.kit}`, `species:${t!.building.split(' ')[0] ?? ''}`], frequency: 1 - i / trades.length }, lex)));
    out.push({ id: 'words', title: 'Words coined as lineages (sample trades, commonest first)', text: lex.map(l => `${l.referent.padEnd(22)} ${l.form.channel.padEnd(6)} ${l.form.units.join(' ').padEnd(24)} ${l.why}; ${l.trace.filter(d => d.kept).length} kept of ${l.trace.length} divisions${l.homophone ? '; FORCED HOMOPHONE' : ''}`).join('\n') });
  }

  const h = historyOf(worldSeed);
  out.push({ id: 'story', title: 'Telos seeds generated from the narrative grammar (about the people as a whole)', text: Array.from({ length: nSeeds }, (_, i) => renderSeed(generateSeed(h, i))).join('\n\n') });
  out.push({ id: 'kinds', title: 'Telos seeds about kinds of people, joined to the biology and body', text: Array.from({ length: nSeeds }, (_, i) => renderJoin(joinKinds(h, generateKindScenario(worldSeed, i)))).join('\n\n') });
  out.push({ id: 'whole', title: 'Whole world seeds (kinds + a story about the first kind)', text: Array.from({ length: nSeeds }, (_, i) => renderWorldSeed(generateWorldSeed(worldSeed, i, h))).join('\n\n') });
  out.push({ id: 'points', title: 'Hand-written end-state points still available to pick', text: TELOS_POINTS.map(p => `${p.id}: ${p.statement}`).join('\n') });
  return out;
}
