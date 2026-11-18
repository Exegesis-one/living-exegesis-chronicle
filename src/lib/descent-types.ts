// Forward accumulated records, not a projection that invents missing history.
import type { Primitive } from './genesis-primitives';
import type { PositedBody } from './sapient-body';
import type { PhonemeLineage } from './phoneme-lineage';
import type { PlanetaryAffordanceVector } from './planetary-affordance';
import type { Lexeme } from './word-lineage';
import type { Reproduction } from './reproduction';
import type { CellGene, FirstCells } from './first-cell';

export interface DescentRecord {
  id: string; parents: string[]; step: number; domain: 'chemistry' | 'cell' | 'ecology' | 'body' | 'tool' | 'usage' | 'game' | 'mind';
  process: string; parts: Primitive[]; values: Record<string, number>; reason: string;
}
export interface ChemicalState { feedstock: number; monomers: number; polymers: number; templates: number; catalysts: number; boundaries: number; storedEnergy: number }
export interface ChemistryResult { records: DescentRecord[]; final: ChemicalState; suppliedMatter: number; suppliedEnergy: number; dissipatedEnergy: number; spentEnergy: number; protocell?: string }
export interface GeneralizedCell {
  id: string; parents: string[]; core: { fidelity: number; redundancy: number };
  boundary: { retention: number; permeability: number; flexibility: number };
  metabolism: { throughput: number; harvest: number; ingestion: number };
  organization: { compartments: number; coupling: number }; parts: Primitive[]; /** What the origin can carry forward (origin-basin.ts); absent where the basin was not run. */ capacity?: number;
  /** The ancestor's gene set (first-cell.ts): host genes plus the organelle's. */ genes?: CellGene[];
}
export interface CellOrigin { basin?: import('./origin-basin').OriginBasin; chemistry: ChemistryResult; records: DescentRecord[]; ancestor?: GeneralizedCell; cells?: FirstCells; faults: string[] }
export interface OrganismTraits { harvest: number; ingestion: number; mobility: number; branching: number; cohesion: number; sensing: number; memory: number; manipulation: number; flexibility: number; size: number }
/** The heritable reproductive loci of a lineage (mating-strategy.ts): how elaborate its mate signal is, how much each young is provisioned, how far its gametes or young are sent. Each is copied with error and selected through the lineage's mating term. */
export interface Repro { display: number; provision: number; dispersal: number }
export interface Gene { id: string; family: keyof OrganismTraits; w: number; origin: string }
export interface GenomeEvent { kind: 'tune' | 'duplicate' | 'loss' | 'transfer' | 'capture'; family: keyof OrganismTraits; gen: number; delta: number; from?: string; note: string }
export interface EcologicalNode { id: string; parents: string[]; generation: number; niche: 'harvester' | 'ingestor' | 'recycler' | 'microbe' | 'virus'; traits: OrganismTraits; fitness: number; population: number; parts: Primitive[]; extinctAt?: number; /** Where it lives: 0 in the open liquid of its world, 1 on dry ground (rich radiation only; inherited with drift, trophic-fork.ts). */ habitat?: number; /** The genes this lineage carries (genome-lineage.ts); its traits are their sum. */ genome?: Gene[]; /** The genome event that made this lineage. */ event?: GenomeEvent; /** Reproductive strategy read at origin (mating-strategy.ts); absent on old saves. */ mating?: import('./mating-strategy').Mating; /** Whether this lineage exchanges genes (took up from the world's own origin of exchange, trophic-fork.ts); absent on old saves. */ exchange?: boolean; /** Its heritable reproductive loci; absent on old saves. */ repro?: Repro }
export interface Radiation { nodes: EcologicalNode[]; records: DescentRecord[]; sapientId?: string; faults: string[] }
export interface CultureEpisode { id: string; parents: string[]; step: number; actor: string; listener: string; referent: string; form: string[]; received?: string[]; channel: string; success: boolean; cost: number; learnedFrom?: string }
export interface EvolvedGame { id: string; parents: string[]; referent: string; sequence: string[]; repetitions: number; firstCost: number; currentCost: number; usages: string[]; interpretation: 'practical' | 'uncertain'; }
export interface DescentWorld {
  version: 1; seed: number; pav: PlanetaryAffordanceVector; origin: CellOrigin; radiation: Radiation;
  body?: PositedBody & { ancestorId: string }; signals?: PhonemeLineage;
  /** How this world's living things reproduce, derived from the origin of exchange on its own substrate (reproduction.ts). */
  reproduction?: Reproduction;
  tools: DescentRecord[]; lexicon: Lexeme[]; episodes: CultureEpisode[]; games: EvolvedGame[];
  records: DescentRecord[]; faults: string[];
}
export interface ResidentDescent { ancestorId: string; parentIds: string[]; bornTick: number; morphology?: OrganismTraits; receipts: { id: string; fromId: string; referent: string; form: string[]; episodeId: string; tick: number; success: boolean }[] }