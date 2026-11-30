import type { NativeCivilization } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { tileMarks, type TileMark } from './tile-history';
import { describeShelter } from './native-shelter';
import type { Stand } from './places-of';

export interface PlayObservation {
  id: string;
  title: string;
  text: string;
  tick: number;
  sourceIds: string[];
}

const OBJECT_NAME: Record<TileMark['kind'], string> = {
  jar: 'Water vessel', basket: 'Gathering basket', spear: 'Hunting or warding spear',
  mortar: 'Food-grinding mortar', bundle: 'Mending bundle', fire: 'Stone hearth', windbreak: 'Windbreak',
};

/** Only existing works, shelter records and retained scene referents can answer.
 * Unknown scenery produces no observation instead of an invented description. */
export function observeScene(world: NativeCivilization, stands: readonly Stand[], id: string): PlayObservation | null {
  const mark = tileMarks(world).find(m => m.id === id);
  if (mark) return { id, title: OBJECT_NAME[mark.kind], text: mark.text, tick: mark.tick, sourceIds: [mark.id] };

  const stand = stands.find(s => s.shelter.id === id);
  if (stand) {
    const s = stand.shelter, record = [...world.records].reverse().find(r => r.id.startsWith(`${s.id}:`));
    const materials = s.materials.length ? s.materials.join(', ') : 'no recorded worked material';
    const features = stand.features.filter(f => !f.startsWith('keep:') && !f.startsWith('work:'));
    const text = `${record ? `${record.process}. ${record.reason}` : `A ${describeShelter(s)}, standing here since tick ${s.since}.`} Materials: ${materials}.${features.length ? ` Recorded features: ${features.join(', ')}.` : ''}`;
    return { id, title: describeShelter(s), text, tick: stand.tick ?? s.since, sourceIds: [record?.id ?? s.id] };
  }

  // The light play copy deliberately has no ontology. It may still inspect its
  // recorded works and buildings; other referents wait for the full record.
  if (world.lite) return null;
  const concept = nativeConcepts(world).get(id);
  if (concept) return { id, title: 'Observed in the world', text: `You inspect ${concept.describe}.`, tick: world.ticks, sourceIds: [concept.id] };
  return null;
}
