// Emergent mortality: vitality is read every active tick from real hunger, chronic drive-pressure,
// age past the elder threshold and a recent regional hazard (events.ts's now terrain-grounded
// blight/flood/wreck weighting); it climbs back on its own when none of those hold. Crossing zero is
// real death -- diedAt is set exactly as rebirth.ts's player-only endLife sets it, just reached by the
// environment instead of a button; incapacitation below that line is still not death. A critical-force
// outlet (drive-pressure.ts) can finish someone off outright, but only when they were already this
// weakened -- the violence is the trigger, not a dice roll independent of the victim's own state.
// Ground truth (CharacterCard.deathCause) is kept separate from what the community concludes: a
// natural death (age/hunger/hazard) is witnessed by whoever shares the settlement, so there is no
// mystery in it. An unwitnessed violent death is a real open question, closed either by a constable
// and jail at the same rate petty crime is already caught in evolution.ts, or by folk etiology --
// the same four operators world-facts.ts's folkReason already uses for events nobody can account
// for, here turned on the dead person's own trade, body, a real grievance and the community's own
// heritage reading instead of the asker's.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { characterName } from './amnesiac';
import { kinAge } from './kinship';
import { lifeOf, type Livelihood } from './livelihood';
import { heritageOf } from './corpus-reasoning';
import { pressureOf, ACTS_AT, CRITICAL_AT } from './drive-pressure';
import { ledgerOf, type WorldEvent } from './events';
import { hash } from './library';
import { founderGenome } from './human-genetics';
import { worldSeedOf } from './community-text';
import { tradeOf } from './replicators';

export const DEFAULT_VITALITY = 100;
export const vitalityOf = (c: CharacterCard): number => c.life?.vitality ?? DEFAULT_VITALITY;

/** Same elder line `counterform.ts`/`niche.ts` already treat as elder. */
const ELDER_AGE = 55;
/** Hazards real enough to plausibly cost a settlement its own people, not just its stores. */
const LETHAL_HAZARDS = new Set(['blight', 'flood', 'wreck']);
/** How many years back a hazard still counts as taking its toll. Ledger hazard events are the
 *  world's shared backstory, not attributed to one settlement (no settlementId), so this reads
 *  as "this was a hard stretch for the region", not "this specific community was hit". */
const HAZARD_WINDOW_YEARS = 2;

const recentHazard = (s: AmnesiacState): boolean => {
  const year = Math.floor((s.world?.ticks ?? 0) / 12) + 1;
  return ledgerOf(s).some(e => LETHAL_HAZARDS.has(e.kind) && year - e.year >= 0 && year - e.year <= HAZARD_WINDOW_YEARS);
};

/** Culture-side half of the LCT (lactase persistence) <-> dairying gene-culture coupling discussed
 *  for Lala: whether this resident's own community has a real, practiced dairying economy right
 *  now (someone actually working as a Beast milker, not just suitable ground), the one real signal
 *  niche.ts's own trade system already tracks. Never the resident's own trade -- a non-dairying
 *  neighbour still eats what the community's dairy produces. */
const dairyingCommunity = (s: AmnesiacState, c: CharacterCard): boolean =>
  !!c.communityId && s.characters.some(x => x.communityId === c.communityId && x.diedAt === undefined && tradeOf(x) === 'beast milker');

/** Net vitality change for one active tick -- every term is a signal the game already tracks.
 *  The LCT term is real gene-culture coevolution (Holden & Mace), not Lamarckian inheritance: a
 *  community that actually works dairying gives its own lactase-persistent adults a genuine
 *  nutritional edge (they can digest the milk the community already produces) and a mild cost to
 *  those who can't -- the same mechanism that already decides every other death here. Mendelian
 *  transmission itself (human-genetics.ts's inheritGenome) stays untouched; allele frequency can
 *  only drift here through who actually survives to become a parent, never by biasing the draw. */
export function vitalityDelta(s: AmnesiacState, c: CharacterCard): number {
  const age = kinAge(c, s), l = lifeOf(c), pressure = pressureOf(s, c);
  let delta = 0;
  if (age > ELDER_AGE) delta -= Math.min(4, (age - ELDER_AGE) / 10);
  if (l.food <= 0) delta -= 3;
  if (pressure >= CRITICAL_AT) delta -= 2; else if (pressure >= ACTS_AT) delta -= 0.5;
  if (recentHazard(s)) delta -= 2;
  if (delta === 0 && l.food > 2 && pressure < ACTS_AT) delta += 1;
  // Applied after the regen check, not folded into it: a dairying-community resident's nutritional
  // edge/cost is a modifier on whatever their health already is, never a substitute for it.
  if (dairyingCommunity(s, c)) delta += (c.genome ?? founderGenome(c.id, worldSeedOf(s))).alleles.LCT >= 1 ? 0.5 : -0.5;
  return delta;
}

function naturalCauseOf(s: AmnesiacState, c: CharacterCard): 'age' | 'hunger' | 'hazard' {
  if (recentHazard(s)) return 'hazard';
  if (lifeOf(c).food <= 0) return 'hunger';
  return 'age';
}

