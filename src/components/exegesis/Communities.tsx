import { Button } from '@/components/ui/button';
import { characterName, type AmnesiacState, type CommunityTopic } from '@/lib/amnesiac';
import { SettlementBuildings } from './SettlementBuildings';

export function Communities({ s, onVisit }: { s: AmnesiacState; onVisit: (community: string, resident: string, topic: CommunityTopic, questionId?: string) => void }) {
  const communities = s.world?.communities ?? [];
  if (!communities.length) return null;
  return <section className="space-y-4 border-t border-ink/30 pt-4">
    <h3 className="text-xl">The inhabited atlas</h3>
    {communities.map(community => <div key={community.id} className="space-y-2">
      <h4 className="text-lg">{community.name}</h4>
      <p className="label">{community.residents.length < 3 ? 'A gathering of households' : 'A small community'} · {community.visits ? 'Known to the party' : 'Not yet visited'}</p>
      <SettlementBuildings buildings={(s.world?.buildings ?? []).filter(b => b.communityId === community.id)} />
      {community.customs.map((custom,i) => <div key={i}><p className="text-sm">{custom.text}</p><p className="label text-indigo">{custom.citation.cite}</p></div>)}
      {community.residents.map(id => {
        const resident = s.characters.find(c => c.id === id);
        if (!resident) return null;
        const occupation = resident.entries.find(e => e.field === 'Occupation')?.value;
        return <article key={id} className="border-l-2 border-indigo py-2 pl-3">
          <h5 className="break-words font-display">{characterName(resident,0)}</h5><p className="text-sm">{occupation}</p>
          {!!Object.keys(resident.motifVector ?? {}).length && <p className="label mt-1 text-muted-foreground">{Object.entries(resident.motifVector ?? {}).map(([motif, count]) => `${motif} ${count}`).join(' · ')}</p>}
          {resident.questions?.map(question => <div key={question.id} className="mt-3 space-y-1">
            <p className="text-sm text-indigo">{question.text}</p>
            <p className="label text-indigo">{question.citation.cite}</p>
            <Button size="sm" variant="outline" onClick={() => onVisit(community.id, id, 'question', question.id)}>Ask why</Button>
          </div>)}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => onVisit(community.id,id,'greeting')}>Visit</Button>
            <Button size="sm" variant="ghost" onClick={() => onVisit(community.id,id,'work')}>Ask about work</Button>
            <Button size="sm" variant="ghost" onClick={() => onVisit(community.id,id,'custom')}>Ask about customs</Button>
          </div>
        </article>;
      })}
    </div>)}
  </section>;
}