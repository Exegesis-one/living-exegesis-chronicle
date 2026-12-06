// Substrate layer, rung 3 (docs/substrate-design.md): can a set of molecules sustain itself? An abstract polymer chemistry (strings over two letters, up to length N; reactions are ligation x+y <-> xy)
// with random catalysis, tested for a reflexively autocatalytic, food-generated set (RAF; Kauffman, Hordijk and Steel): every reaction in the set is catalysed by something the set itself makes, from the food supply alone.
// Pure and deterministic from (seed, params). Not a claim about how Earth did it.
export interface ChemParams { N: number; food: number; f: number; /** share of ligations whose reverse (cleavage) also exists, default 1 */ cleave?: number }
export interface Chem { mols: number; reactions: { re: number[]; pr: number[]; cat: number[] }[]; foodSet: number[] }
const rng = (a: number) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const id = (s: string) => { let v = 1; for (const ch of s) v = v * 2 + (ch === '1' ? 1 : 0); return v; }; // unique per string, 2..2^(N+1)

export function buildChem(seed: number, P: ChemParams): Chem {
  const r = rng(seed), strs: string[] = []; for (let L = 1; L <= P.N; L++) for (let v = 0; v < 2 ** L; v++) strs.push(v.toString(2).padStart(L, '0'));
  const idx = new Map(strs.map((s, i) => [s, i])), reactions: Chem['reactions'] = [];
  for (const s of strs) if (s.length >= 2) for (let k = 1; k < s.length; k++) { const a = idx.get(s.slice(0, k))!, b = idx.get(s.slice(k))!, c = idx.get(s)!; reactions.push({ re: [a, b], pr: [c], cat: [] }); if (r() < (P.cleave ?? 1)) reactions.push({ re: [c], pr: [a, b], cat: [] }); } // ligation, and its reverse (cleavage) for a share of them
  for (const rx of reactions) for (let m = 0; m < strs.length; m++) if (r() < P.f) rx.cat.push(m);
  return { mols: strs.length, reactions, foodSet: strs.map((s, i) => [s, i] as const).filter(([s]) => s.length <= P.food).map(([, i]) => i) };
}

/** The maximal RAF of a chemistry (empty if none): drop reactions that cannot be reached from the food, or whose catalysts the set does not make, until nothing changes. */
export function maxRAF(c: Chem): number[] {
  let R = c.reactions.map((_, i) => i);
  for (;;) {
    const have = new Uint8Array(c.mols); for (const m of c.foodSet) have[m] = 1; const fired = new Uint8Array(c.reactions.length); let grew = true;
    while (grew) { grew = false; for (const i of R) { if (fired[i]) continue; const rx = c.reactions[i]!; if (!rx.re.every(m => have[m]) || !rx.cat.some(m => have[m])) continue; fired[i] = 1; grew = true; for (const m of rx.pr) have[m] = 1; } }
    const next = R.filter(i => fired[i]); if (next.length === R.length) return next; R = next; if (!R.length) return R;
  }
}
