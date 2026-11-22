/**
 * Interaction ledger (engine posit, default off; needs FLORA.on): every coupling between two lineages that the
 * engine already runs (grazing, pollination) writes the signed effect it has on each partner into one pairwise ledger.
 * The relationship (exploitation, mutualism, commensalism, ...) is NOT assigned anywhere; it is read from the signs,
 * like the other read-time classifiers. A new organism type is then only a rule that writes effects here.
 * The ledger is an instrument: it changes no dynamics.
 */
export const INTERACT = { on: false, /** effects below this share of the largest effect in their channel count as zero */ ZERO: 0.02 };

/** channel -> accumulated effect on each partner, per ordered pair "actor>subject" (actor = the animal lineage, subject = the plant lineage) */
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
 * Read the relationship of every pair out of the ledger. Effects are scaled by the largest effect in their own channel
 * (a channel's units are its own: fruit gained is not energy eaten), so a small channel is not drowned by a large one;
 * a pair's relation is its channels' common relation, or 'mixed' when they differ (a plant can be both grazed and pollinated by one lineage). Raw sums are kept for the record.
 */
export const relations = (led: Ledger | undefined): Pair[] => {
  if (!led) return [];
  const mx: Record<string, number> = {};
  for (const [key, e] of Object.entries(led)) { const ch = key.split('|')[1]!; mx[ch] = Math.max(mx[ch] ?? 0, Math.abs(e.actor), Math.abs(e.subject)); }
  const pairs = new Map<string, Pair>();
  for (const [key, e] of Object.entries(led)) {
    const [pair, ch] = key.split('|') as [string, string], [actor, subject] = pair.split('>') as [string, string], m = mx[ch]! || 1, z = INTERACT.ZERO;
    const p = pairs.get(pair) ?? { actor, subject, actorNet: 0, subjectNet: 0, relation: 'none' as Relation, channels: {} };
    p.actorNet += e.actor / m; p.subjectNet += e.subject / m; p.channels[ch] = { actor: e.actor, subject: e.subject, relation: classify(sgn(e.actor / m, z), sgn(e.subject / m, z)) };
    pairs.set(pair, p);
  }
  for (const p of pairs.values()) { const rs = new Set(Object.values(p.channels).map(c => c.relation).filter(r => r !== 'none')); p.relation = rs.size === 0 ? 'none' : rs.size === 1 ? [...rs][0]! : 'mixed'; }
  return [...pairs.values()].sort((x, y) => Math.abs(y.subjectNet) + Math.abs(y.actorNet) - Math.abs(x.subjectNet) - Math.abs(x.actorNet));
};
