import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, RotateCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { disclosureOf, nativeAside, type DisclosureLevel } from '@/lib/native-voice';
import { openingOf, nextFresh, remarkOpening, unitOf, RECENT } from '@/lib/native-opening';
import { deriveGlossProfile, glossText } from '@/lib/native-gloss';
import type { AccountSegment, NativeCivilization, NativePerson } from '@/lib/native-civilization';
import type { PlayNote, PlayRapportEntry } from '@/lib/play-notebook';
import { SHOWING, showOpening } from '@/lib/native-showing';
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
export function PlayConversation({ world, person, initialTarget, told, lastSpoke, rapport, onClose, onNote, onRapport }: {
  world: NativeCivilization;
  person: NativePerson;
  initialTarget?: string | undefined;
  /** `unit:` marks of what this person has already told the player, and when she last spoke to them */
  told?: string[] | undefined; lastSpoke?: number | undefined;
  rapport?: PlayRapportEntry | undefined;
  onClose: () => void;
  onNote: (note: PlayNote) => void;
  onRapport: (personId: string, topicId: string, level: DisclosureLevel) => void;
}) {
  const [path, setPath] = useState<string[]>(() => initialTarget ? [initialTarget] : []);
  const [pathDisclosure, setPathDisclosure] = useState<DisclosureLevel[]>(() => initialTarget ? [disclosureOf(world, person, initialTarget, rapport)] : []);
  const toldSet = useMemo(() => new Set(told ?? []), [told]), since = lastSpoke === undefined ? undefined : world.ticks - lastSpoke;
  // -2: she has only just spoken to them, so she remarks on it first; -1: she has told them everything; otherwise the first thing not yet told.
  const [variant, setVariant] = useState(0), [openingVariant, setOpeningVariant] = useState(() => initialTarget ? 0 : since !== undefined && since >= 0 && since < RECENT ? -2 : nextFresh(world, person, toldSet, 0)), [interaction, setInteraction] = useState(initialTarget ? 1 : 0);
  const recordedInteraction = useRef(0);
  const target = path.at(-1), profile = useMemo(() => world.glossProfile ?? deriveGlossProfile(world.descent), [world]);
  const showing = useMemo(() => SHOWING.on && !initialTarget ? showOpening(world, person) : null, [world, person, initialTarget]), showFirst = !!showing && !target && openingVariant === 0 && !toldSet.has(showing.sourceIds[0]!);
  const opening = useMemo(() => showFirst ? { probe: [], segments: showing!.segments, sourceIds: showing!.sourceIds, topic: 'lived' as const, skipped: false } : (!world.lite || world.talkable) && !target ? (openingVariant < 0 ? remarkOpening(world, person, toldSet, openingVariant === -2 ? since : undefined) : openingOf(world, person, openingVariant)) : null, [world, person, openingVariant, target, toldSet, since, showFirst, showing]);
  const disclosure = pathDisclosure.at(-1) ?? 'open';
  const reply = useMemo(() => (!world.lite || world.talkable) && target ? nativeAside(world, person, target, variant, path.at(-2), disclosure) : null, [world, person, target, variant, path, disclosure]);
  const segments: AccountSegment[] = reply?.segments ?? opening?.segments ?? [];
  const sourceIds = [...(reply?.sourceIds ?? opening?.sourceIds ?? []), ...(!target && opening && openingVariant >= 0 && opening.segments.length ? [unitOf(opening)] : [])];
  const say = (text: string) => glossText(text, profile);
  const text = segments.map(s => say(s.text)).join('').trim();
  const noteId = `speech:${person.id}:${target ?? `opening:${openingVariant}`}:${target ? variant : 0}:${world.ticks}`;

  useEffect(() => {
    if (!text || (world.lite && !world.talkable)) return;
    onNote({ id: noteId, kind: 'person', subjectId: target ?? person.id, speakerId: person.id,
      title: person.name, text, tick: world.ticks, sourceIds });
  }, [noteId, text, world.lite, world.talkable, world.ticks, person.id, person.name, target, onNote, sourceIds.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!target || !text || !interaction || recordedInteraction.current === interaction) return;
    recordedInteraction.current = interaction;
    onRapport(person.id, target, disclosure);
  }, [target, text, interaction, disclosure, onRapport, person.id, recordedInteraction]);

  const practices = useMemo(() => practiceLines(world, person), [world, person]);
  const ask = (id: string) => {
    setPath(old => [...old, id]);
    setPathDisclosure(old => [...old, disclosureOf(world, person, id, rapport)]);
    setVariant(0); setInteraction(old => old + 1);
  };
  const askMore = () => {
    if (!target) { setOpeningVariant(n => n === -1 ? -1 : nextFresh(world, person, toldSet, n < 0 ? 0 : n + 1)); return; }
    const level = disclosureOf(world, person, target, rapport);
    setPathDisclosure(old => old.map((entry, index) => index === old.length - 1 ? level : entry));
    setVariant(n => n + 1); setInteraction(n => n + 1);
  };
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
        {path.length > 0 && <Button variant="ghost" size="sm" onClick={() => { setPath(old => old.slice(0, -1)); setPathDisclosure(old => old.slice(0, -1)); setVariant(0); }}><ArrowLeft /> Back</Button>}
        <Button variant="outline" size="sm" onClick={askMore}><RotateCw /> {target ? 'Ask more' : 'Another account'}</Button>
        <Button variant="ghost" size="sm" onClick={onClose}>Continue walking</Button>
      </div>
    </> : <div><p>They have no account they can give you yet.</p><Button variant="ghost" size="sm" onClick={onClose}>Continue walking</Button></div>}
  </section>;
}
