import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { advanceLivingAtlas, characterName, type AmnesiacState } from '@/lib/amnesiac';
import { saveLocalBook } from '@/lib/book-storage';
import { seedResidentItems } from '@/lib/resident-items';
import { prepareBook } from '@/lib/book-save';
import { wornFigure } from '@/lib/upbringing';
import { Figure } from './Portrait';
import { PersonWiki } from './PersonWiki';
import { peopleByTown, occupationOf } from './People';

/**
 * A list of people to choose from. While the list is shown the world holds still.
 * Choosing someone freezes a snapshot: they speak from that moment while the live world grows on.
 */
export function CharacterRegister({ initial }: { initial: AmnesiacState }) {
  const [live, setLive] = useState(() => seedResidentItems(prepareBook(initial)));
  const [talk, setTalk] = useState<{ id: string; snap: AmnesiacState } | null>(null);
  const [q, setQ] = useState('');
  const latest = useRef(live); latest.current = live;
  const talking = useRef(false); talking.current = !!talk;

  useEffect(() => {
    let prev = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now(), dt = now - prev; prev = now;
      if (!talking.current || document.visibilityState !== 'visible' || dt > 6000) return;
      setLive(cur => cur.awakening ? cur : advanceLivingAtlas(cur, dt));
    }, 3000);
    const save = window.setInterval(() => { void saveLocalBook(latest.current).catch(() => undefined); }, 5000);
    return () => { window.clearInterval(t); window.clearInterval(save); };
  }, []);

  const close = () => {
    if (!talk) return;
    // Carry what was said back: the speaker's and the Scholar's cards from the conversation.
    const keep = new Set([talk.id, ...talk.snap.characters.filter(c => !c.communityId).map(c => c.id)]);
    setLive(cur => ({ ...cur, characters: cur.characters.map(c => keep.has(c.id) ? talk.snap.characters.find(x => x.id === c.id) ?? c : c) }));
    setTalk(null);
  };

  if (talk) {
    const s = talk.snap, c = s.characters.find(x => x.id === talk.id);
    if (!c) { setTalk(null); return null; }
    return <main className="mx-auto max-w-4xl space-y-4 px-6 py-8">
      <Button variant="ghost" className="btn-ghost px-0" onClick={close}>← Back to the people</Button>
      <p className="label text-indigo">The world grows on while you speak. {characterName(c, 0)} speaks of the world as it stood when you came to them.</p>
      <div className="grid grid-cols-[8rem_1fr] gap-4"><div className="w-32"><Figure c={{ ...c, figure: wornFigure(s, c) }} /></div>
        <div><h1 className="text-3xl">{characterName(c, 0)}</h1><p className="font-display text-indigo">{occupationOf(c) ?? 'Neighbour'}</p></div></div>
      <PersonWiki s={s} setS={next => setTalk(t => t && { ...t, snap: next })} c={c} onPerson={id => setTalk(t => t && { ...t, id })} />
    </main>;
  }

  const groups = peopleByTown(live).map(([town, ppl]) => [town, ppl.filter(c => characterName(c, 0).toLowerCase().includes(q.toLowerCase()))] as const).filter(([, p]) => p.length);
  return <main className="mx-auto max-w-5xl px-6 py-10">
    <p className="label text-center text-indigo">The world holds still while you choose.</p>
    <h1 className="mt-1 text-center text-4xl">The People</h1>
    <input className="field mx-auto mt-6 block max-w-sm" placeholder="Search by name" aria-label="Search people" value={q} onChange={e => setQ(e.target.value)} />
    {groups.map(([town, ppl]) => <section key={town} className="mt-8"><h2 className="border-b border-ink pb-1 font-display text-xl">{town}</h2>
      <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">{ppl.map(c => <li key={c.id}>
        <button className="w-full text-center hover:text-vermilion" onClick={() => setTalk({ id: c.id, snap: latest.current })}>
          <div className="mx-auto w-20"><Figure c={{ ...c, figure: wornFigure(live, c) }} /></div>
          <span className="block font-display text-sm">{characterName(c, 0)}</span>
          <span className="label block">{occupationOf(c) ?? ''}</span>
        </button></li>)}</ul></section>)}
  </main>;
}
