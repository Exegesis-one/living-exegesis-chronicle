import type { NativeCivilization } from '@/lib/native-civilization';
import type { Reveal } from '@/lib/territory-motion';
import type { ExplorationRef } from '@/lib/player-navigation';
import type { Folk, Stand, Snap } from './IsoTerrain';
import { SpriteTerrain } from './SpriteTerrain';

export interface TerritoryViewProps {
  map: Snap; world?: NativeCivilization; tx: number; ty: number; stands: Stand[]; folk: Folk[];
  personId?: string; onPerson?: (id: string) => void; onBack: () => void;
  onInquire?: ((id: string) => void) | undefined; compact?: boolean | undefined;
  /** Legacy callers may still supply this; fixed isometric navigation replaces orbit/standing camera modes. */
  /** The game screen: the view fills its parent with no border, caption or footer. */ full?: boolean; groundEntry?: boolean; seed?: number; reveal?: Reveal; exploration?: ExplorationRef;
  /** Open conversations and the pause folio keep the walker still. */ paused?: boolean;
  /** The game screen's gestures: one click walks to the spot (even onto a person or object), a double click investigates it, and any walking closes whatever is open (`onWalk`). */ walkFirst?: boolean; onWalk?: () => void;
}
/** Opening and play share the same lightweight, ancestry-grounded sprite view. */
export function TerritoryView(props: TerritoryViewProps) { return <SpriteTerrain {...props}/>; }