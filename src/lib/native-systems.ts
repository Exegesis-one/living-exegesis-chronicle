import { RADIATE } from './trophic-fork';
import { ARTIC, GRIP } from './signal-channels';
import { IMPORT } from './native-importance';
import { EXTEND } from './native-naming';
import { MATING } from './native-mating';
import { PROPERTY } from './native-property';
import { DEEDS } from './native-deeds';
import { WORKS, WANT } from './native-works';
import { POLITY } from './native-polity';
import { KEEP } from './native-keeps';
import { FORAGE } from './native-foraging';
import { ERRAND } from './native-errand';
import { TASTE } from './native-taste';
import { CRAFT } from './native-craft';
import { FIRE } from './native-ecology';
import { PREP } from './native-preparation';
import { INTOX } from './native-intoxicant';
import { FLORA } from './native-flora';
import { SHELTER } from './native-shelter';
import { APPEAR } from './native-appearance';
import { BREVITY } from './native-brevity';
import { COUNT } from './native-counting';
import { RELIEF } from './native-relief';
import { MUSING } from './native-musing';
import { BASIN_KEEP } from './native-memory';
import { SEXRATIO } from './native-kinship';
import { JOURNEY } from './native-journey';
/** Switch on the rich radiation and every ecology system (foraging, fire, preparation, intoxicants, flora, shelter). Worlds baked with them carry `systems: true`. */
export function enableSystems() { RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; FORAGE.real = true; FIRE.on = true; PREP.on = true; INTOX.on = true; FLORA.on = true; GRIP.on = true; ARTIC.on = true; IMPORT.on = true; EXTEND.on = true; KEEP.on = true; POLITY.on = true; WORKS.on = true; DEEDS.on = true; PROPERTY.on = true; MATING.on = true; WANT.on = true; SHELTER.on = true; APPEAR.on = true; BREVITY.on = true; COUNT.on = true; RELIEF.on = true; MUSING.on = true; PREP.TRANSFER = 2; BASIN_KEEP.v = 0.6; JOURNEY.on = true; ERRAND.on = true; TASTE.on = true; CRAFT.on = true; SEXRATIO.on = true; }
