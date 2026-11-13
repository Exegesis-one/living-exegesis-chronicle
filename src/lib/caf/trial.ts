// The trial sheet: one world plotted CAF by CAF, after its IAS is read and its people's body is
// posited. For each CAF the sheet says what the world and the body already FORCE, WARNS where an
// Earth assumption hiding in the CAF's atoms is broken here, and lists what is still OPEN -- the
// questions a person has to posit an answer to. An end-state point can be checked against the sheet.
//
// This is a development instrument, not gameplay. It reads only the world seed, runs in
// milliseconds, saves nothing, and is wired into no game system. It decides nothing by itself: its
// purpose is to make each trial repeatable so that faults can be recorded (trial-log.ts) and the
// ones that keep recurring can be turned into rules.
import type { AmnesiacState } from '../amnesiac';
import { worldSeedOf } from '../community-text';
import { planetaryAffordanceOf, type PAVField, type PlanetaryAffordanceVector } from '../planetary-affordance';
import { positSapientBody, type PositedBody } from '../sapient-body';
import { channelUnits } from '../signal-channels';
import { CAFS, GLOBS, type CafId, type Feedback, type GlobId } from './registry';
import { fillFree, type Filled } from '../free-attributes';
import { telosOf, type Need, type TelosPoint } from './telos';
import { readWorld, type WorldReading } from './world-reading';

export interface CafRow { caf: CafId; label: string; forced: string[]; warnings: string[]; open: string[] }
/** A glob in this world: which of the CAFs it is made of already stand on a broken Earth assumption
 *  here (so the glob cannot take its familiar form), and what it would act back on once it exists. */
export interface GlobRow { glob: GlobId; label: string; madeOf: CafId[]; strained: CafId[]; feedsBack: Feedback[]; open: string[] }
export type NeedStatus = 'met' | 'unmet' | 'open';
export interface NeedCheck { need: Need; status: NeedStatus; why: string; revise?: string }
export interface TrialSheet {
  worldSeed: number;
  ias: Record<PAVField, string>;
  world: WorldReading;
  body: PositedBody;
  /** How this people would hold English, which reached them whole twenty years ago. */
  english: string;
  /** Attributes the history leaves open, filled by a telos suggestion where the history allows it, else drawn. */
  free: Filled[];
  rows: CafRow[];
  globs: GlobRow[];
  telos?: { point: TelosPoint; checks: NeedCheck[]; reachable: NeedStatus };
}

const PAV_FIELDS: readonly PAVField[] = ['energyFlux', 'fluidMedium', 'mineralPrecipitation', 'fluidDensity', 'inheritanceChannel', 'dissipationRate'];

