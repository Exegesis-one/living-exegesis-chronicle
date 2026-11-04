// Concern first, evidence second, prose last. Both the first interjection and council use this planner.
import type { AmnesiacState, CharacterCard, Citation } from './amnesiac';
import { ledgerOf, distanceTo, type WorldEvent } from './events';
import { hash } from './library';
import { lifeOf } from './livelihood';
import { ownedItems } from './inventory';
import { cohereResponse } from './coherence';
import { kinAge } from './kinship';
import { precedentFor } from './corpus-reasoning';
import { adoptedReplicators, renderReplicator, originDescription } from './replicators';

export type ConcernDomain = 'water' | 'food' | 'land' | 'records' | 'care' | 'craft' | 'inheritance' | 'authority';
/** Trade interests are entitlements a speaker argues for, never historical proof. */
export const STAKE: Record<string, ConcernDomain> = {
  'net mender': 'water', fisher: 'water', 'well digger': 'water', 'harbour master': 'water', miller: 'water',
  'provision keeper': 'food', baker: 'food', forager: 'food',
  woodcutter: 'land', woodworker: 'land', mason: 'land', 'clay gatherer': 'land', herder: 'land',
  copyist: 'records', chronicler: 'records', reeve: 'authority', bailiff: 'authority', 'toll warden': 'authority',
  healer: 'care', chandler: 'care', weaver: 'craft', smith: 'craft', 'charcoal burner': 'craft', potter: 'craft', tanner: 'craft',
};
export const CLAIM: Record<ConcernDomain, string> = {
  water: 'the crews who recover and maintain it should control access and the catch',
  food: 'those keeping the reserves should decide how much can be released',
  land: 'those tending the ground should control its use and take its yield',
  records: 'those preserving the accounts should retain custody of the evidence',
  care: 'those providing care should direct the resources needed to protect their patients',
  craft: 'those supplying skilled labour should retain the tools and be paid for the work',
  inheritance: 'the surviving kin should retain the absent household’s property',
  authority: 'those charged with enforcing obligations should be able to bind the households involved',
};
const CUES: Record<ConcernDomain, RegExp> = {
  water: /\b(water|well|river|stream|net|catch|fish|shore|boat|salvage|wreck|berth|moor|drown|flood|tide)\w*/i,
  food: /\b(food|grain|bread|meal|granary|famine|harvest|store|eat|hungry|hunger|winter|plant|forag|seed|crop|fruit)\w*/i,
  land: /\b(ground|land|grove|tree|timber|wood|boundary|stone|field|wall|roof|pasture|pit|bank|ruin|plant|forag|root|season)\w*/i,
  records: /\b(account|ledger|record|copied|copy|book|name|remember|history|witness|debt|version|year)\w*/i,
  care: /\b(sick|ill|heal|medicine|burial|shroud|fever|harm|tend|child)\w*/i,
  craft: /\b(tool|iron|axe|knife|forge|kiln|fuel|cloth|wool|hide|vessel|beam|maker|work|repair|spade)\w*/i,
  inheritance: /\b(dead|death|died|drowned|kin|inherit|owner|household has gone|absent|return)\w*/i,
  authority: /\b(rule|ruling|right|decide|judgement|guardian|keeper|seiz|command|toll|pay|lawful)\w*/i,
};
const EFFECT: Record<ConcernDomain, { risk: string; safeguard: string; check: string }> = {
  water: { risk: 'access to the water and responsibility for what is recovered', safeguard: 'separate the right to recover it from the right to keep it', check: 'identify who used the water and who undertook the recovery' },
  food: { risk: 'who eats when reserves run low', safeguard: 'count the available supplies before promising shares', check: 'count reserves and the households depending on them' },
  land: { risk: 'access to worked ground and responsibility for maintaining it', safeguard: 'establish the old boundary and who maintained it', check: 'compare the boundary with evidence of work on the ground' },
  records: { risk: 'whose account survives and whose obligations disappear', safeguard: 'keep conflicting accounts until the witnesses are heard', check: 'compare the surviving accounts and identify their witnesses' },
  care: { risk: 'who carries the cost of protecting vulnerable neighbours', safeguard: 'name the people at risk before allocating the burden', check: 'hear those who need care and those asked to provide it' },
  craft: { risk: 'the tools, materials and labour needed for the next season', safeguard: 'distinguish ownership of the material from payment for the work', check: 'inspect the material and establish who supplied the labour' },
  inheritance: { risk: 'what the absent household leaves to its kin', safeguard: 'hear the kin before treating an absence as abandonment', check: 'establish whether there are kin or an outstanding claim' },
  authority: { risk: 'who can bind other households to a decision', safeguard: 'state who authorised the decision and who may challenge it', check: 'ask who granted authority and what limits were agreed' },
};
const concernOf = (text: string) => text.replace(/^(At|Concerning) [^:]+:\s*/, '').replace(/[?!.]+$/, '');
const RESOURCES = [/\b(fish|catch|net)\w*/i, /\b(boat|crew|wreck|salvage|drown|storm|berth|moor)\w*/i,
  /\b(grain|bread|meal|food|granary|famine|store|eat)\w*/i, /\b(timber|wood|tree|grove|fuel)\w*/i,
  /\b(tool|axe|iron|knife|forge|spade)\w*/i, /\b(cloth|wool|hide|shroud)\w*/i,
  /\b(account|ledger|record|book|name|debt)\w*/i, /\b(well|river|water|stream|flood)\w*/i];
