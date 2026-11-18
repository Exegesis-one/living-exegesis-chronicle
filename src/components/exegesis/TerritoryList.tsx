import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Snap } from './IsoTerrain';
import { territoriesOf } from '@/lib/territory-list';
// The world's land cut into a grid of territories, the same cut the fine pieces use. Each is described from the map alone; tapping one goes straight into it.
export function TerritoryList({ map, onEnter }: { map: Snap; onEnter: (tx: number, ty: number) => void }) {
  const [open, setOpen] = useState(false), list = useMemo(() => territoriesOf(map), [map]);
  return <div>
    <Button variant="ghost" onClick={() => setOpen(o => !o)}>{open ? 'Hide territories' : `Territories · ${list.length}`}</Button>
    {open && <ul className="mt-1 max-h-64 overflow-y-auto">{list.map(t => <li key={t.key}><Button variant="link" className="h-auto whitespace-normal px-0 text-left" onClick={() => { setOpen(false); onEnter(t.tx, t.ty); }}>{t.label}{t.sites.length ? ` · ${t.sites.length} ${t.sites.length === 1 ? 'settlement' : 'settlements'}` : ''}</Button></li>)}</ul>}
  </div>;
}
