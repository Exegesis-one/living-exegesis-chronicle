// How likely is a self-sustaining set as catalysis gets denser? Reproduces the known threshold behaviour (Kauffman; Hordijk and Steel).
//   bun scripts/chem-raf.ts [N=7] [reps=20]
import { buildChem, maxRAF } from '../src/lib/substrate-chem';
const N = +(process.argv[2] ?? 7), reps = +(process.argv[3] ?? 20);
for (const food of [2]) for (const f of [0.0016, 0.003, 0.005, 0.008, 0.012, 0.02, 0.04]) {
  let hit = 0, size = 0; for (let s = 1; s <= reps; s++) { const c = buildChem(s * 31, { N, food, f }), raf = maxRAF(c); if (raf.length) { hit++; size += raf.length; } }
  console.log(`N ${N} food<=${food} catalysis ${f}: RAF in ${hit}/${reps} chemistries, mean size ${hit ? Math.round(size / hit) : 0}`);
}
