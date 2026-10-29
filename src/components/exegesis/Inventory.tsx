import { codexCitation } from '@/lib/codex';
import { useState } from 'react';
import { ArrowRightLeft, ShieldCheck, Package, Sword, Shield, Wrench, Gem, Apple } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterName, type AmnesiacState } from '@/lib/amnesiac';
import { ownedItems, toggleEquipment, transferItem, type ItemCard, type ItemOwner } from '@/lib/inventory';

export function inventoryOwners(s: AmnesiacState): { value: string; label: string; owner: ItemOwner }[] {
  return [
    ...s.characters.map((c,i) => ({value:`character:${c.id}`,label:characterName(c,i),owner:{kind:'character' as const,id:c.id}})),
    ...s.places.map(p => ({value:`place:${p.id}`,label:p.name,owner:{kind:'place' as const,id:p.id}})),
    ...(s.world?.buildings ?? []).map(b => ({value:`building:${b.id}`,label:b.name,owner:{kind:'building' as const,id:b.id}})),
  ];
}
const ICONS = {weapon:Sword,armor:Shield,tool:Wrench,relic:Gem,provision:Apple};

function ItemRecord({item,s,setS}: {item:ItemCard;s:AmnesiacState;setS:(s:AmnesiacState)=>void}) {
  const [destination,setDestination] = useState('');
  const owners = inventoryOwners(s), current = `${item.owner.kind}:${item.owner.id}`;
  const selected = owners.find(o => o.value === destination);
  const Icon = ICONS[item.kind];
  return <article className="space-y-2 border-b border-ink/30 py-3" aria-label={`Item: ${item.name}`}>
    <header className="flex items-start gap-3">
      <Icon className="h-10 w-10 shrink-0 text-indigo" strokeWidth={1} aria-hidden="true" />
      <div className="min-w-0 flex-1"><h4 className="break-words text-lg">{item.name}</h4><p className="label">{item.kind}{item.equipped ? ' · Equipped' : ''} · {owners.find(o => o.value === current)?.label ?? 'Unknown owner'}</p></div>
      {item.owner.kind === 'character' && item.kind !== 'provision' && <Button size="icon" variant={item.equipped ? 'default' : 'outline'} title={item.equipped ? 'Unequip' : 'Equip'} aria-label={item.equipped ? 'Unequip' : 'Equip'} onClick={() => setS(toggleEquipment(s,item.id))}><ShieldCheck className="h-4 w-4" /></Button>}
    </header>
    <p className="whitespace-pre-line text-sm">{item.description}</p><p className="text-sm italic text-indigo">{item.use}</p><p className="label text-indigo">{codexCitation(s, item.citation)}</p>
    <div className="flex items-center gap-2">
      <select aria-label={`Move ${item.name} to`} className="field min-w-0 flex-1" value={destination} onChange={e => setDestination(e.target.value)}><option value="">Transfer to…</option>{owners.filter(o => o.value !== current).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      <Button size="icon" variant="outline" title="Transfer item" aria-label="Transfer item" disabled={!selected} onClick={() => {if(selected) {setS(transferItem(s,item.id,selected.owner));setDestination('');}}}><ArrowRightLeft className="h-4 w-4" /></Button>
    </div>
  </article>;
}

export function Inventory({s,setS,owner}: {s:AmnesiacState;setS:(s:AmnesiacState)=>void;owner?:ItemOwner}) {
  const items = owner ? ownedItems(s,owner) : s.items ?? [];
  return <section className="space-y-1 border-t border-ink/30 pt-3" aria-label={owner ? 'Inventory' : 'Item cards'}>
    <h3 className="flex items-center gap-2 font-display"><Package className="h-4 w-4" aria-hidden="true" />{owner ? 'Inventory' : 'Item cards'} <span className="label">{items.length}</span></h3>
    {!items.length && <p className="text-sm italic text-muted-foreground">{owner ? 'Nothing stored here.' : 'No items discovered.'}</p>}
    {items.map(item => <ItemRecord key={item.id} item={item} s={s} setS={setS} />)}
  </section>;
}