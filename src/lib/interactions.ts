/**
 * Interaction ledger (engine posit, default off; needs FLORA.on): every coupling between two lineages that the
 * engine already runs (grazing, pollination) writes the signed effect it has on each partner into one pairwise ledger.
 * The relationship (exploitation, mutualism, commensalism, ...) is NOT assigned anywhere; it is read from the signs,
 * like the other read-time classifiers. A new organism type is then only a rule that writes effects here.
 * The ledger is an instrument: it changes no dynamics.
 */
export const INTERACT = { on: false, /** effects below this share of the largest effect in their channel count as zero */ ZERO: 0.02 };

/** channel -> accumulated effect on each partner, per ordered pair "actor>subject" (actor = the animal lineage, subject = the plant lineage) */
/** channels measured in the same currency are netted before the pair is classified */
export const UNIT: Record<string, string> = { pollination: 'fruit', nectar: 'fruit', grazing: 'biomass', carbon: 'nutrient', mycorrhiza: 'nutrient', decomposition: 'nutrient' };
export type Ledger = Record<string, { actor: number; subject: number; n: number }>;

export const record = (led: Ledger | undefined, actor: string, subject: string, channel: string, onActor: number, onSubject: number): void => {
  if (!led || (onActor === 0 && onSubject === 0)) return;
  const e = (led[`${actor}>${subject}|${channel}`] ??= { actor: 0, subject: 0, n: 0 });
  e.actor += onActor; e.subject += onSubject; e.n++;
};

export type Relation = 'mutualism' | 'exploitation' | 'service' | 'commensalism' | 'competition' | 'amensalism' | 'reverse-exploitation' | 'mixed' | 'none';
const sgn = (x: number, z: number) => (Math.abs(x) <= z ? 0 : x > 0 ? 1 : -1);
export const classify = (a: number, b: number): Relation => {
  // a = effect on the actor (the animal), b = effect on the subject (the plant)
  if (a > 0 && b > 0) return 'mutualism';
  if (a > 0 && b < 0) return 'exploitation';
  if (a < 0 && b > 0) return 'reverse-exploitation';
  if (a === 0 && b > 0) return 'service';        // the plant is helped and the animal gets nothing from it
  if (a > 0 && b === 0) return 'commensalism';
  if (a < 0 && b < 0) return 'competition';
  if (b < 0 || a < 0) return 'amensalism';
  return 'none';
};

export interface Pair { actor: string; subject: string; actorNet: number; subjectNet: number; relation: Relation; channels: Record<string, { actor: number; subject: number; relation: Relation }> }

/**
 * Read the relationship of every pair out of the ledger. Channels in the same currency (UNIT) are netted, so a plant that
 * gains fruit from a pollinator and pays it nectar reads as a mutualism while both come out ahead. Each currency is scaled by
 * its own largest effect (fruit gained is not biomass eaten). A pair's relation is its currencies' common relation, or 'mixed'.
 * Raw channel sums are kept for the record.
 */
export const relations = (led: Ledger | undefined): Pair[] => {
  if (!led) return [];
  const net = new Map<string, { actor: number; subject: number }>();   // pair|unit
  const mx: Record<string, number> = {};
  for (const [key, e] of Object.entries(led)) { const [pair, ch] = key.split('|') as [string, string], u = UNIT[ch] ?? ch, k = `${pair}|${u}`, n = net.get(k) ?? { actor: 0, subject: 0 }; n.actor += e.actor; n.subject += e.subject; net.set(k, n); }
  for (const [k, n] of net) { const u = k.split('|')[1]!; mx[u] = Math.max(mx[u] ?? 0, Math.abs(n.actor), Math.abs(n.subject)); }
  const pairs = new Map<string, Pair>(), rel = new Map<string, Set<Relation>>(), z = INTERACT.ZERO;
  for (const [key, e] of Object.entries(led)) {
    const [pair, ch] = key.split('|') as [string, string], [actor, subject] = pair.split('>') as [string, string];
    const p = pairs.get(pair) ?? { actor, subject, actorNet: 0, subjectNet: 0, relation: 'none' as Relation, channels: {} };
    p.channels[ch] = { actor: e.actor, subject: e.subject, relation: 'none' }; pairs.set(pair, p);
  }
  for (const [k, n] of net) {
    const [pair, u] = k.split('|') as [string, string], m = mx[u]! || 1, r = classify(sgn(n.actor / m, z), sgn(n.subject / m, z)), p = pairs.get(pair)!;
    p.actorNet += n.actor / m; p.subjectNet += n.subject / m;
    for (const ch of Object.keys(p.channels)) if ((UNIT[ch] ?? ch) === u) p.channels[ch]!.relation = r;
    (rel.get(pair) ?? rel.set(pair, new Set()).get(pair)!).add(r);
  }
  for (const [pair, p] of pairs) { const rs = [...(rel.get(pair) ?? [])].filter(r => r !== 'none'); p.relation = rs.length === 0 ? 'none' : rs.length === 1 ? rs[0]! : 'mixed'; }
  return [...pairs.values()].sort((x, y) => Math.abs(y.subjectNet) + Math.abs(y.actorNet) - Math.abs(x.subjectNet) - Math.abs(x.actorNet));
};
