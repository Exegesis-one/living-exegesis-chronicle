import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
import { CONTACT_KINDS, FAMILY_KINDS, INNER_KINDS, LIFE_KINDS, familyTree, interactionMap, personHistory, type HistoryEntry, type HistoryKind } from '@/lib/native-history';

const WORD: Record<HistoryKind, string> = { arrived: 'Arrived', born: 'Born', bond: 'Bonded', 'bond-ended': 'Bond ended', child: 'Child born', moved: 'Left to found a settlement', contact: 'Contact', saw: 'Saw', wound: 'Wounded', craft: 'Learned a craft', imprint: 'Attachment set', recall: 'Went back over a story', anticipate: 'Looked ahead', brood: 'Brooded on a wound', warn: 'Warned', warned: 'Was warned', grievance: 'Held a grievance', deed: 'Did something that built will', lapse: 'Lost a word', died: 'Died' };
const FILTERS = { key: 'Life', family: 'Family', contacts: 'Contacts', inner: 'Inner', all: 'All' } as const;
type Filter = keyof typeof FILTERS;
const keep = (f: Filter, k: HistoryKind) => f === 'all' || (f === 'family' ? FAMILY_KINDS.includes(k) : f === 'contacts' ? CONTACT_KINDS.includes(k) : f === 'inner' ? INNER_KINDS.includes(k) : FAMILY_KINDS.includes(k) || LIFE_KINDS.includes(k));
const HOW = { coordinate: 'worked together', repair: 'put right a misreading', repeat: 'repeated a sign' } as const;