function economicFit(e: WorldEvent, concern: string): boolean {
  if (e.kind !== 'trade' && e.kind !== 'craft') return true;
  // A fish sale is evidence about fish exchanges, not boat safety or salvage ownership.
  return RESOURCES.some(re => re.test(concern) && re.test(e.text));
}
export const domainsOf = (text: string): ConcernDomain[] => (Object.keys(CUES) as ConcernDomain[]).filter(d => CUES[d].test(text));
const ageOf = (c: CharacterCard, s?: AmnesiacState) => kinAge(c, s);
const tradeOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? 'neighbour';
export const stakeOf = (c: CharacterCard) => STAKE[tradeOf(c)] ?? 'food';
function responsibility(trade: string): string {
  if (/net|fish|harbour/.test(trade)) return 'the crews whose catch depends on shared access';
  if (/forag|wood|herd/.test(trade)) return 'the households depending on ground that must yield again';
  if (/copy|chronic|bailiff|reeve|toll/.test(trade)) return 'the people whose claims and obligations must remain traceable';
  if (/heal|chandler/.test(trade)) return 'neighbours who cannot carry this burden unaided';
  if (/smith|potter|mason|weav|tanner|clay|charcoal/.test(trade)) return 'the workers who supplied materials and labour';
  return 'the households relying on reliable supplies';
}
export interface ObjectionGround { key: string; weight: number; text: string; citation?: Citation; eventId?: string; domain: ConcernDomain }
/** Match event meanings, not motifs in an unrelated source quotation. Local episodes outrank regional accounts. */
export function relevantEvents(s: AmnesiacState, c: CharacterCard, question: string): WorldEvent[] {
  const domains = domainsOf(concernOf(question));
  const subjects = concernOf(question).toLowerCase().match(/[a-z]{4,}/g)?.filter(w => !new Set(['what', 'which', 'whose', 'where', 'when', 'does', 'should', 'would', 'must', 'will', 'have', 'right', 'claim', 'among', 'holds', 'keep', 'after', 'before', 'neighbours', 'households', 'their', 'from', 'with', 'been', 'because', 'authority', 'records']).has(w)) ?? [];
  const concreteMatch = (e: WorldEvent) => subjects.some(w => e.text.toLowerCase().split(/[^a-z]+/).includes(w));
  const score = (e: WorldEvent) => domainsOf(e.text).filter(d => domains.includes(d)).length * 4
    + (e.settlementId === c.communityId ? 2 : 0) + (e.witnesses?.includes(c.id) ? 2 : 0);
  return ledgerOf(s).filter(e => (!e.settlementId || e.settlementId === c.communityId)
    && economicFit(e, question)
    && concreteMatch(e)
    && domainsOf(e.text).some(d => domains.includes(d)))
    .sort((a, b) => score(b) - score(a) || b.year - a.year || a.id.localeCompare(b.id)).slice(0, 8);
}
export function objectionGrounds(s: AmnesiacState, c: CharacterCard, question: string, rival?: CharacterCard): ObjectionGround[] {
  const concern = concernOf(question), domains = domainsOf(concern), trade = tradeOf(c);
  const primary = domains[0] ?? 'authority';
  const g: ObjectionGround[] = [];
  if (rival && domains.includes(stakeOf(c))) {
    const domain = stakeOf(c);
    const who = [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'my household';
    const other = [...rival.entries].reverse().find(e => e.field === 'Name')?.value ?? 'the other household';
    g.push({ key: `claim:${domain}`, weight: stakeOf(rival) === domain ? 7 : 6, domain,
      text: `On “${concern}”, I claim responsibility for ${who}’s household rather than leave it to ${other}: ${CLAIM[domain]}. My ${trade}’s work serves ${responsibility(trade)}. ${stakeOf(rival) === domain ? `We both work in this domain, but ${other}’s claim does not establish custody for my household.` : `That conflicts with ${other}’s ${tradeOf(rival)} interests.`} This is my stake, not proof of the right.` });
  }
  const now = Math.floor((s.world?.ticks ?? 0) / 12) + 1;
  for (const e of relevantEvents(s, c, concern)) {
    const domain = domainsOf(e.text).find(d => domains.includes(d)) ?? primary;
    const distance = distanceTo(e.year, ageOf(c, s), now);
    const witnessed = e.witnesses ? e.witnesses.includes(c.id) : distance === 'witnessed';
    const source = witnessed ? 'I witnessed' : distance === 'childhood' ? 'I was a child during' : 'The account handed down describes';
    const reason = EFFECT[domain];
    const style = hash(`${c.id}:${e.id}:${concern}`) % 3;
    const fact = `year ${e.year}: ${e.text.replace(/[.]+$/, '')}`;
    const text = style === 0 ? `${source} ${fact}. In my ${trade}'s work, that bears on ${reason.risk}; we should ${reason.safeguard}.`
      : style === 1 ? `Before we decide “${concern}”, consider this: ${fact}. ${witnessed ? 'I was involved' : 'I know it through the surviving account'}, not through a claim to own it. A ${trade} needs us to ${reason.safeguard}.`
      : `My work as a ${trade} makes me ask us to ${reason.check}. Why? The record for ${fact}. ${witnessed ? 'I saw the consequences' : 'That is the recorded history, not my own eyewitness testimony'}.`;
    g.push({ key: `event:${e.id}:${domain}`, weight: 4 + (witnessed ? 1 : 0), text, citation: e.citation, eventId: e.id, domain });
  }
  for (const domain of domains.length ? domains : [primary]) {
    const role = EFFECT[domain];
    g.push({ key: `trade:${domain}`, weight: 2, domain, text: `My ${trade}'s work makes me answer for ${responsibility(trade)}. “${concern}” affects ${role.risk}, so I ask us to ${role.safeguard}.` });
    g.push({ key: `check:${domain}`, weight: 1, domain, text: `I cannot settle “${concern}” from a saying. First ${role.check}; then we can judge the claim rather than the speaker.` });
  }
  const p = precedentFor(c, concern);
  const relevantIds = new Set(relevantEvents(s, c, concern).map(e => e.id));
  for (const r of adoptedReplicators(s, c)) {
    if (r.domain !== 'precedent' || !relevantIds.has(r.payload.eventId)) continue;
    const adoption = c.cultural?.positions[r.id]?.adoption ?? 0;
    // Preserved law argues more strongly: fidelity scales 50–100%, a written carrier and illumination stack on top.
    const mediumBonus = r.medium ? (r.medium.illuminated ? 1.4 : 1.2) : 1;
    g.push({ key: `replicator:${r.id}`, weight: (2 + adoption * r.salience * 2) * (0.5 + r.fidelity * 0.5) * mediumBonus, domain: primary,
      text: `${renderReplicator(s, r)} Its basis is ${originDescription(s, r)}. I argue from this received rule; it is not proof of the present claim and cannot grant authority by itself.` });
  }
  g.push({ key: `precedent:${p.heritage}`, weight: 1.5, domain: primary, ...(p.citation ? { citation: p.citation } : {}),
    text: 'The old judgement may guide us, but it cannot establish this particular claim without evidence.' });
  const creed = s.world?.communities.find(x => x.id === c.communityId)?.creed;
  if (creed && domains.some(d => d === 'food' || d === 'land' || d === 'authority') && domainsOf(creed.tenet).some(d => domains.includes(d))) g.push({ key: `creed:${creed.kind}`, weight: 3.5, domain: primary, citation: creed.citation,
    text: `We of ${creed.name} hold that ${creed.tenet}. On “${concern}” I will not pretend otherwise because a council asks politely.` });
  const l = lifeOf(c);
  if (domains.includes('food') && l.food <= 2) g.push({ key: 'need:food', weight: 3, domain: 'food', text: `My own food reserve is ${l.food}. That makes ${EFFECT.food.risk} urgent for me, but I still need an honest count before we divide anything.` });
  const item = ownedItems(s, { kind: 'character', id: c.id }).find(i => domainsOf(`${i.name} ${i.description}`).some(d => domains.includes(d)));
  if (item) g.push({ key: `item:${item.id}`, weight: 2.5, domain: primary, citation: item.citation, text: `I own ${item.name}. That is the possession I can account for, not a claim to everything mentioned in “${concern}”.` });
  return g.map(ground => ({ ...ground, text: cohereResponse(ground.text) })).sort((a, b) => b.weight - a.weight || a.key.localeCompare(b.key));
}
export function councilProposal(c: CharacterCard, ground: ObjectionGround): string {
  return `calls for evidence from ${responsibility(tradeOf(c))} so the council can ${EFFECT[ground.domain].check}`;
}