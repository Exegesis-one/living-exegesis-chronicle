import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { buildCompendiumEntry, type LinkedTerm } from '@/lib/compendium';
import type { AmnesiacState, CharacterCard } from '@/lib/amnesiac';
import { compressBook } from '@/lib/book-save';
import { AMNESIAC_SAVE_KEY } from '@/lib/amnesiac';
import { localLineages } from '@/lib/living-natural-history';
import { perceptionOf } from '@/lib/perception';
import { SpecimenPlate } from './SpecimenPlate';
export const WIKI_BOOK_KEY = 'exegesis.wiki.book';
export const WikiContext = createContext<{ s: AmnesiacState; c: CharacterCard } | null>(null);
export function WikiScope({ s, c, children }: { s: AmnesiacState; c: CharacterCard; children: ReactNode }) { return <WikiContext.Provider value={{s,c}}>{children}</WikiContext.Provider>; }
export function WikiLink({ term, children }: { term: Pick<LinkedTerm,'entityId'|'text'>; children?: ReactNode }) {
  const ctx = useContext(WikiContext); const [open,setOpen] = useState(false);
  const entry = useMemo(() => open && ctx ? buildCompendiumEntry(ctx.s,ctx.c,term.entityId,term.text) : undefined,[open,ctx,term.entityId,term.text]);
  if (!ctx) return <span className="text-indigo">{children ?? term.text}</span>;
  const g=ctx.s.world?.communities.find(g=>g.id===(ctx.c.communityId ?? ctx.s.playerCommunityId));
  const site=ctx.s.world?.infill.find(p=>p.id===g?.siteId) ?? ctx.s.places.find(p=>p.id===g?.siteId);
  const l=open && site ? localLineages(ctx.s,site).find(l=>l.id===term.entityId) : undefined;
  return <HoverCard openDelay={300} closeDelay={120} onOpenChange={setOpen}><HoverCardTrigger asChild>
    <Link to="/wiki" search={{observer:ctx.c.id,entity:term.entityId,label:term.text}} onClick={() => { const book=compressBook(ctx.s);sessionStorage.setItem(WIKI_BOOK_KEY,book);localStorage.setItem(AMNESIAC_SAVE_KEY,book); }} className="inline whitespace-normal break-words text-indigo underline decoration-indigo/40 underline-offset-2 hover:text-vermilion" aria-label={`Read about ${term.text}`}>{children ?? term.text}</Link>
  </HoverCardTrigger><HoverCardContent align="start" collisionPadding={12} className="w-80 max-w-[calc(100vw-2rem)] border-ink bg-paper text-ink" role="note" aria-label={`Preview of ${term.text}`}>
    <p className="font-display text-lg">{term.text}</p><p className="label mb-2 text-indigo">{entry?.residentName} · remembered account</p>
    {l && <div className="float-right ml-3"><SpecimenPlate l={l} size={96} perception={perceptionOf(ctx.s,ctx.c,l.name,l)} /></div>}
    <p className="text-sm leading-relaxed">{(entry?.layers[0]?.text ?? 'No account offered.').slice(0,240)}{(entry?.layers[0]?.text.length ?? 0)>240?'…':''}</p>
  </HoverCardContent></HoverCard>;
}
