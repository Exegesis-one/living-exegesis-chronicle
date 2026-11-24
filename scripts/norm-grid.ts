// Norm grid: environment x domain cells, each saying what norm could form there, the causal chain that would grow it (nothing assigned),
// the engine state that would carry the signal, and what the engine has (status). Offline, deterministic; changes nothing in the engine.
// Every norm is read to grow the same way: a COST or BENEFIT falls on someone (signal) -> it is felt as grievance or gratitude -> it is traced/told (found)
// -> the place answers (condemn / reward / avoid) -> repeated answers harden into strength -> strength becomes RESTRAINT that holds a desire back (pent)
// -> held desire seeks lawful outlets (acclaim, tribute, licence). The grid says, per environment, which costs arise and which responses are open.
// Usage: bun scripts/norm-grid.ts [nSeeds=40]
import { worldOf, type W } from './affordance-grid';

export type Status = 'built' | 'partial' | 'none';
export const DOMAINS = ['goods', 'mates', 'budding', 'violence', 'commons', 'ground', 'word', 'labour', 'bound'] as const;
export type Domain = typeof DOMAINS[number];
export interface Cell { env: string; domain: Domain; norm: string; chain: string; signal: string; status: Status; where: string; gate: (w: W) => boolean; gateWhy: string }
const any = () => true;
export const ENVS: Record<string, string> = {
  lean: 'seasonal scarcity: a lean season that bites',
  glut: 'storable surplus: food keeps (slow spoilage)',
  rotting: 'perishable glut: food spoils fast',
  patch: 'patchy, defensible resource (water, grove, shore)',
  diffuse: 'diffuse resource: food everywhere, thin',
  hazard: 'hazardous ground: cliff, river, thicket, beasts',
  crowd: 'crowding: more people than the place carries',
  sparse: 'sparse and mobile: people far apart, travel costly',
  flare: 'chaotic catastrophe: flares, sudden loss',
  raid: 'reachable neighbours: unequal stores, weak retaliation',
  danger: 'protection scarce: hunted, famine, exile',
  clonal: 'clonal people: budding, no sexes',
  skew: 'sexed with a skewed ratio or scarce partners',
  plague: 'contagion and toxin: sickness no one can trace',
};
export const CELLS: Cell[] = [
  // lean season
  { env: 'lean', domain: 'goods', norm: 'share-in-need: a holder with plenty must give to the starving; hoarding in the lean season is shameful', chain: 'someone starves while another holds -> slight on holder -> told -> condemned -> strength; holders who share gain standing', signal: 'store gap within a site in lean months (calendar amp x seasonal)', status: 'partial', where: 'goods desire + steal deed exist; no sharing norm, no lean-season trigger', gate: w => w.seasonal && w.amp > 0.3, gateWhy: 'needs a lean season' },
  { env: 'lean', domain: 'goods', norm: 'first-fruits and stinted harvest: do not take the last of a stand', chain: 'stand stripped -> next lean season hungrier -> place hurt memory -> told', signal: 'flora depletion + hunger after', status: 'none', where: 'depletion exists (FLORA); no norm reads it', gate: w => w.seasonal, gateWhy: 'seasons' },
  { env: 'lean', domain: 'budding', norm: 'no budding into a lean season: bud only above a store threshold', chain: 'bud boom -> famine -> memory of too many -> custom of a threshold', signal: 'births before lean vs deaths in it, per site', status: 'none', where: 'BUDLAW proposed', gate: w => w.seasonal && w.amp > 0.3, gateWhy: 'needs a lean season' },
  { env: 'lean', domain: 'labour', norm: 'caching duty: the able lay by for the lean season and may be repaid in kind', chain: 'cachers survive lean -> copied (prestige) -> reciprocal claim', signal: 'cache stock vs survival', status: 'partial', where: 'KEEP/storage, no duty or claim', gate: w => w.seasonal && w.rot < 0.3, gateWhy: 'seasons and keepable food' },
  // glut
  { env: 'glut', domain: 'goods', norm: 'property in stores: what you laid by is yours; inheritance of stores', chain: 'raid on a cache -> grudge -> condemned -> strength; estates passed by weighted grounds', signal: 'store held x steal rate', status: 'built', where: 'PROPERTY custom, bequeath, steal deed', gate: w => w.rot < 0.3, gateWhy: 'keepable food' },
  { env: 'glut', domain: 'labour', norm: 'tribute for closeness: surplus flows to the acclaimed for proximity or protection', chain: 'holder with surplus wants standing -> gives to the famed -> returned favour -> custom', signal: 'wealth gap + fame', status: 'none', where: 'tribute flow queued', gate: w => w.rot < 0.3, gateWhy: 'surplus exists' },
  { env: 'glut', domain: 'goods', norm: 'debt and gift: unreturned gifts shame the taker', chain: 'gift -> unreturned -> grudge -> reciprocity norm', signal: 'give/take ledger per pair', status: 'none', where: 'unbuilt', gate: w => w.rot < 0.3, gateWhy: 'surplus exists' },
  // rotting
  { env: 'rotting', domain: 'goods', norm: 'no norm of hoarding: what cannot keep must be eaten or shared, so sharing is the cheap default', chain: 'glut spoils -> giving costs nothing -> gift gains standing -> expectation', signal: 'spoilage rate vs store gap', status: 'none', where: 'unbuilt', gate: w => w.rot >= 0.3, gateWhy: 'fast spoilage' },
  { env: 'rotting', domain: 'violence', norm: 'feast-sharing of kills: the hunter apportions, the stingy are shamed', chain: 'kill too big to keep -> sharing -> stinginess felt -> shame', signal: 'carcass yield vs spoil', status: 'none', where: 'carcass scavenging unbuilt', gate: w => w.rot >= 0.3, gateWhy: 'fast spoilage' },
  // patch
  { env: 'patch', domain: 'ground', norm: 'rights to the patch: who may drink, fish or pick, and when', chain: 'crowding at the patch -> fight or fouling -> condemned -> order of use', signal: 'tile water/fruit density x people at tile', status: 'partial', where: 'water on tile map; no use-rights', gate: any, gateWhy: 'always' },
  { env: 'patch', domain: 'commons', norm: 'do not foul the water', chain: 'befouling -> sickness -> found -> condemned -> strength', signal: 'water dirt (e.dirt) + sick count', status: 'built', where: 'befoul deed + norm', gate: any, gateWhy: 'always' },
  { env: 'patch', domain: 'violence', norm: 'no blood at the water: truce at the shared patch', chain: 'killing at a patch drives others off -> shared loss -> truce', signal: 'injure at patch tile', status: 'none', where: 'unbuilt', gate: any, gateWhy: 'always' },
  // diffuse
  { env: 'diffuse', domain: 'goods', norm: 'weak property: nothing worth defending, so little norm against taking', chain: 'taking costs little -> few grievances -> no norm', signal: 'resource density per tile', status: 'partial', where: 'falls out of absence of norms', gate: any, gateWhy: 'always' },
  // hazard
  { env: 'hazard', domain: 'ground', norm: 'trail custom: use the known way; the dangerous place is named, avoided or crossed with ritual', chain: 'harm on a leg -> told -> exaggerated -> deterrence; safe crossers correct', signal: 'hazardsOf per leg, harm draws', status: 'built', where: 'TRAILS legs, tales, deterrence', gate: any, gateWhy: 'always' },
  { env: 'hazard', domain: 'word', norm: 'boast and warning: exaggeration earns acclaim; a false guide is shamed when found out', chain: 'tellers inflate -> followers harmed or safe -> trust adjusts', signal: 'seen vs told per leg', status: 'partial', where: 'inflation built; no correction or shame', gate: any, gateWhy: 'always' },
  { env: 'hazard', domain: 'labour', norm: 'guide duty and toll: the one who knows the way leads, and is paid or honoured', chain: 'guided passage -> fewer losses -> gift to guide -> role', signal: 'legs known per person', status: 'none', where: 'unbuilt', gate: any, gateWhy: 'always' },
  { env: 'hazard', domain: 'violence', norm: 'blame of the beast: harm is put to a monster, not a person', chain: 'unexplained harm -> personified -> told', signal: 'beasts along route', status: 'partial', where: 'MONSTER scale queued', gate: any, gateWhy: 'always' },
  // crowd
  { env: 'crowd', domain: 'budding', norm: 'limits on budding or duty to found a daughter site', chain: 'crowding + famine -> grievance at new buds -> licence / dispersal duty', signal: 'founding crowding score', status: 'partial', where: 'founding exists; no norm', gate: any, gateWhy: 'always' },
  { env: 'crowd', domain: 'ground', norm: 'territorial edge: who may forage where', chain: 'overlap -> contest -> truce line', signal: 'overlap of foraging reaches', status: 'none', where: 'unbuilt', gate: any, gateWhy: 'always' },
  { env: 'crowd', domain: 'violence', norm: 'rank order: contests settled by display and standing to avoid injury', chain: 'injury costs both -> display replaces blow -> rank', signal: 'injure deed vs standing gap', status: 'partial', where: 'standingOf, injure deed', gate: any, gateWhy: 'always' },
  // sparse
  { env: 'sparse', domain: 'word', norm: 'hospitality and safe passage for strangers', chain: 'traveller needs shelter -> host repaid later -> norm', signal: 'trips between sites, TRAVEL reach', status: 'none', where: 'TRAVEL exists, no hospitality', gate: any, gateWhy: 'always' },
  { env: 'sparse', domain: 'mates', norm: 'exogamy: partners from far, to avoid kin', chain: 'near kin offspring weak -> avoid -> far bonds valued', signal: 'kin distance of bonds', status: 'partial', where: 'kin avoidance in bonding', gate: any, gateWhy: 'always' },
  // flare
  { env: 'flare', domain: 'labour', norm: 'shelter and mourning duties after loss; shared rebuilding', chain: 'flare destroys -> aid or none -> gratitude/grudge', signal: 'calendar flare events x losses', status: 'none', where: 'flare in calendar; no response', gate: w => w.flare, gateWhy: 'chaotic flaring' },
  { env: 'flare', domain: 'word', norm: 'omen and taboo: avoid the place or act that preceded catastrophe', chain: 'event follows an act -> blamed -> taboo (false cause ok)', signal: 'flare tick vs prior deeds', status: 'none', where: 'unbuilt', gate: w => w.flare, gateWhy: 'chaotic flaring' },
  // clonal
  { env: 'clonal', domain: 'budding', norm: 'budding licence, quota, queue or dispersal duty', chain: 'see lean and crowd: surplus-bound budding creates grievance when it crowds', signal: 'store >= BUDDING_STORE vs site capacity', status: 'none', where: 'BUDLAW proposed', gate: any, gateWhy: 'applies where clones exist' },
  { env: 'clonal', domain: 'labour', norm: 'surplus gift to kin or elders for the right to bud', chain: 'budding costs the line; kin claim a share', signal: 'store transfer at bud', status: 'none', where: 'unbuilt', gate: any, gateWhy: 'applies where clones exist' },
  { env: 'clonal', domain: 'word', norm: 'lineage honour: a line stands by the repute of its founder', chain: 'founder fame -> buds inherit standing', signal: 'lineId + fame', status: 'none', where: 'lineId exists', gate: any, gateWhy: 'applies where clones exist' },
  // skew
  { env: 'skew', domain: 'mates', norm: 'bride-service, courting rules, marriage rules, guarded partners', chain: 'scarce partners -> take deeds -> grudge -> condemned -> guarded; acclaim is the lawful route', signal: 'sex ratio per site, take deed', status: 'partial', where: 'MATING, take deed; norm only if take is found', gate: any, gateWhy: 'applies where sexes exist' },
  { env: 'skew', domain: 'violence', norm: 'duel and display between rivals', chain: 'rivalry for a mate -> injure -> rank', signal: 'lead desire mate x crowd', status: 'partial', where: 'injure via standing', gate: any, gateWhy: 'applies where sexes exist' },
  // plague
  { env: 'plague', domain: 'violence', norm: 'blame and exile of the one held responsible', chain: 'untraced sickness -> accuse -> exile', signal: 'sick >= 2 in tight place', status: 'built', where: 'accuse deed, exile', gate: any, gateWhy: 'always' },
  { env: 'plague', domain: 'goods', norm: 'food taboo: do not eat what sickened', chain: 'intox -> told -> taboo', signal: 'INTOX events', status: 'partial', where: 'INTOX/PREP; no taboo norm', gate: any, gateWhy: 'always' },
  { env: 'plague', domain: 'ground', norm: 'quarantine: avoid the sick or their ground', chain: 'sickness at a site -> avoidance -> custom', signal: 'infect norm strength', status: 'partial', where: 'infect norm exists; no avoidance', gate: any, gateWhy: 'always' },
  // bondage: five ways a person comes to be bound (consent differs; so does how long it lasts and how it ends)
  { env: 'raid', domain: 'bound', norm: 'captive servitude: people taken in a raid are held to work, their children possibly too', chain: 'raid pays once -> keeping the taken pays for life -> custom of holding, of who may be held, of their children', signal: 'labour-scaled strategies, surplus that keeps, reach to captives\' home, marker difference', status: 'none', where: 'bound status, escape and revolt unbuilt', gate: any, gateWhy: 'where neighbours are reachable' },
  { env: 'glut', domain: 'bound', norm: 'debt bondage: an unpaid debt becomes service to the creditor', chain: 'deed leaves a debt -> unpaid -> service -> a tier of the bound', signal: 'Debt ledger (debtor, creditor, owed, paid)', status: 'partial', where: 'Debt ledger exists; service does not follow', gate: w => w.rot < 0.3, gateWhy: 'keepable surplus' },
  { env: 'crowd', domain: 'bound', norm: 'penal servitude: those found out serve those they wronged or the place', chain: 'deed found -> response set grows beyond shame, shun, putting right and exile -> binding', signal: 'responses to found deeds', status: 'none', where: 'Response set has no binding', gate: any, gateWhy: 'always' },
  { env: 'danger', domain: 'bound', norm: 'willing clientage: service and loyalty given to a holder for protection or food (rare; voluntary at the start)', chain: 'a person hunted, starving or exiled has little to bargain with -> protector with surplus and force offers terms -> exit costs rise -> bond ratchets toward coercion', signal: 'need (hunger, hurt, exile) against a nearby holder\'s surplus and standing', status: 'none', where: 'unbuilt', gate: any, gateWhy: 'always' },
  { env: 'raid', domain: 'bound', norm: 'inherited status: the children of the bound are bound, or freed, or absorbed', chain: 'bound parents -> custom learned like property grounds (mother, father, holder) -> descent of status', signal: 'PROPERTY custom grounds extended to status', status: 'partial', where: 'inheritance grounds exist for goods only', gate: any, gateWhy: 'where bondage exists' },
  { env: 'raid', domain: 'bound', norm: 'release and assimilation: the bound freed, adopted or married in', chain: 'long service -> kin ties form -> custom of release', signal: 'bonds between bound and free; years of service', status: 'none', where: 'unbuilt', gate: any, gateWhy: 'where bondage exists' },
  { env: 'raid', domain: 'violence', norm: 'raiding as a habit, or a taboo against it, depending on payoff, retaliation and exchange ties', chain: 'payoff > cost of retaliation and no exchange ties -> habit; costly retaliation or kin ties -> taboo', signal: 'store gaps, reach, grudges across sites, mates exchanged', status: 'none', where: 'raid deed and cross-site grudge unbuilt', gate: any, gateWhy: 'where neighbours are reachable' },
];

