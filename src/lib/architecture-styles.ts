// Construction phenotype: founding atoms constrain materials; cultural feedback selects grammar.
import type { AmnesiacState, SettlementBuilding } from './amnesiac';
import { hash } from './library';
import { composeDepths } from './depth-engine';
export interface ArchitecturalPhenotype { material: 'timber' | 'stone' | 'clay' | 'reed'; roof: 'gable' | 'flat' | 'dome' | 'stepped'; raised: boolean; bays: number; spire: boolean; braced: boolean; origin: string; depth: number }
export function architectureOf(s: AmnesiacState | undefined, b: SettlementBuilding): ArchitecturalPhenotype {
  const g = s?.world?.communities.find(g => g.id === b.communityId), site = s?.world?.infill.find(p => p.id === g?.siteId);
  const atoms = g?.customs.flatMap(x => x.atomic ? [x.atomic.atoms] : [])[0];
  const maker = s?.characters.find(c => c.id === b.builderId);
  const trade = [...(maker?.entries ?? [])].reverse().find(e => e.field === 'Occupation')?.value ?? atoms?.trade ?? '';
  const text = `${b.description} ${site?.description ?? ''} ${atoms?.resource ?? ''}`.toLowerCase();
  const terrain = site?.terrain ?? atoms?.terrain ?? '';
  const material = /brick|clay|adobe/.test(text) ? 'clay' : /stone|slate|masonry/.test(text) ? 'stone' : /timber|wood|oak|pine|beam/.test(text) ? 'timber' : /reed|thatch|rush/.test(text) ? 'reed' : /mountain|ruin/.test(terrain) ? 'stone' : /marsh|coast/.test(terrain) ? 'reed' : /forest/.test(terrain) ? 'timber' : 'clay';
  const seed = hash(`${atoms?.seed ?? s?.worldSeed ?? 0}:${g?.id ?? b.communityId}:${b.citation.cite}:${trade}`) >>> 0;
  const pressure = composeDepths(g?.atomic?.history), values = g?.culture;
  const religious = /chapel|temple|shrine|monast|hall/.test(b.use ?? b.kind);
  const spire = religious && pressure.firstCauseDepth >= 5 && pressure.type === 'cascading';
  const roof = /flat roof/.test(text) ? 'flat' : /dome|vault/.test(text) ? 'dome' : /stepped|terrace/.test(text) ? 'stepped' : (values?.order ?? 0) > 1 && material === 'stone' ? 'stepped' : (values?.openness ?? 0) > 1 && material === 'clay' ? 'dome' : seed % 4 === 0 && material === 'clay' ? 'flat' : 'gable';
  return { material, roof, raised: /marsh|river|coast/.test(terrain) || /stilt|raised/.test(text), bays: b.kind === 'hall' ? 3 : 1 + seed % 2, spire, braced: /carpent|smith/.test(trade.toLowerCase()) || pressure.profiles.kinetic_drag.depth >= 1, depth: pressure.firstCauseDepth,
    origin: `${material} from ${atoms?.resource ?? (terrain || 'local stock')}; ${trade || 'local maker'} practice${atoms ? `, founding reading ${atoms.citation.cite}` : ''}; ${pressure.type} pressure` };
}
