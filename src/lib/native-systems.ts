import { RADIATE } from './trophic-fork';
import { FORAGE } from './native-foraging';
import { FIRE } from './native-ecology';
import { PREP } from './native-preparation';
import { INTOX } from './native-intoxicant';
import { FLORA } from './native-flora';
import { SHELTER } from './native-shelter';
import { APPEAR } from './native-appearance';
import { BREVITY } from './native-brevity';
import { COUNT } from './native-counting';
import { RELIEF } from './native-relief';
/** Switch on the rich radiation and every ecology system (foraging, fire, preparation, intoxicants, flora, shelter). Worlds baked with them carry `systems: true`. */
export function enableSystems() { RADIATE.rich = true; FORAGE.real = true; FIRE.on = true; PREP.on = true; INTOX.on = true; FLORA.on = true; SHELTER.on = true; APPEAR.on = true; BREVITY.on = true; COUNT.on = true; RELIEF.on = true; }