// Which accounts predict a norm in each cell, and by what path. Several per cell means competing predictions the engine can run as separate switches and compare.
export const BY: Record<string, string[]> = {
  'lean/goods': ['Durkheim: shared condemnation of the hoarder', 'Boehm: coalition against the hoarder', 'Mauss: gift obligation', 'Girard: hoarder as scapegoat', 'Ostrom: graduated sanction on a shared stock'],
  'lean/budding': ['Durkheim: anomie when growth outruns norms', 'Elias: shame as interdependence rises', 'Habermas: licence is legitimate only if those bound could object'],
  'lean/labour': ['Axelrod: reciprocity', 'Mauss: obligation to return', 'Henrich: copy the prestigious cacher'],
  'glut/goods': ['Durkheim: property as social fact', 'Girard: rivalry over the same store', 'Freud: restraint builds pent desire'],
  'glut/labour': ['Mauss: gift for standing', 'Bourdieu: symbolic capital', 'Habermas: system (wealth) replaces talk; legitimacy falls', 'Henrich: prestige'],
  'rotting/goods': ['Mauss: gifts cost nothing so are expected', 'Boehm: levelling'],
  'patch/ground': ['Ostrom: boundaries and monitoring', 'Girard: rivalry at the shared object'],
  'patch/commons': ['Ostrom: monitoring and graduated sanction', 'Douglas: pollution as danger'],
  'hazard/ground': ['Douglas: the dangerous place is marked', 'Durkheim: shared tale hardens into custom'],
  'hazard/word': ['Habermas: truth and sincerity claims, redeemed by safe travellers', 'Henrich: prestige of the guide', 'Hawkes: show-off'],
  'crowd/budding': ['Durkheim: anomie', 'Ostrom: quota', 'Elias: restraint'],
  'crowd/violence': ['Elias: shame thresholds', 'Boehm: coalition against the bully', 'Girard: escalation and scapegoat'],
  'skew/mates': ['Freud: restraint and return', 'Lacan: desire of the Other, the acclaimed are wanted', 'Girard: mimetic rivalry', 'Mauss: bride-service as exchange'],
  'plague/violence': ['Girard: scapegoat', 'Douglas: matter out of place'],
  'plague/goods': ['Douglas: taboo', 'Skinner: aversion learned from harm'],
  'clonal/budding': ['Durkheim', 'Habermas: legitimacy of a licence', 'Ostrom: quota on a shared stock'],
  'clonal/labour': ['Mauss: gift for the right to bud', 'Bourdieu: capital'],
  'raid/bound': ['Nietzsche: guilt as debt (debt bondage twin)', 'Habermas: imposed norms lose legitimacy among the bound', 'Girard: the marked other as target', 'Elias: monopoly of force lets the holder relax'],
  'danger/bound': ['Mauss: gift and obligation (the client cannot repay)', 'Weber: patrimonial authority from protection', 'Axelrod: dependency makes defection costly'],
  'raid/violence': ['Boehm: coalition of raiders for prestige', 'Henrich: prestige from raiding is copied', 'Freud: displaced pent desire finds an outer outlet'],
  'flare/word': ['Douglas: taboo after disorder', 'Skinner: superstition (false cause)'],
};

