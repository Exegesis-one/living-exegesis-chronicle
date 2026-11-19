import { useMemo } from 'react';
import type { NativeCivilization } from '@/lib/native-civilization';
import { propertyReport } from '@/lib/native-property';
import { genealogyBasin, ACCOUNTS } from '@/lib/native-genealogy';
import { archetypeOf } from '@/lib/native-fixation';

/** How the place keeps and passes things on, and which accounts of custom its record supports: read off the world, nothing set. */
export function WorldCustoms({ world, g_ }: { world: NativeCivilization; g_: (s: string) => string }) {
  const prop = useMemo(() => world.property ? propertyReport(world) : undefined, [world]);
  const basin = useMemo(() => genealogyBasin(world).filter(b => b.present), [world]);
  const fx = world.fixations ?? [], ways = (world.ways ?? []).filter(x => Object.keys(x.holders).length > 1);
  if (!prop && !basin.length && !fx.length && !ways.length) return null;
  const name = (id: string) => g_(world.sites.find(s => s.id === id)?.name ?? id);
  return <details aria-label="How custom began here" className="mt-2"><summary>How custom began here</summary>
    {prop && prop.sites.length > 0 && <div><h4>What a person leaves</h4><ul>{prop.sites.map(s => <li key={s.site}>{name(s.site)}: {s.rule ?? 'nothing yet left'} · {s.n} living · holdings unevenness {s.gini}, the top tenth hold {Math.round(s.topTenth * 100)}%</li>)}</ul><p className="native-subtitle">{prop.estates} estates have passed; {prop.contested} were contested.</p></div>}
    {basin.length > 0 && <div><h4>Which accounts of custom this record supports</h4><ul>{basin.map(b => <li key={b.account}><strong>{b.account}</strong> ({ACCOUNTS[b.account].who}) {Math.round(b.score * 100)}%: {b.evidence}</li>)}</ul></div>}
    {fx.length > 0 && <div><h4>Fears and rites that took hold</h4><ul>{fx.map(f => <li key={f.id}>{name(f.siteId)}: we {f.response} · {archetypeOf(f)} · {Object.keys(f.holders).length} hold it</li>)}</ul></div>}
    {ways.length > 0 && <div><h4>Ways taken up by many</h4><ul>{ways.map(x => <li key={x.id}>{x.what} ({x.kind}) · {Object.keys(x.holders).length}</li>)}</ul></div>}
  </details>;
}
