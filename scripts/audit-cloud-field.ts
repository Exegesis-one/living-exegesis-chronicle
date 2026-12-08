import { cloudWorldOf, CLOUD } from '../src/lib/cloud-field';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { planetaryAffordanceOf } from '../src/lib/planetary-affordance';
const [a, b] = process.argv.slice(2), first = +(a ?? 1), n = +(b ?? 10); const t0 = Date.now(); let died = 0, tot = 0;
for (let s = first; s < first + n; s++) { const pav = planetaryAffordanceOf({ ...emptyAmnesiac(), worldSeed: s } as never, true), c = cloudWorldOf(s, pav); tot++; if (c.died || !c.founders.length) died++; console.log(JSON.stringify({ seed: s, spots: c.spots, founders: c.founders.length, hues: c.hues, grounds: c.founders.map(f => +f.ground.toFixed(2)) })); }
console.log(JSON.stringify({ worlds: tot, noFounders: died, msPerWorld: Math.round((Date.now() - t0) / tot), N: CLOUD.N, steps: CLOUD.STEPS }));
