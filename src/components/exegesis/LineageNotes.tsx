import type { AmnesiacState, CharacterCard } from '@/lib/amnesiac';
import { characterName } from '@/lib/amnesiac';
import { kinOf } from '@/lib/kinship';
import { FIGURE_OPTIONS, figureFor, SLOT_LABEL, type FigureSlot } from '@/lib/portrait';
import { evolvedLife, resourcesAt } from '@/lib/living-natural-history';
import { nicheOf } from '@/lib/niche';
import { occupationArchaeology } from '@/lib/landscape-trades';
import { chronicleYear } from '@/lib/amnesiac';

export function LineageNotes({ s, c }: { s: AmnesiacState; c: CharacterCard }) {
  const kin = kinOf(c), figure = figureFor(c);
  const parents = (kin.parents ?? []).map(id => s.characters.find(p => p.id === id));
  const community = s.world?.communities.find(g => g.id === c.communityId);
  const home = s.world?.infill.find(p => p.id === community?.siteId);
  const life = home ? evolvedLife(s, home) : null;
  const trade = [...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? '';
  const resource = home ? resourcesAt(s, home).find(r => nicheOf(trade)?.resource === r.value) : undefined;
  const dig = community ? occupationArchaeology(s, community, trade) : undefined;
  return <section aria-label="Lineage and surroundings" className="space-y-2 border-t border-ink/20 pt-3 text-sm">
    <h3 className="label">{kin.lineage} lineage · generation {kin.generation}</h3>
    {parents.length > 0 && <p>Parents: {parents.map(p => p ? characterName(p, 0) : 'name not recorded').join(' × ')}.</p>}
    <details><summary className="label cursor-pointer">Inherited features</summary>
      <dl className="mt-2 grid grid-cols-2 gap-2">{(['skin', 'body', 'face', 'hair', 'eyes', 'nose', 'mouth'] as FigureSlot[]).map(slot => <div key={slot}><dt className="label">{SLOT_LABEL[slot]}</dt><dd>{FIGURE_OPTIONS[slot][figure[slot]]?.name}<span className="text-muted-foreground"> · {kin.features?.[slot] ?? (kin.parents?.length ? 'origin unrecorded' : 'founding line')}</span></dd></div>)}</dl>
    </details>
    {life && <details><summary className="label cursor-pointer">Living surroundings</summary><ul className="mt-2 space-y-2">{[...life.trees, ...life.plants, ...life.animals].map(l => <li key={l.lineageId}><span className="font-display">{l.name}</span> — {l.note}</li>)}</ul></details>}
    {resource && <p className="text-indigo">{resource.name} → {resource.value} → {trade.toLowerCase()} → {nicheOf(trade)?.building}.</p>}
    {dig && <details><summary className="label cursor-pointer">Why this trade exists · {dig.status === 'working' ? 'working' : 'fossil title'}</summary><ul className="mt-2 space-y-1">{dig.works.map(w => <li key={w.nodeId}><span className="font-display">{w.name}</span> in {w.building}: installed year {chronicleYear(w.installedTick)}, operated {w.operations} times{w.lastOperationTick !== undefined ? `, last in year ${chronicleYear(w.lastOperationTick)}` : ''}{w.working ? '.' : ' — now cold; the title outlives the work.'}</li>)}</ul></details>}
  </section>;
}