// Biology layer: a body fact does not make a norm; it moves the cost or benefit that a norm answers, the odds a harm is noticed, how long it is remembered,
// and whether the norm's subject exists at all. `effects` read: domain -> '+' amplifies, '-' suppresses, 'o' opens (norm cannot form without it), 'x' closes.
export type Fx = '+' | '-' | 'o' | 'x';
export interface Bio { id: string; source: string; reads: 'built' | 'partial' | 'none'; effects: Partial<Record<Domain, [Fx, string]>> }
export const BIO: Bio[] = [
  { id: 'size', source: 'OrganismTraits.size; statureReport', reads: 'built', effects: { violence: ['+', 'big bodies make a blow costly, so display and rank replace it'], ground: ['+', 'large bodies need large ranges'], goods: ['+', 'big bodies eat more, so scarcity bites sooner'] } },
  { id: 'mobility and gait', source: 'gaitOf (walk/climb/swim), TRAVEL', reads: 'built', effects: { ground: ['+', 'range sets the scale of territory and trail'], word: ['+', 'travellers carry tales and strangers need hospitality'], violence: ['-', 'those who can flee need less defence'] } },
  { id: 'cohesion', source: 'express(cohesion), already in restraint()', reads: 'built', effects: { goods: ['+', 'sharing and condemnation spread faster'], violence: ['+', 'harm to one is felt by many'], commons: ['+', 'shared water is tended'] } },
  { id: 'memory', source: 'express(memory), already in restraint()', reads: 'built', effects: { word: ['+', 'grudges and reputations last, so false boasts get found'], goods: ['+', 'debts and gifts are kept'], labour: ['+', 'reciprocity needs a ledger in the head'] } },
  { id: 'sensing', source: 'express(sensing)', reads: 'built', effects: { violence: ['+', 'harm is noticed, so found-rate rises'], commons: ['+', 'fouling and sickness are traced'], ground: ['+', 'marks and scent bound a territory'] } },
  { id: 'manipulation', source: 'OrganismTraits.manipulation; GRIP, CRAFT', reads: 'built', effects: { goods: ['o', 'caches, tools and goods can be owned, held and stolen only with hands'], labour: ['+', 'craft and division of labour'], violence: ['+', 'weapons and traps'] } },
  { id: 'reproductive mode', source: 'reproductionOf: clonal / sexual / mixed', reads: 'built', effects: { mates: ['o', 'mate norms exist only where sexes exist'], budding: ['o', 'budding norms exist only where clones exist'], word: ['+', 'lineage honour in clones, courtship display in sexed'] } },
  { id: 'provision', source: 'Repro.provision (how much each young is provisioned)', reads: 'partial', effects: { labour: ['+', 'heavy provisioning makes parental and kin duty'], goods: ['+', 'inheritance to the young'], budding: ['+', 'costly young make budding a matter for the line'] } },
  { id: 'display', source: 'Repro.display (mate-signal elaboration)', reads: 'partial', effects: { mates: ['+', 'courtship, beauty and acclaim norms'], word: ['+', 'boasting and show-off'], violence: ['+', 'rival display'] } },
  { id: 'dispersal', source: 'Repro.dispersal (how far young go)', reads: 'partial', effects: { mates: ['+', 'far dispersal makes exogamy the default'], ground: ['-', 'young leave, so kin territory is thin'], budding: ['+', 'dispersal duty is natural'] } },
  { id: 'life span and juvenile period', source: 'juvenile(), REFRACTORY, diedAt', reads: 'partial', effects: { labour: ['+', 'long childhoods need carers and elders'], goods: ['+', 'elders hold estates; eldest/youngest grounds'], word: ['+', 'elders hold tales and authority'] } },
  { id: 'sex ratio and dimorphism', source: 'femaleOdds, SEXRATIO, MATING', reads: 'partial', effects: { mates: ['+', 'scarce sex is guarded, bride-service, rivalry'], violence: ['+', 'rival contests'] } },
  { id: 'store capacity and metabolism', source: 'p.store cap 8, BUDDING_STORE, hunger', reads: 'built', effects: { goods: ['+', 'how much one body can hold sets how much there is to hoard or give'], budding: ['+', 'the store is the budding currency'] } },
  { id: 'toxin tolerance and ingestion', source: 'ingestion trait, INTOX, PREP', reads: 'partial', effects: { goods: ['+', 'what counts as food or poison; taboo'], commons: ['+', 'tainted water and food'] } },
  { id: 'birth mode and nest', source: 'free attributes: birth (egg-clutch / live), cover', reads: 'partial', effects: { ground: ['o', 'nests and clutches are guarded sites'], labour: ['+', 'clutch-guarding duty'] } },
  { id: 'cover and warmth', source: 'body cover, SHELTER, calendar amp', reads: 'partial', effects: { ground: ['+', 'shelter and hearth rights'], labour: ['+', 'sharing warmth in the cold'] } },
  { id: 'appearance markers', source: 'native-appearance (pigment, coat, curl, tone)', reads: 'built', effects: { mates: ['+', 'kin and group recognition, in-group preference'], word: ['+', 'who counts as one of us'] } },
  { id: 'temperament', source: 'LOCI genome, disposition, plastic', reads: 'built', effects: { violence: ['+', 'varying proneness to break a norm'], goods: ['+', 'varying proneness to take'], word: ['+', 'varying boldness'] } },
  { id: 'immunity and disease load', source: 'sick/infect deeds; no immune trait', reads: 'none', effects: { commons: ['+', 'plague norms are stronger where sickness kills'], ground: ['+', 'quarantine'] } },
];