function rowFor(caf: CafId, w: WorldReading, b: PositedBody): Omit<CafRow, 'caf' | 'label'> {
  const has = (c: 'voice' | 'click' | 'sign' | 'touch') => b.channels.includes(c);
  const dark = !w.carrying.sight, lasting = w.persistence.value === 'lasting';
  const forced: string[] = [], warnings: string[] = [], open: string[] = [];
  switch (caf) {
    case 'genes':
      forced.push(`a ${b.mouth}-mouthed body whose young are ${b.rearing}`);
      for (const r of b.rejected) forced.push(`not ${r.mouth}/${r.rearing}: ${r.why}`);
      open.push('how are the young born: one at a time, a litter, a clutch?', 'how many sexes, and who pairs?');
      break;
    case 'phonesemes':
      if (has('voice')) forced.push(`first syllables: ${channelUnits(b, 'voice').join(' ')}`);
      else if (!w.carrying.sound) forced.push('sound does not carry here, so no words of sound');
      else { forced.push('this body has no voice, so no words of sound of its own'); open.push('sound carries here: could a struck or blown tool carry signals? (tool-made signals are not modelled)'); }
      if (has('click')) forced.push(`clicks: ${channelUnits(b, 'click').join(' ')}`);
      if (has('voice')) open.push('which later sounds has this people added to the first syllables, and what caused each?');
      break;
    case 'signs':
      if (has('sign')) forced.push('signs made with the hands and seen');
      if (has('touch')) forced.push(dark || !has('sign') ? 'signs made by touch, the one channel that needs no light' : 'signs by touch are also available');
      if (dark) warnings.push('"light to see by" does not hold: nothing here can be a seen sign');
      forced.push(b.rearing === 'suckled' ? 'first word: the sound free while suckling, said to whoever suckles them'
        : b.rearing === 'provisioned' ? 'first word: the call made while food is brought, said to both parents alike'
        : 'no feeding word forms; the first word goes to the carer the young follow');
      open.push('which of the carrying channels does this people lean on, and what in their work or ground decides it?');
      break;
    case 'marks':
      forced.push(dark ? 'marks are felt, not seen: grooves, knots, raised lines' : 'marks can be seen');
      forced.push(lasting ? 'a mark once made stays' : 'a mark fades and must be remade');
      if (dark) warnings.push('"marks are seen" does not hold here');
      open.push('what was the first thing this people needed to keep a mark of?');
      break;
    case 'tools':
      forced.push(w.fire.value ? 'fire is available for working materials' : 'no flame: nothing is fired, smelted or forged; things are carved, bound, grown or left to set');
      if (!w.fire.value) warnings.push('"fire" does not hold here');
      open.push('what are the first materials to hand, and what do they afford?');
      break;
    case 'architecture':
      forced.push(w.bearing.value === 'weight' ? 'what is built bears its own weight: supports and spans' : 'what is built is held up by what surrounds it: anchors and enclosures against the flow');
      if (w.bearing.value === 'buoyant') warnings.push('"weight bears down" does not hold: support and span are the wrong atoms here');
      if (!w.fire.value) warnings.push('"fire" does not hold: there is no hearth to build around');
      forced.push(lasting ? 'a building left alone stands' : 'a building left alone is soon gone and must be kept up');
      open.push('what is the first shelter for, here: weather, flow, predators, the young?');
      break;
    case 'clothing':
      if (dark) { forced.push('adornment is told by touch: texture, not colour'); warnings.push('"adornment is seen" does not hold here'); }
      open.push('what does this body need covering against, if anything?');
      break;
    case 'foodways':
      forced.push(w.fire.value ? 'food can be cooked' : 'nothing is cooked: food is eaten raw, fermented or preserved');
      if (!w.fire.value) warnings.push('"fire" does not hold here');
      if (b.rearing !== 'suckled') warnings.push('"milk" does not hold: this people does not suckle');
      open.push('what does this people tend or tame, if anything?');
      break;
    case 'kin-rules':
      forced.push(b.rearing === 'self-feeding' ? 'no one is fed by a parent, so kinship cannot rest on who fed whom' : b.rearing === 'provisioned' ? 'both parents bring food, so both are named alike' : 'one parent suckles, so the two parents are named apart');
      open.push('is kinship reckoned by parents, or by the group born together?');
      break;
    case 'rites':
      forced.push(w.cycle.value === 'regular' ? 'the world keeps a regular cycle an observance can return on' : w.cycle.value === 'irregular' ? 'the world\'s cycle cannot be counted ahead: observances answer events, not dates' : 'the world keeps no time: observances follow the body\'s own cycle (a rearing, a generation)');
      if (w.cycle.value !== 'regular') warnings.push('"a year with seasons" does not hold here');
      break;
    case 'stories':
      if (!has('voice')) warnings.push('"told aloud" does not hold: stories are signed');
      open.push('what happened to this people before English that they still tell?');
      break;
    case 'precedent':
      open.push('what was the first quarrel this people had to settle, and over what?');
      break;
    case 'rhythm':
      forced.push(w.carrying.sound ? 'a beat can be heard' : 'a beat is felt, not heard');
      if (!w.carrying.sound) warnings.push('"heard" does not hold here');
      break;
    case 'count':
      forced.push(w.cycle.value === 'regular' ? 'the world offers a cycle to count by' : 'the unit of time has to come from the body, not the world');
      if (w.cycle.value !== 'regular') warnings.push('"a year with seasons" does not hold here');
      open.push('what does this body have to count on?');
      break;
    case 'play':
      open.push('what do the young of this people do before they work?');
      break;
    case 'routes':
      forced.push(dark ? 'a route is followed by hand: a line, a ridge, a cord' : 'a route can be seen and followed by eye');
      forced.push(lasting ? 'a route once worn stays, and is hard to move' : 'a route unused is soon lost');
      if (w.bearing.value === 'buoyant') warnings.push('"walked on the ground" does not hold: routes run through a fluid, in three directions');
      if (dark) warnings.push('"seen" does not hold here');
      break;
  }
  return { forced, warnings, open };
}