/** Applies one active tick of vitality. Returns the updated card and, only when it just crossed
 *  zero from a non-violent cause, a death ledger event (natural death is public: anyone who shares
 *  the settlement is a fair witness, unlike an unwitnessed violent one). */
export function stepVitality(s: AmnesiacState, c: CharacterCard, tick: number, witnesses: string[]): { card: CharacterCard; death?: WorldEvent } {
  if (c.diedAt !== undefined) return { card: c };
  const next = Math.max(0, Math.min(100, vitalityOf(c) + vitalityDelta(s, c)));
  const life: Livelihood = { ...lifeOf(c), vitality: next };
  if (next > 0) return { card: { ...c, life } };
  const kind = naturalCauseOf(s, c);
  const text = kind === 'hazard' ? `${characterName(c, 0)} did not survive the hardship that followed that year's ruin`
    : kind === 'hunger' ? `${characterName(c, 0)} starved; the stores had run too thin for too long`
    : `${characterName(c, 0)} died of old age`;
  const citation = c.memory?.citation ?? c.entries[0]?.citation ?? { text: '', cite: '', note: '' };
  return {
    card: { ...c, life, diedAt: tick, deathCause: { kind, tick } },
    death: { id: `death-${c.id}-${tick}`, year: Math.floor(tick / 12) + 1, tick, kind: 'death', text, motifs: ['memory'], citation: { ...citation, note: text }, settlementId: c.communityId, witnesses, targetId: c.id },
  };
}

/** How much vitality a critical-tier 'force' outlet costs its target. Large enough to be lethal to
 *  someone already run down by hunger/age/hazard/chronic pressure, never enough on its own to kill
 *  a resident at full vitality -- the violence is the trigger, the accumulated weakness is the cause. */
export const CRITICAL_FORCE_HIT = 40;

/** Whether a critical-force hit actually kills: only when the victim's own, already-accumulated
 *  vitality was this low. Full-health residents are beaten, not killed, by the same incident --
 *  matching evolution.ts's existing flavor text for the non-lethal case. */
export const lethalForce = (victim: CharacterCard, hit: number): boolean => vitalityOf(victim) - hit <= 0;

export interface DeathVerdict { solved: boolean; verdict: string; perpetratorId?: string; operator?: 'trade_projection' | 'body_projection' | 'moralization' | 'ancestral_authority' | 'institutional' }

/** What the community concludes about a death -- never the ground truth. Natural death has no
 *  mystery (age/hunger/hazard are visible to everyone who shares the settlement). An unwitnessed
 *  violent death is closed either by a constable and jail, at the same rate petty crime is already
 *  caught at in evolution.ts, or by folk etiology scoped to the dead person's own substrate. */
export function deathDetermination(s: AmnesiacState, deceased: CharacterCard, event: WorldEvent): DeathVerdict {
  const cause = deceased.deathCause;
  if (!cause || cause.kind !== 'violence') {
    const verdict = cause?.kind === 'hazard' ? "the hardship that followed that year's ruin took them, as it did others"
      : cause?.kind === 'hunger' ? 'the stores ran out before the next harvest could fill them again'
      : 'their years simply ran out';
    return { solved: true, verdict };
  }
  const g = s.world?.communities.find(x => x.id === deceased.communityId);
  const buildings = s.world?.buildings ?? [];
  const constable = g ? s.characters.find(x => x.communityId === g.id && x.diedAt === undefined && [...x.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() === 'constable') : undefined;
  const jail = g ? buildings.find(b => b.communityId === g.id && b.use === 'jail' && b.completedTick !== undefined && b.state !== 'ruined' && b.state !== 'salvaged') : undefined;
  const seed = hash(`${deceased.id}:${event.id}:inquest`) >>> 0;
  if (constable && jail && seed % 3 === 0 && cause.perpetratorId) {
    const named = s.characters.find(x => x.id === cause.perpetratorId);
    return { solved: true, verdict: `${characterName(named ?? deceased, 0)} was named for it and locked in the jail`, perpetratorId: cause.perpetratorId, operator: 'institutional' };
  }
  const job = [...deceased.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase();
  const heritage = g ? heritageOf(deceased) : undefined;
  const enemyId = Object.entries(deceased.bonds ?? {}).find(([, v]) => v < -1)?.[0];
  const enemy = enemyId ? s.characters.find(x => x.id === enemyId) : undefined;
  const candidates: DeathVerdict[] = [{ solved: false, verdict: 'a wasting weakness that had been on them for some time', operator: 'body_projection' }];
  if (job) candidates.push({ solved: false, verdict: `the hazards of ${job}'s own work finally caught up with them`, operator: 'trade_projection' });
  if (enemy) candidates.push({ solved: false, verdict: `${characterName(enemy, 0)}'s old quarrel with them is spoken of now, though nothing was ever proven`, operator: 'moralization' });
  if (heritage) candidates.push({ solved: false, verdict: `${heritage.label} says such ends come to those who forget themselves`, operator: 'ancestral_authority' });
  return candidates[seed % candidates.length]!;
}
