import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { illustrationFidelity, type CompendiumEntry, type LinkedTerm } from '@/lib/compendium';
import type { AmnesiacState } from '@/lib/amnesiac';
import { localLineages } from '@/lib/living-natural-history';
import { hash } from '@/lib/library';
import { Figure } from './Portrait';
import { LandscapePlate } from './Landscape';
import { Landmark } from './Landmark';
import { BuildingGlyph } from './SettlementBuildings';
import { SpecimenPlate } from './SpecimenPlate';
import { perceptionOf } from '@/lib/perception';
import { WikiLink, WikiScope } from './WikiLink';
import { ArchaeologyPanel } from '@/components/exegesis/ArchaeologyPanel';
import { TranslationDossierPanel } from './TranslationDossierPanel';

const TITLES = { material: 'Substance & handling', social: 'People & practice', institutional: 'Power & obligations', mythic: 'Belief & remembrance' };
export function IllustrationCard({ s, entry }: { s: AmnesiacState; entry: CompendiumEntry }) {
  const art = entry.illustration;
  if (!art) return null;
  const fidelity = illustrationFidelity(art.confidence);
  const person = s.characters.find(c => c.id === art.entityId);
  const building = s.world?.buildings?.find(b => b.id === art.entityId);
  const g = s.world?.communities.find(g => g.id === entry.communityId);
  const target = art.kind === 'place' ? s.world?.communities.find(x=>x.id===art.entityId)?.siteId ?? art.entityId : g?.siteId;
  const site = s.world?.infill.find(x => x.id === target) ?? s.places.find(x => x.id === target);
  const lineage = site && art.kind === 'specimen' ? localLineages(s, site).find(l => l.id === art.entityId) : undefined;
  const observer = s.characters.find(c=>c.id===entry.residentId);
  return <figure className="mb-5 border-b border-ink/30 pb-4" data-fidelity={fidelity}>
    <div className={`compendium-plate compendium-plate-${fidelity} mx-auto w-full max-w-64`}>
      {person ? <Figure c={person} /> : building ? <svg viewBox="-3 -3 6 5" className="aspect-video w-full" role="img" aria-label={`Illustration of ${building.name}`}><BuildingGlyph building={building} s={s} /></svg> : lineage ? <SpecimenPlate l={lineage} size={240} perception={observer?perceptionOf(s,observer,lineage.name,lineage):undefined} /> : site ? fidelity === 'full' ? <LandscapePlate name={entry.entityText} description={site.description} terrain={site.terrain} seed={hash(site.id)} /> : <svg viewBox="-10 -9 20 14" className="aspect-video w-full" role="img" aria-label={`Outline of ${entry.entityText}`}><Landmark terrain={site.terrain} x={0} y={0} seed={hash(site.id)} /></svg> : null}
    </div>
    <figcaption className="label mt-2 text-center text-indigo">{entry.entityText}{fidelity === 'sketch' ? ' · as described' : fidelity === 'simplified' ? ' · remembered outline' : ''}</figcaption>
  </figure>;
}
function LinkedText({ text, terms, onFollow }: { text: string; terms: LinkedTerm[]; onFollow: (t: LinkedTerm) => void }) {
  const candidates = terms.flatMap(t => {
    const out: { start: number; end: number; term: LinkedTerm }[] = [];
    let start = text.toLowerCase().indexOf(t.text.toLowerCase());
    while (start >= 0) { const end = start + t.text.length; if (!/[\p{L}\p{N}]/u.test(text[start - 1] ?? '') && !/[\p{L}\p{N}]/u.test(text[end] ?? '')) out.push({ start, end, term: t }); start = text.toLowerCase().indexOf(t.text.toLowerCase(), end); }
    return out;
  }).sort((a, b) => a.start - b.start || b.end - a.end);
  const pieces = []; let cursor = 0;
  for (const x of candidates) { if (x.start < cursor) continue; pieces.push(text.slice(cursor, x.start)); pieces.push(<WikiLink key={`${x.start}:${x.term.entityId}`} term={x.term}>{text.slice(x.start,x.end)}</WikiLink>); cursor = x.end; }
  pieces.push(text.slice(cursor)); return <>{pieces}</>;
}
export function CompendiumDrawer({ s, entry, onClose, onFollow, onBack, onAsk }: { s: AmnesiacState; entry: CompendiumEntry; onClose: () => void; onFollow: (t: LinkedTerm) => void; onBack?: (() => void) | undefined; onAsk: (q: string) => void }) {
  const observer=s.characters.find(c=>c.id===entry.residentId); if(!observer)return null;
  return <WikiScope s={s} c={observer}><Sheet open onOpenChange={o => { if (!o) onClose(); }}><SheetContent className="w-full overflow-y-auto border-l-2 border-ink bg-paper px-6 sm:max-w-lg" aria-label="Subjective compendium">
    <SheetHeader className="mb-5 pr-8 text-left"><p className="label text-vermilion">Subjective compendium</p><SheetTitle className="break-words font-display text-3xl">{entry.entityText}</SheetTitle><SheetDescription className="text-indigo">{entry.residentName} · {entry.communityName}</SheetDescription></SheetHeader>
    {onBack && <Button variant="ghost" size="icon" title="Previous entry" aria-label="Previous entry" className="mb-3" onClick={onBack}><ArrowLeft /></Button>}
    <p className="mb-4"><WikiLink term={{entityId:entry.entityId,text:entry.entityText}}>Open the full account</WikiLink></p>
    <IllustrationCard s={s} entry={entry} />
    {entry.dossier && <TranslationDossierPanel d={entry.dossier} />}{entry.archaeology&&<ArchaeologyPanel st={entry.archaeology.st} focus={entry.archaeology.st.samples.find(x=>x.seedId===entry.archaeology!.focusSeedId)}/>}
    {(['material', 'social', 'institutional', 'mythic'] as const).map(kind => <section key={kind} className="mb-5 border-b border-ink/20 pb-4"><h3 className="mb-2 text-lg">{TITLES[kind]}</h3>{entry.layers.filter(l => l.kind === kind).map(l => <div key={l.basisId} className="mb-3"><p className="break-words leading-relaxed"><LinkedText text={l.text} terms={entry.linkedTerms} onFollow={onFollow} /></p><p className="label mt-1 text-indigo">{l.provenance}</p></div>)}{!entry.layers.some(l => l.kind === kind) && <p className="text-sm italic text-muted-foreground">{kind === 'institutional' ? 'No account entrusted to you.' : 'No further account offered.'}</p>}</section>)}
    <Button variant="outline" className="h-auto w-full whitespace-normal" onClick={() => { onClose(); onAsk(`What do you know about ${entry.entityText}?`); }}>Ask {entry.residentName.split(' ')[0]} about this</Button>
  </SheetContent></Sheet></WikiScope>;
}