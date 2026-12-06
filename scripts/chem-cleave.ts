// Does the share of cleavage reactions move the self-sustaining threshold? (Filisetti et al. found the cleavage/condensation ratio matters.)
import { buildChem, maxRAF } from '../src/lib/substrate-chem';
const N = 7, reps = 10;
for (const cleave of [1, 0.5, 0.15, 0]) for (const f of [0.002, 0.003, 0.005, 0.008]) {
  let hit = 0, big = 0, size = 0; for (let s = 1; s <= reps; s++) { const c = buildChem(s * 31, { N, food: 2, f, cleave }), raf = maxRAF(c); if (raf.length) hit++; if (raf.length > 20) { big++; size += raf.length; } }
  console.log(`cleave ${cleave} catalysis ${f}: any RAF ${hit}/${reps}, sizeable RAF (>20 reactions) ${big}/${reps}, mean size ${big ? Math.round(size / big) : 0}`);
}
