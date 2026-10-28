import { Button } from '@/components/ui/button';
import { characterName, type AmnesiacState } from '@/lib/amnesiac';
import { settlementInquiries, type SettlementInquiry } from '@/lib/settlement-inquiries';

export function FieldNotes({ s, communityId, onFollow }: { s: AmnesiacState; communityId?: string; onFollow: (lead: SettlementInquiry) => void }) {
  const leads = settlementInquiries(s, communityId);
  return <section className="space-y-3" aria-label="Open inquiries">
    <h2 className="font-display text-2xl">Open inquiries</h2>
    {!leads.length && <p className="text-sm italic text-muted-foreground">No unresolved account has surfaced here yet.</p>}
    {leads.map(lead => {
      const c = s.characters.find(x => x.id === lead.residentId);
      return <article key={lead.id} className="border-l-2 border-vermilion pl-3">
        <p className="label text-indigo">{lead.kind}</p>
        <p className="break-words font-display text-base leading-snug">{lead.question}</p>
        <p className="mt-1 text-xs text-muted-foreground">{lead.detail}</p>
        <Button size="sm" variant="ghost" className="mt-1 h-auto max-w-full whitespace-normal px-0 text-left" onClick={() => onFollow(lead)}>Ask {c ? characterName(c, 0) : 'a resident'} →</Button>
      </article>;
    })}
  </section>;
}