import {describe,it,expect} from 'vitest';
import {addCharacter,applyRoll,chartPlace,emptyAmnesiac,rollDice,advanceLivingAtlas} from '../lib/amnesiac';
import {createItem,itemDraft,ownedItems,toggleEquipment,transferItem} from '../lib/inventory';
import {anglicize,functionalName,glosses,personName,placeName} from '../lib/naming';
import {GEOGRAPHICAL_FEATURES} from '../lib/name-banks';

const passage = 'There is a wisdom that is woe; but there is a woe that is madness';
function setup() {let s = addCharacter(emptyAmnesiac()); s=chartPlace(applyRoll(s,rollDice(()=>0)),'Home','region','A rolling hillside.'); return applyRoll(s,rollDice(()=>0));}
describe('functional phonetic naming',()=>{
  it('uses the wisdom and woe roots and the requested phonetic approximations',()=>{
    expect(glosses(passage).map(g=>g[1]).slice(0,2)).toEqual(['wisdom','woe']);
    expect(anglicize('Gilocas')).toBe('galecast'); expect(anglicize('Gliocas')).toBe('galecast'); expect(anglicize('Brón')).toBe('brand');
    expect(placeName(passage,0,0).name).toMatch(/^GalecastBrand /);
  });
  it('pairs phonetic roots with distinct functional word banks',()=>{
    expect(functionalName(passage,'building').name).toMatch(/^GalecastBrand /);
    expect(functionalName(passage,'item').name).toMatch(/^GalecastBrand /);
    expect(personName(passage).role).toMatch(/Scholar|Scribe|Keeper/);
    expect(functionalName(passage,'building').term).not.toBe(functionalName(passage,'item').term);
  });
  it('avoids Bally and silence collapse while retaining terrain-appropriate feature banks',()=>{
    const names=['Wisdom weighs on the shore.','Woe falls beside the brook.','A labyrinth conceals an orchard.'].map(t=>placeName(t,0,0).name);
    expect(new Set(names).size).toBe(3); expect(names.every(n=>!n.startsWith('Bally'))).toBe(true);
    expect(GEOGRAPHICAL_FEATURES.river).toContain('Tributary');expect(GEOGRAPHICAL_FEATURES.mountain).toContain('Glacier Valley');
    expect(placeName('wisdom beside a river',0,0).terrain).toBe('river');
    expect(itemDraft(passage)).toEqual(itemDraft(passage));
  });
});
describe('cited saved inventories',()=>{
  it('creates editable item cards from a real reading and preserves provenance',()=>{
    const initial=setup(), draft=itemDraft(initial.current?.text ?? '');
    const s=createItem(initial,{kind:'character',id:'c1'},'Edited lantern','An etched lantern.',draft.kind,'Lights the camp.');
    expect(s.items?.[0]?.name).toBe('Edited lantern');expect(s.items?.[0]?.use).toBe('Lights the camp.');expect(s.items?.[0]?.citation.cite).toBe(initial.current?.cite);
    expect(s.current).toBeNull();expect(JSON.parse(JSON.stringify(s)).items).toEqual(s.items);
  });
  it('moves one item between character and place inventories and clears equipment without changing its citation',()=>{
    let s=setup();const place=s.places[0];if(!place)throw new Error('Missing place');
    s=createItem(s,{kind:'character',id:'c1'},'Brand Sword','An iron blade.','weapon','Used for attacks.');const item=s.items?.[0];if(!item)throw new Error('Missing item');
    s=toggleEquipment(s,item.id);expect(s.items?.[0]?.equipped).toBe(true);
    s=transferItem(s,item.id,{kind:'place',id:place.id});expect(ownedItems(s,{kind:'character',id:'c1'})).toHaveLength(0);expect(ownedItems(s,{kind:'place',id:place.id})).toHaveLength(1);expect(s.items?.[0]?.equipped).toBe(false);expect(s.items?.[0]?.citation).toEqual(item.citation);
    expect(toggleEquipment(s,item.id)).toBe(s);expect(transferItem(s,item.id,{kind:'character',id:'missing'})).toBe(s);
    s=transferItem(s,item.id,{kind:'character',id:'c1'});expect(s.items).toHaveLength(1);
  });
  it('stores items in resident buildings and leaves old saves unchanged until an item is inscribed',()=>{
    let s=setup();expect(s.items).toBeUndefined();expect(createItem({...s,current:null},{kind:'character',id:'c1'},'X','Y','tool','Z')).toEqual({...s,current:null});
    for(let i=0;i<2;i++)s=chartPlace(applyRoll(s,rollDice(()=>0)),`Hill ${i}`,'region','A hill.');
    s=applyRoll(advanceLivingAtlas(s,20_000),rollDice(()=>0));const b=s.world?.buildings?.[0];if(!b)throw new Error('Missing building');
    s=createItem(s,{kind:'building',id:b.id},'Quill','A reed quill.','tool','Writing.');expect(ownedItems(s,{kind:'building',id:b.id})).toHaveLength(1);
  });
});