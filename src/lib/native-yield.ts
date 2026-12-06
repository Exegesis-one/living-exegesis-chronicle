// Year-class yield (default off, `YIELD.cut`): in the hard season of a lean or famine year, what a person gathers falls at that place, so a bad year bites through the food itself and not only through a drain on stores. Neutral when off (multiplier 1).
// Written by native-regime.ts at the hard season, read by native-kinship.ts when gain is computed. No world state; reset each year. Cuts are this engine's posits.
export const YIELD = { cut: { lean: 0, famine: 0 } as Record<string, number>, now: new Map<string, string>() };
export const yieldAt = (siteId: string): number => { const c = YIELD.now.get(siteId); return c ? 1 - (YIELD.cut[c] ?? 0) : 1; };