if (import.meta.main) {
  const n = +(process.argv[2] ?? 40), worlds = Array.from({ length: n }, (_, i) => worldOf(i + 1));
  const pct = (x: number) => `${Math.round((100 * x) / n)}%`;
  console.log(`# Norm grid, ${CELLS.length} cells, ${Object.keys(ENVS).length} environments x ${DOMAINS.length} domains, ${n} worlds\n`);
  console.log('## Matrix (cell count: built/partial/none per environment x domain)');
  console.log(['env', ...DOMAINS].join('\t'));
  for (const e of Object.keys(ENVS)) console.log([e, ...DOMAINS.map(d => { const cs = CELLS.filter(c => c.env === e && c.domain === d); return cs.length ? cs.map(c => c.status[0]).join('') : '.'; })].join('\t'));
  console.log('(b built, p partial, n none, . no cell)\n');
  for (const st of ['built', 'partial', 'none'] as Status[]) {
    console.log(`## ${st} (${CELLS.filter(c => c.status === st).length})`);
    for (const c of CELLS.filter(c => c.status === st)) console.log(`- [${pct(worlds.filter(c.gate).length)} of worlds] ${c.env}/${c.domain}: ${c.norm}\n    chain: ${c.chain}\n    signal: ${c.signal} | ${c.where}${BY[`${c.env}/${c.domain}`] ? `\n    predicted by: ${BY[`${c.env}/${c.domain}`]!.join('; ')}` : ''}`);
    console.log();
  }
  console.log('## Biology layer (factor x domain: + amplifies, - suppresses, o opens, x closes)');
  console.log(['factor', 'reads', ...DOMAINS].join('\t'));
  for (const b of BIO) console.log([b.id, b.reads, ...DOMAINS.map(d => b.effects[d]?.[0] ?? '.')].join('\t'));
  console.log('\n## What biology does to each domain');
  for (const d of DOMAINS) console.log(`- ${d}: ` + BIO.filter(b => b.effects[d]).map(b => `${b.id} (${b.effects[d]![0]} ${b.effects[d]![1]})`).join('; '));
  const bm = BIO.filter(b => b.reads !== 'built');
  console.log(`\n## Biology not yet read cleanly by the engine (${bm.length}): ${bm.map(b => `${b.id} [${b.reads}]`).join(', ')}`);
  const per = worlds.map(w => CELLS.filter(c => c.gate(w)).length);
  console.log(`## Per world: open norm cells min ${Math.min(...per)} max ${Math.max(...per)} mean ${(per.reduce((a, b) => a + b, 0) / n).toFixed(1)}`);
  const sig = (w: W) => CELLS.map(c => (c.gate(w) ? 1 : 0)).join('');
  console.log(`distinct norm sets across worlds: ${new Set(worlds.map(sig)).size} of ${n}`);
}
