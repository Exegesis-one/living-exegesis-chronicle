import { describe, expect, it } from 'vitest';
import { kinAge } from '@/lib/kinship';
import { beginAmnesiac, growLivingAtlas, type AmnesiacState, type CharacterCard } from '../lib/amnesiac';
import { careerYears, seedResidentItems, growResidentItems } from '../lib/resident-items';
import { ownedItems } from '../lib/inventory';
import { lifeOf } from '../lib/livelihood';
import { hash } from '../lib/library';

const fresh = () => beginAmnesiac(() => 0.42, 36);
describe('working inventories', () => {
  it('career years begin with apprenticeship, and longer careers leave more surviving objects', () => {
    expect(careerYears(14)).toBe(0); expect(careerYears(54)).toBe(40);
    const s = fresh(), source = s.characters.find(c => c.communityId);
    if (!source) throw new Error('No resident');
    const candidates = Array.from({length: 100}, (_, i) => ({...source, id: `age-${i}`, life: undefined}));
    const sorted = candidates.sort((a,b) => hash(`${a.id}#age`) % 63 - hash(`${b.id}#age`) % 63);
    const young = sorted[0], old = sorted.at(-1);
    if (!young || !old) throw new Error('Missing ages');
    const characters: CharacterCard[] = [young, old].map(({life: _life, ...c}) => c);
    const seeded = seedResidentItems({...s, characters, items: []});
    expect(ownedItems(seeded, {kind:'character', id: old.id}).length).toBeGreaterThan(ownedItems(seeded, {kind:'character',id:young.id}).length);
  });
  it('all starting residents hold cited career and personal items, with no hero inventory assumptions', () => {
    const s = fresh();
    for (const c of s.characters.filter(c => c.communityId && kinAge(c, s) >= 13)) {
      const items = ownedItems(s,{kind:'character',id:c.id});
      expect(items.some(i => i.id.endsWith('-kit'))).toBe(true);
      expect(items.some(i => i.id.endsWith('-keepsake'))).toBe(true);
      expect(items.every(i => i.citation.cite.length > 0)).toBe(true);
    }
    expect(ownedItems(s,{kind:'character',id:s.characters[0]?.id ?? ''})).toHaveLength(0);
    expect(seedResidentItems(s)).toEqual(s);
    expect(seedResidentItems(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it('active working lives create actual cards and record exchanges with conserved ownership and money', () => {
    let s = fresh();
    const coinsBefore = s.characters.reduce((n,c)=>n+(lifeOf(c).coins ?? 0),0);
    // Prevent population changes; advance the economic slice directly with ample craft stock.
    s = {...s, characters:s.characters.map(c=>c.communityId ? {...c, life:{...lifeOf(c), stores:{timber:30,grain:30}}}:c)};
    for(let tick=38;tick<160;tick+=2) {
      const world=s.world;if(!world)throw new Error('No world');
      s=growResidentItems({...s,world:{...world,ticks:tick},characters:s.characters.map(c=>c.communityId ? {...c,life:{...lifeOf(c),log:[{tick,kind:'craft',text:'Worked timber into a carved bowl'}]}}:c)});
    }
    expect(s.items?.some(i=>i.id.startsWith('craft-'))).toBe(true);
    expect(s.world?.events?.some(e=>e.kind==='trade')).toBe(true);
    expect(new Set(s.items?.map(i=>i.id)).size).toBe(s.items?.length);
    expect(s.characters.reduce((n,c)=>n+(lifeOf(c).coins ?? 0),0)).toBe(coinsBefore);
    expect(growResidentItems(s)).toEqual(s);
    const restored:AmnesiacState=JSON.parse(JSON.stringify(s));
    expect(restored.items).toEqual(s.items);expect(restored.world?.events).toEqual(s.world?.events);
  });
  it('normal world growth evolves inventories deterministically without consuming a pending reading', () => {
    const run=()=>{let s=fresh();for(let i=0;i<12;i++)s=growLivingAtlas(s);return s;};
    const a=run(),b=run();expect(a.items).toEqual(b.items);expect(a.current).toEqual(fresh().current);
  });
});