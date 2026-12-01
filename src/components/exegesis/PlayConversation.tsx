import { Fragment, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, RotateCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { nativeAside } from '@/lib/native-voice';
import { openingOf } from '@/lib/native-opening';
import { deriveGlossProfile, glossText } from '@/lib/native-gloss';
import type { AccountSegment, NativeCivilization, NativePerson } from '@/lib/native-civilization';
import type { PlayNote } from '@/lib/play-notebook';
import { TELLING } from '@/lib/native-testimony';
import { practiceLines } from '@/lib/practice-lineage';

// In play, people tell it freely and hold it true as told; doubt is for a later reading.
TELLING.free = true;

const edge = (text: string): [string, string, string] => {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  return [match?.[1] ?? '', match?.[2] ?? text, match?.[3] ?? ''];
};

/** A small in-world encounter over the same testimony engine as the archive.
 * Every sentence shown here is collected automatically; linked words ask the
 * speaker about that exact referent rather than opening an omniscient article. */
export function PlayConversation({ world, person, onClose, onNote }: {
  world: NativeCivilization;
  person: NativePerson;
  onClose: () => void;
  onNote: (note: PlayNote) => void;
}) {
  const [path, setPath] = useState<string[]>([]), [variant, setVariant] = useState(0), [openingVariant, setOpeningVariant] = useState(0);
  const target = path.at(-1), profile = useMemo(() => world.glossProfile ?? deriveGlossProfile(world.descent), [world]);
  const opening = useMemo(() => (!world.lite || world.talkable) && !target ? openingOf(world, person, openingVariant) : null, [world, person, openingVariant, target]);
  const fallback = useMemo(() => (!world.lite || world.talkable) && !target && opening && (opening.skipped || !opening.segments.length)
    ? nativeAside(world, person, person.originEpisodeId, openingVariant) : null, [world, person, opening, openingVariant, target]);
  const reply = useMemo(() => (!world.lite || world.talkable) && target ? nativeAside(world, person, target, variant, path.at(-2)) : null, [world, person, target, variant, path]);
  const segments: AccountSegment[] = reply?.segments ?? fallback?.segments ?? opening?.segments ?? [];
  const sourceIds = reply?.sourceIds ?? fallback?.sourceIds ?? [];
  const say = (text: string) => glossText(text, profile);
  const text = segments.map(s => say(s.text)).join('').trim();
  const noteId = `speech:${person.id}:${target ?? `opening:${openingVariant}`}:${target ? variant : 0}:${world.ticks}`;

  useEffect(() => {
    if (!text || (world.lite && !world.talkable)) return;
    onNote({ id: noteId, kind: 'person', subjectId: target ?? person.id, speakerId: person.id,
      title: person.name, text, tick: world.ticks, sourceIds });
  }, [noteId, text, world.lite, world.talkable, world.ticks, person.id, person.name, target, onNote, sourceIds.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps

  const practices = useMemo(() => practiceLines(world, person), [world, person]);
  const ask = (id: string) => { setPath(old => [...old, id]); setVariant(0); };
  return <section role="dialog" aria-modal="true" aria-label={`Conversation with ${person.name}`} className="play-encounter">
    <header className="play-encounter-heading"><h2>{say(person.name)}</h2><Button variant="ghost" size="icon" aria-label={`Leave ${person.name}`} onClick={onClose}><X /></Button></header>
    {world.lite && !world.talkable ? <p>Gathering what {say(person.name)} can tell you…</p> : text ? <>
      <p className="play-speech">{segments.map((segment, index) => {
        const shown = say(segment.text), [before, words, after] = edge(shown);
        return segment.target && segment.target !== person.id
          ? <Fragment key={index}>{before}<button type="button" className="native-askable" onClick={() => ask(segment.target!)}>{words}</button>{after}</Fragment>
          : <Fragment key={index}>{shown}</Fragment>;
      })}</p>
      {!target && practices.length > 0 && <section className="play-practices" aria-label={`What ${say(person.name)} knows how to do`}>
        <h3>Ways they hold</h3>
        <ul>{practices.map(l => <li key={l.id}>
          <strong>{say(l.name)}</strong>
          {l.from && <> — taught from {say(l.from.name)}{l.from.holder && <> ({say(l.from.holder)})</>}</>}
          {l.mix && <>; joined with {say(l.mix.name)}{l.mix.holder && <> from {say(l.mix.holder)}</>}</>}
          {l.far && <>; learned from {say(l.far.person)}{l.far.place && <> of {say(l.far.place)}</>}</>}
        </li>)}</ul>
      </section>}
      <p className="play-note-status">What you hear is kept in your notebook.</p>
      <div className="play-encounter-actions">
        {path.length > 0 && <Button variant="ghost" size="sm" onClick={() => { setPath(old => old.slice(0, -1)); setVariant(0); }}><ArrowLeft /> Back</Button>}
        <Button variant="outline" size="sm" onClick={() => target ? setVariant(n => n + 1) : setOpeningVariant(n => n + 1)}><RotateCw /> {target ? 'Ask more' : 'Another account'}</Button>
        <Button variant="ghost" size="sm" onClick={onClose}>Continue walking</Button>
      </div>
    </> : <div><p>They have no account they can give you yet.</p><Button variant="ghost" size="sm" onClick={onClose}>Continue walking</Button></div>}
  </section>;
}