/** A resident's recorded history: where they sit in their family, what happened to them and when, and who and what they have touched. Read only from the world's records. */
export function PersonHistory({ world, person, nameOf, g_, onPerson }: { world: NativeCivilization; person: NativePerson; nameOf: (id: string) => string; g_: (t: string) => string; onPerson: (id: string) => void }) {
  const [filter, setFilter] = useState<Filter>('key');
  const h = useMemo(() => personHistory(world, person.id), [world, person.id]);
  const tree = useMemo(() => familyTree(world, person.id), [world, person.id]);
  const map = useMemo(() => interactionMap(h), [h]);
  const site = (id?: string) => id ? world.sites.find(s => s.id === id)?.name ?? id : '';
  const shown = h.filter(e => keep(filter, e.kind));
  const who = (ids: string[]) => ids.map((id, i) => world.people.some(p => p.id === id) ? <span key={id}>{i ? ', ' : ''}<Button variant="link" className="h-auto p-0" onClick={() => onPerson(id)}>{g_(nameOf(id))}</Button></span> : null);
  const line = (e: HistoryEntry) => {
    const bits = [e.kind === 'contact' ? `${HOW[e.response ?? 'repeat']}${e.success === false ? ' (it failed)' : ''}` : e.kind === 'saw' ? `saw ${e.response ? HOW[e.response] : 'a contact'}` : e.kind === 'lapse' && e.refId?.startsWith('text:') ? 'Lost a story' : e.kind === 'lapse' && e.refId?.startsWith('skill:') ? 'Lost a skill' : WORD[e.kind]];
    return <>{bits[0]}{e.cause ? ` · ${e.cause}` : ''}</>;
  };
  // Family tree geometry: one row per generation; a partner sits beside their partner; children sit under their parents (order by the mean place of the parents above).
  const W = 104, H = 56, levels = [...new Set(tree.nodes.map(n => n.level))].sort((a, b) => a - b), pos = new Map<string, number>(), row = new Map<number, string[]>();
  const parentsOf = (id: string) => tree.edges.filter(e => e.kind === 'parent' && e.to === id).map(e => e.from), partnerOf = (id: string) => tree.edges.filter(e => e.kind === 'partner').flatMap(e => e.from === id ? [e.to] : e.to === id ? [e.from] : []);
  const born = (id: string) => world.people.find(p => p.id === id)?.bornAt ?? -1;
  for (const l of levels) {
    const here = tree.nodes.filter(n => n.level === l).map(n => n.id), bary = (id: string) => { const ps = [...parentsOf(id), ...partnerOf(id).flatMap(parentsOf)].map(x => pos.get(x)).filter((x): x is number => x !== undefined); return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : Infinity; };
    const units: string[][] = [], used = new Set<string>();
    for (const id of [...here].sort((a, b) => bary(a) - bary(b) || born(a) - born(b) || a.localeCompare(b))) { if (used.has(id)) continue; const unit = [id, ...partnerOf(id).filter(q => here.includes(q) && !used.has(q))]; unit.forEach(q => used.add(q)); units.push(unit); }
    const order = units.flat(); row.set(l, order); order.forEach((id, i) => pos.set(id, i));
  }
  const at = (id: string) => { const l = tree.nodes.find(n => n.id === id)!.level; return { x: 8 + (pos.get(id) ?? 0) * W, y: 8 + levels.indexOf(l) * H }; };
  const width = Math.max(...levels.map(l => row.get(l)?.length ?? 0), 1) * W + 8, height = levels.length * H + 8;
  return <section className="native-history" aria-label="History">
    <h3 className="font-display">Family</h3>
    {tree.nodes.length > 1 ? <div className="overflow-auto max-h-72"><svg width={width} height={height} role="img" aria-label="Family tree">
      {tree.edges.map((e, i) => { const a = at(e.from), b = at(e.to); if (e.kind === 'partner' && a.y !== b.y) return null; return e.kind === 'parent'
        ? <path key={i} d={`M${a.x + 46},${a.y + 28} V${(a.y + 28 + b.y) / 2} H${b.x + 46} V${b.y}`} fill="none" stroke="currentColor" strokeOpacity={0.5} />
        : <line key={i} x1={Math.min(a.x, b.x) + 92} y1={a.y + 14} x2={Math.max(a.x, b.x)} y2={a.y + 14} stroke="currentColor" strokeDasharray="3 3" />; })}
      {tree.nodes.map(n => { const p = world.people.find(q => q.id === n.id)!, a = at(n.id); return <g key={n.id} transform={`translate(${a.x},${a.y})`} className="cursor-pointer" onClick={() => onPerson(n.id)} opacity={p.diedAt !== undefined ? 0.55 : 1}><rect width={92} height={28} rx={6} fill="#fff" className="fill-background" stroke="currentColor" strokeWidth={n.id === person.id ? 2.4 : 1} /><text x={46} y={18} fontSize={11} textAnchor="middle" fill="currentColor">{g_(p.name).slice(0, 13)}</text></g>; })}
    </svg></div> : <p className="native-subtitle">{person.bornAt === undefined ? 'One of the first here: no earlier ancestry is recorded, and no children or partners yet.' : 'No recorded kin beyond their parents.'}</p>}
    <h3 className="font-display mt-3">Where and with whom</h3>
    <div className="flex flex-wrap gap-6 text-sm">
      <div><p className="label">Places</p>{map.places.slice(0, 6).map(([id, n]) => <div key={id} className="flex items-center gap-2"><span style={{ display: 'inline-block', height: 6, width: Math.max(4, 90 * n / map.places[0]![1]), background: 'currentColor', opacity: 0.5 }} /><span>{g_(site(id))} · {n}</span></div>)}</div>
      <div><p className="label">People</p>{map.people.slice(0, 8).map(([id, n]) => <div key={id}><Button variant="link" className="h-auto p-0" onClick={() => onPerson(id)}>{g_(nameOf(id))}</Button> · {n}</div>)}</div>
      <div><p className="label">What they have dealt with</p>{map.features.slice(0, 8).map(([id, n]) => <div key={id}>{g_(nameOf(id))} · {n}</div>)}</div>
    </div>
    <h3 className="font-display mt-3">Timeline · {h.length} recorded · {map.contacts} contacts · {map.saw} seen</h3>
    <div className="flex flex-wrap gap-2 mb-2">{(Object.keys(FILTERS) as Filter[]).map(f => <Button key={f} size="sm" variant={f === filter ? 'secondary' : 'outline'} onClick={() => setFilter(f)}>{FILTERS[f]} · {h.filter(e => keep(f, e.kind)).length}</Button>)}</div>
    <ol className="max-h-96 overflow-y-auto border-l border-ink pl-3">
      {shown.map(e => <li key={e.id} className="mb-1"><span className="label">t{e.tick}</span> {line(e)}{e.withIds.length ? <> · {who(e.withIds)}</> : null}{e.referent ? <> · about {g_(nameOf(e.referent))}</> : null}{e.siteId ? <span className="label"> · {g_(site(e.siteId))}{e.toSiteId ? ` → ${g_(site(e.toSiteId))}` : ''}</span> : null}</li>)}
      {!shown.length && <li className="native-subtitle">Nothing of this kind is recorded.</li>}
    </ol>
  </section>;
}
