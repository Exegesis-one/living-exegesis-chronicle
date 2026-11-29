import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { NativeCivilization } from '@/lib/native-civilization';
import type { Folk, Stand } from '@/lib/places-of';
import { settlementOpening } from '@/lib/settlement-opening';
import { errandOf, leadingAct } from '@/lib/work-route';
import { useWorldMap } from './IsoTerrain';
import { TerritoryView } from './TerritoryView';

/** The game screen: the isometric land fills the window and nothing else is on it. Information comes only from doing: walk up to someone or something and ask.
 *  Esc (or the small button) pauses and opens the menu, where the notebook holds what you have actually learned. Read-only over the world; nothing here is saved to it. */
const WORK_LINE: Record<string, string> = { water: 'goes down to the water for a living', wood: 'works the woods and scrub', game: 'goes out after game', yard: 'builds and makes things near home', hearth: 'keeps the place, its fire and its word' };
type Learned = { id: string; who: string; line: string };
const store = (seed: number) => `exegesis:notebook:${seed}`;
const readLearned = (seed: number): Learned[] => { try { const v = JSON.parse(localStorage.getItem(store(seed)) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

export function PlayShell({ seed, world, stands, folk, onLeave }: { seed: number; world: NativeCivilization; stands: Stand[]; folk: Folk[]; onLeave: () => void }) {
  const map = useWorldMap(seed, world.lite ? undefined : world);
  const spot = useMemo(() => map ? settlementOpening(map, world) : null, [map, world]);
  const [paused, setPaused] = useState(false), [pane, setPane] = useState<'menu' | 'notebook'>('menu'), [met, setMet] = useState<string | null>(null);
  const [learned, setLearned] = useState<Learned[]>(() => readLearned(seed));
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setPaused(p => !p); setPane('menu'); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const person = met ? world.people.find(p => p.id === met) : undefined, line = person ? WORK_LINE[errandOf(leadingAct(person.work, person.id))] : '';
  const onPerson = useCallback((id: string) => setMet(id), []);
  const remember = () => {
    if (!person || learned.some(l => l.id === person.id)) { setMet(null); return; }
    const next = [...learned, { id: person.id, who: person.name, line: `${person.name} ${line}.` }]; setLearned(next);
    try { localStorage.setItem(store(seed), JSON.stringify(next)); } catch { /* the notebook still works this session */ }
    setMet(null);
  };
  return <div className="fixed inset-0 bg-background" data-play-screen>
    {map && spot
      ? <TerritoryView full seed={seed} map={map} world={world} tx={spot.tx} ty={spot.ty} stands={stands} folk={folk} onPerson={onPerson} onBack={() => {}} />
      : <p role="status" className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Gathering the ground…</p>}
    <button type="button" aria-label="Pause" onClick={() => { setPaused(true); setPane('menu'); }} className="absolute right-3 top-3 border border-ink bg-background/80 px-3 py-1 text-sm" style={{ marginTop: 'env(safe-area-inset-top, 0px)' }}>Pause</button>
    {person && !paused && <div role="dialog" aria-label={person.name} className="absolute inset-x-3 bottom-3 mx-auto max-w-md border border-ink bg-background/95 p-4" style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <p className="font-medium">{person.name}</p>
      <p className="mt-1 text-sm">{line ? `${person.name} ${line}.` : 'They look at you and say nothing yet.'}</p>
      <div className="mt-3 flex gap-2"><Button size="sm" onClick={remember}>Note this</Button><Button size="sm" variant="ghost" onClick={() => setMet(null)}>Leave them</Button></div>
    </div>}
    {paused && <div role="dialog" aria-label="Paused" className="absolute inset-0 grid place-items-center bg-background/80 p-4">
      <div className="w-full max-w-md border border-ink bg-background p-5">
        {pane === 'menu' ? <>
          <p className="text-lg font-medium">Paused</p>
          <div className="mt-4 grid gap-2">
            <Button onClick={() => setPaused(false)}>Resume</Button>
            <Button variant="outline" onClick={() => setPane('notebook')}>Notebook ({learned.length})</Button>
            <Button variant="ghost" onClick={onLeave}>Leave this world</Button>
          </div>
        </> : <>
          <p className="text-lg font-medium">Notebook</p>
          {learned.length ? <ul className="mt-3 max-h-[50svh] space-y-2 overflow-auto text-sm">{learned.map(l => <li key={l.id} className="border-b border-ink/30 pb-2">{l.line}</li>)}</ul>
            : <p className="mt-3 text-sm text-muted-foreground">Nothing yet. Walk up to someone and note what you learn.</p>}
          <div className="mt-4"><Button variant="outline" onClick={() => setPane('menu')}>Back</Button></div>
        </>}
      </div>
    </div>}
  </div>;
}
