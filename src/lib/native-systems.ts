import { COUNSEL } from './native-counsel';
import { CONCEPTS } from './native-concepts';
import { COUPLING } from './native-coupling';
import { RADIATE } from './trophic-fork';
import { ARTIC, GRIP } from './signal-channels';
import { IMPORT } from './native-importance';
import { EXTEND } from './native-naming';
import { CLAIMS } from './native-claims';
import { FIX } from './native-fixation';
import { MATING } from './native-mating';
import { PROPERTY } from './native-property';
import { HOSTING } from './native-hosting';
import { DEEDS } from './native-deeds';
import { WORKS, WANT } from './native-works';
import { POLITY } from './native-polity';
import { KEEP } from './native-keeps';
import { FORAGE } from './native-foraging';
import { ERRAND } from './native-errand';
import { TASTE } from './native-taste';
import { CRAFT } from './native-craft';
import { FIRE } from './native-ecology';
import { USES } from './native-uses';
import { PREP } from './native-preparation';
import { INTOX } from './native-intoxicant';
import { FLORA } from './native-flora';
import { SHELTER } from './native-shelter';
import { TECH } from './native-technique';
import { APPEAR } from './native-appearance';
import { BREVITY } from './native-brevity';
import { COUNT } from './native-counting';
import { RELIEF } from './native-relief';
import { MUSING } from './native-musing';
import { DISCOURSE } from './native-discourse';
import { BASIN_KEEP } from './native-memory';
import { FERTILE, HOLDS, SEXRATIO } from './native-kinship';
import { JOURNEY } from './native-journey';
import { MIND } from './native-mind';
import { REGARD } from './native-regard';
import { FILM } from './native-film';
import { SCHEME } from './native-scheme';
import { ADV } from './native-advantage';
/** Switch on the rich radiation and every ecology system (foraging, fire, preparation, intoxicants, flora, shelter). Worlds baked with them carry `systems: true`. */
import { ENCOUNTERS } from './native-encounters';
export function enableSystems() { RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; FORAGE.real = true; FIRE.on = true; FIRE.strike = true; PREP.on = true; INTOX.on = true; FLORA.on = true; GRIP.on = true; ARTIC.on = true; IMPORT.on = true; EXTEND.on = true; KEEP.on = true; POLITY.on = true; WORKS.on = true; USES.on = true; DEEDS.on = true; PROPERTY.on = true; COUPLING.on = true; CONCEPTS.on = true; MATING.on = true; FIX.on = true; CLAIMS.on = true; WANT.on = true; SHELTER.on = true; TECH.dwell = true; APPEAR.on = true; BREVITY.on = true; COUNT.on = true; RELIEF.on = true; MUSING.on = true; PREP.TRANSFER = 2; BASIN_KEEP.v = 0.6; JOURNEY.on = true; ERRAND.on = true; TASTE.on = true; CRAFT.on = true; SEXRATIO.on = true; DISCOURSE.on = true; HOLDS.on = true; FERTILE.on = true; }

/** The worlds baked with LIVING=1: every system above, plus psychological learning, reciprocal regard, emotional reactions, advantage-seeking schemes and techniques, the living sea, behaviour classes and bonds. Whoever grows such a world again must switch these on too. */
import { FISH } from './native-fishing'; import { KINDS } from './native-kinds'; import { BONDSEX, SURPLUS } from './native-kinship';
export function enableLiving() { enableSystems(); TECH.on = true; TECH.hearth = true; TECH.cross = true; COUNSEL.on = true; ADV.on = true; TECH.COST = 0.35; TECH.CROSS = 0.025; FISH.on = true; KINDS.on = true; BONDSEX.on = true; SURPLUS.on = true; POLITY.TIERS = true; ENCOUNTERS.on = true; MIND.on = true; REGARD.on = true; FILM.on = true; SCHEME.on = true; }