export function checkNeed(need: Need, w: WorldReading, b: PositedBody, free: Filled[]): NeedCheck {
  switch (need) {
    case 'regular-cycle': return w.cycle.value === 'regular' ? { need, status: 'met', why: w.cycle.why }
      : { need, status: 'unmet', why: w.cycle.why, revise: 'time it by the body\'s own cycle (a rearing, a clutch, a generation) or by an event, not by the year' };
    case 'egg-laying': {
      const f = free.find(x => x.id === 'birth');
      return f?.source === 'telos' ? { need, status: 'met', why: `the point suggests eggs and nothing established rules them out (young ${b.rearing}; ${w.persistence.value === 'lasting' ? 'things left alone last' : 'things left alone weather'}; ${w.bearing.value})` }
        : { need, status: 'unmet', why: f?.telosRefused ?? 'no birth value was filled', revise: 'make the point about live young (a litter or one at a time), or about a clutch somebody guards' };
    }
    case 'ordinal-count': return { need, status: 'open', why: 'no count is modelled yet; first, second, third has to be posited' };
    case 'shared-building': return { need, status: 'open', why: 'depends on the settlement, not the world: is anything built by all and owned by none?' };
    case 'lasting-marks': return w.persistence.value === 'lasting' ? { need, status: 'met', why: w.persistence.why }
      : { need, status: 'unmet', why: w.persistence.why, revise: 'make the renewing of the marks the point: whoever remakes them holds the office' };
    case 'lasting-route': return w.persistence.value === 'lasting' ? { need, status: 'met', why: w.persistence.why }
      : { need, status: 'unmet', why: w.persistence.why, revise: 'a way that must be walked to exist: its keeping becomes a duty' };
    case 'open-fire': return w.fire.value ? { need, status: 'met', why: w.fire.why } : { need, status: 'unmet', why: w.fire.why, revise: 'replace the fire with something else kept alive and passed on (a culture, a current, a living thing)' };
    case 'seen-signal': return b.channels.includes('sign') ? { need, status: 'met', why: 'sightBy' in b ? String(b.sightBy) : w.carrying.why.sight } : { need, status: 'unmet', why: w.carrying.sight ? 'this body has no seen signal' : w.carrying.why.sight, revise: 'make it a signal that is felt' };
    case 'paired-kin': case 'clone-line': case 'varied-ground': return { need, status: 'open', why: 'settled by the biology (does exchange take hold?), which the narrative grammar reads; the trial sheet does not run it' };
    case 'heard-signal': return b.channels.includes('voice') || b.channels.includes('click') ? { need, status: 'met', why: w.carrying.why.sound }
      : { need, status: 'unmet', why: w.carrying.sound ? 'this body has no voice or click' : w.carrying.why.sound, revise: w.carrying.sound ? 'make it struck or drummed, if tool-made signals are allowed' : 'make it a signal that is felt or seen' };
  }
}

/** Plot one world by its seed. Optionally check one end-state point against it. */
export function cafTrial(worldSeed: number, telosId?: string): TrialSheet {
  // The planetary affordance vector reads nothing from a state but its world seed.
  const pav: PlanetaryAffordanceVector = planetaryAffordanceOf({ worldSeed } as unknown as AmnesiacState);
  const world = readWorld(pav), body = positSapientBody(worldSeed, world.carrying);
  const ias = Object.fromEntries(PAV_FIELDS.map(f => [f, pav[f]])) as Record<PAVField, string>;
  const english = body.channels.includes('voice') ? 'spoken aloud'
    : `this body has no voice, so English would be held in its own channel (${body.channels.join(', ')}) -- UNDECIDED: the alternative is to allow only bodies that can voice English`;
  const free = fillFree(worldSeed, telosId, { world, body }, {}, ['birth']);
  const rows = CAFS.map(c => ({ caf: c.id, label: c.label, ...rowFor(c.id, world, body) }));
  const warned = new Set(rows.filter(r => r.warnings.length).map(r => r.caf));
  const globs: GlobRow[] = GLOBS.map(g => ({ glob: g.id, label: g.label, madeOf: [...g.madeOf], strained: g.madeOf.filter(c => warned.has(c)), feedsBack: [...g.feedsBack],
    open: [`does this people have ${g.label.toLowerCase()} yet, and what caused it?`, 'once it existed, what did it change in each CAF it acts back on?'] }));
  const point = telosId ? telosOf(telosId) : undefined;
  if (!point) return { worldSeed, ias, world, body, english, free, rows, globs };
  const checks = point.needs.map(n => checkNeed(n, world, body, free));
  const reachable: NeedStatus = checks.some(c => c.status === 'unmet') ? 'unmet' : checks.some(c => c.status === 'open') ? 'open' : 'met';
  return { worldSeed, ias, world, body, english, free, rows, globs, telos: { point, checks, reachable } };
}
/** The same sheet for a live book. */
export const cafTrialOf = (s: AmnesiacState, telosId?: string): TrialSheet => cafTrial(worldSeedOf(s), telosId);

