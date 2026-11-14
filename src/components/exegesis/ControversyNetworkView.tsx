import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { NativeCivilization } from '@/lib/native-civilization';
import type { ContestedCause } from '@/lib/contested-causes';
import { controversyNetwork, STANCES } from '@/lib/controversy-network';
import { CompressionSignatureView } from './CompressionSignatureView';

// Observational instrument: who is cited, which position in time holds which reading, where schools divided.
export function ControversyNetworkView({ world, causes, nameOf, g_, onOpen }: { world: NativeCivilization; causes: ContestedCause[]; nameOf: (id: string) => string; g_: (t: string) => string; onOpen: (recordId: string, personId?: string) => void }) {
  const net = useMemo(() => controversyNetwork(world, causes), [world, causes]);
  const [sel, setSel] = useState<string>();
  const d = net.dossiers.find(x => x.personId === sel) ?? net.dossiers[0];
  const resident = world.people.find(p => p.id === (sel ?? d?.personId));
  const person = (id: string) => <Button key={id} variant="link" className="h-auto p-0" onClick={() => setSel(id)}>{g_(nameOf(id))}</Button>;
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const short = (s: string) => s.replace(' reading', '');
  return <div className="space-y-5">
    <section><h3>Citation ecology</h3>
      <p className="text-sm text-muted-foreground">Who residents credit as the source of what they believe of others. The three most credited hold {pct(net.topThreeShare)} of all credits; the dead hold {pct(net.deadShare)}.</p>
      <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">{net.hubs.slice(0, 8).map(h => <li key={h.personId}>{person(h.personId)} {h.dead && <span className="text-muted-foreground">(dead)</span>} · {h.citations} credits from {h.citers} people</li>)}</ol>
    </section>
    <section><h3>Positions in time</h3>
      <p className="text-sm text-muted-foreground">Readings held, by when each holder entered history. Founders have no birth record.</p>
      <div className="overflow-x-auto"><table className="mt-2 w-full text-sm"><thead><tr className="text-left"><th>Cohort</th><th>People</th>{STANCES.map(s => <th key={s}>{short(s)}</th>)}<th>Contradictions</th></tr></thead>
        <tbody>{net.cohorts.map(c => <tr key={c.cohort} className="border-t border-border"><td>{c.cohort}</td><td>{c.people}</td>{STANCES.map(s => <td key={s}>{c.stances[s]}</td>)}<td>{c.contradictions}</td></tr>)}</tbody></table></div>
    </section>
    <section><h3>Where schools divided · {net.splits.length}</h3>
      {!net.splits.length ? <p className="text-sm">No rival explanation has yet been recorded.</p> :
      <ol className="mt-2 space-y-1 border-l border-border pl-3 text-sm">{net.splits.slice(0, 12).map(s => <li key={s.entryId}><span className="text-muted-foreground">Tick {s.tick}:</span> {person(s.personId)} breaks from the credit to {g_(nameOf(s.causeId))} <Button variant="link" className="h-auto p-0" onClick={() => onOpen(s.entryId, s.personId)}>[{s.entryId}]</Button></li>)}</ol>}
    </section>
    <section><h3>Dossier</h3>
      <div className="flex max-h-48 flex-wrap gap-1 overflow-y-auto">{world.people.map(x => <Button key={x.id} size="sm" className="h-auto whitespace-normal text-left" variant={x.id === resident?.id ? 'default' : 'outline'} onClick={() => setSel(x.id)}>{g_(nameOf(x.id))}{x.diedAt !== undefined ? ' · dead' : ''}</Button>)}</div>
      {d && d.personId === resident?.id && <>
      <div className="mt-3 space-y-1 text-sm">
        <p><strong>{g_(nameOf(d.personId))}</strong> · {d.cohort} · in {d.controversies.length} controversies · {d.contradictions} contradictions of their own · credited by {d.citedBy}</p>
        <p>Readings: {STANCES.filter(s => d.stances[s]).map(s => `${short(s)} ${d.stances[s]}`).join(' · ')}</p>
        <p>Credits as sources: {d.cites.length ? d.cites.slice(0, 8).map(person) : 'no one'}</p>
        <p>Controversies: {d.controversies.slice(0, 8).map(c => g_(nameOf(c))).join(', ')}</p>
      </div>
      </>}
      {resident ? <CompressionSignatureView key={resident.id} world={world} resident={resident} causes={causes} nameOf={nameOf} g_={g_} onOpen={onOpen} /> : <p className="text-sm text-muted-foreground">No inhabitants are recorded.</p>}
    </section>
  </div>;
}
