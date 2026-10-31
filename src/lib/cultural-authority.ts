// Authority is audience-specific access, never evidence that an interpretation is true.
export interface AuthorityProfile {
  readonly memoryAuthority: number;
  readonly elderDeference: number;
  readonly publicRespect: number;
  readonly innovationPrestige: number;
  readonly precedentWeight: number;
}
export interface CarrierStanding {
  readonly prestige: number;
  readonly influence: number;
  readonly permitted: boolean;
  readonly listenedTo: number;
}
export const bounded = (n: number): number => Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
export function authorityFitness(profile: AuthorityProfile, standing: CarrierStanding, elder: boolean, novel: boolean) {
  const respect = elder ? bounded(profile.publicRespect) : bounded(standing.prestige);
  const reception = bounded(standing.listenedTo) * (elder
    ? (bounded(profile.memoryAuthority) + bounded(profile.elderDeference)) / 2
    : novel ? bounded(profile.innovationPrestige) : 0.5);
  return {
    prestige: bounded(standing.prestige), influence: bounded(standing.influence),
    publicRespect: respect, performativeDivergence: Math.max(0, respect - reception),
    authorityFitness: standing.permitted ? reception : 0,
    precedentWeight: bounded(profile.precedentWeight),
  };
}