/** The sheet as plain text, for a page to show in a <pre> or for pasting into a conversation. */
export function renderTrial(t: TrialSheet): string {
  const lines: string[] = [`CAF TRIAL -- world seed ${t.worldSeed}`, '', 'IAS'];
  for (const f of PAV_FIELDS) lines.push(`  ${f}: ${t.ias[f]}`);
  lines.push('', 'WHAT THE WORLD SETTLES',
    `  sight: ${t.world.carrying.sight ? 'carries' : 'does not carry'} -- ${t.world.carrying.why.sight}`,
    `  sound: ${t.world.carrying.sound ? 'carries' : 'does not carry'} -- ${t.world.carrying.why.sound}`,
    `  this people sees by: ${t.body.sightBy}`,
    `  time: ${t.world.cycle.value} -- ${t.world.cycle.why}`,
    `  building: ${t.world.bearing.value} -- ${t.world.bearing.why}`,
    `  fire: ${t.world.fire.value ? 'yes' : 'no'} -- ${t.world.fire.why}`,
    `  what is left alone: ${t.world.persistence.value} -- ${t.world.persistence.why}`,
    '', 'THE BODY', `  ${t.body.mouth} mouth, young ${t.body.rearing}, channels that carry: ${t.body.channels.join(', ')}`);
  for (const r of t.body.rejected) lines.push(`  rejected ${r.mouth}/${r.rearing}: ${r.why}`);
  lines.push(`  English: ${t.english}`, '', 'FREE ATTRIBUTES (the history leaves these open; a telos point may suggest a value only if nothing established rules it out)');
  for (const f of t.free) {
    lines.push(`  ${f.id}: ${f.value ?? 'NO VALUE'} (${f.source})`);
    for (const c of f.considered) if (c.rejected) lines.push(`    ruled out ${c.value}${c.by === 'telos' ? ' (the point asked for it)' : ''}: ${c.rejected}`);
    if (f.fault) lines.push(`    FAULT: ${f.fault}`);
  }
  lines.push('');
  for (const r of t.rows) {
    lines.push(r.label.toUpperCase());
    for (const x of r.forced) lines.push(`  forced:  ${x}`);
    for (const x of r.warnings) lines.push(`  WARNING: ${x}`);
    for (const x of r.open) lines.push(`  open:    ${x}`);
  }
  lines.push('', 'GLOBS (each arises from several CAFs, then acts back on them)');
  for (const g of t.globs) {
    lines.push(`${g.label.toUpperCase()} -- made of ${g.madeOf.join(', ')}`);
    if (g.strained.length) lines.push(`  STRAINED: cannot take its familiar form here; ${g.strained.join(', ')} already break an Earth assumption`);
    for (const f of g.feedsBack) lines.push(`  acts back on ${f.to}: ${f.how}`);
    for (const x of g.open) lines.push(`  open:    ${x}`);
  }
  if (t.telos) {
    lines.push('', `END-STATE POINT (${t.telos.point.id}): ${t.telos.point.statement}`, `  overall: ${t.telos.reachable}`);
    for (const c of t.telos.checks) lines.push(`  ${c.status.padEnd(5)} ${c.need} -- ${c.why}${c.revise ? ` => revise: ${c.revise}` : ''}`);
  }
  return lines.join('\n');
}

/** A quick look across many worlds: one line each, to pick which to plot in full. */
export function surveyWorlds(fromSeed: number, count: number): string[] {
  return Array.from({ length: count }, (_, i) => {
    const t = cafTrial(fromSeed + i);
    return `${t.worldSeed}: ${t.body.mouth}/${t.body.rearing} [${t.body.channels.join('+')}] ${t.world.carrying.sight ? 'lit' : 'dark'}, time ${t.world.cycle.value}, ${t.world.bearing.value}, ${t.world.fire.value ? 'fire' : 'no fire'}, ${t.world.persistence.value}`;
  });
}
