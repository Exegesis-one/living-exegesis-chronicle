import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type Community, type CharacterCard } from '@/lib/amnesiac';
import { ensureKnowledge, ancestryOf, adoptedReplicators, type ApparatusReplicator } from '@/lib/replicators';
import { functionalProfile, activeApparatusEffects } from '@/lib/functional-niches';
import { proposeApparatus, growApparatusEpoch, integrateApparatus, growApparatusPulse, dependenciesAvailable } from '@/lib/civilization-metabolism';
import { mutateReplicator, transmit } from '@/lib/transmission';
import { compressBook, decodeBook } from '@/lib/book-save';
import { buildCompendiumEntry } from '@/lib/compendium';
import { FUNCTIONAL_NICHES, SENSORY_MEDIA } from '@/lib/apparatus-types';

const citation = { text: 'We record what the hands have tested.', cite: 'folio 1 ¶1 s.1', note: 'Known work' };
function fixture(custom = 'Keep the ancestor names and genealogy in memory', terrain: 'marsh' | 'mountain' | 'plain' = 'plain', tick = 24): AmnesiacState {
  const people: CharacterCard[] = ['A','B','C','D'].map(id=>({ id, communityId:'g', entries:[{section:'Basics',field:'Name',value:id,points:null,citation,chapter:1},{section:'Basics',field:'Occupation',value:'Smith',points:null,citation,chapter:1}], capacities:{cunning:2,plasticity:2}, life:{drive:'mastery',food:4,morale:3,stores:{stone:50,timber:50,clay:50,herbs:50,fleece:50},log:[]} }));
  const s: AmnesiacState={...emptyAmnesiac(), characters:people, world:{ticks:tick, infill:[{id:'site',name:'Home',x:20,y:20,terrain,description:'Reed wood stone clay herb pasture',citation,chapter:1,anchors:[],rule:'infill'}],communities:[{id:'g',name:'Commons',siteId:'site',residents:people.map(c=>c.id),customs:[{text:custom,citation}],visits:0}],buildings:[],events:[]}};
  // Initialize forms in the past: the epoch must not claim a just-created craft ancestor.
  if (!s.world) throw new Error('Missing world');
  const initial = ensureKnowledge({...s,world:{...s.world,ticks:0}});
  if (!initial.world) throw new Error('Missing knowledge');
  const ritual = initial.world.knowledge?.nodes.find(n=>n.domain==='ritual');
  return {...initial,world:{...initial.world,ticks},characters:initial.characters.map(c=>ritual?{...c,cultural:{...c.cultural,positions:{...c.cultural?.positions,[ritual.id]:{attention:1,adoption:1,rejection:0,tick:0}}}}:c)};
}
function group(s:AmnesiacState):Community { const g=s.world?.communities[0];if(!g)throw new Error('Missing community');return g; }
function apparatus(s:AmnesiacState):ApparatusReplicator {const n=s.world?.knowledge?.nodes.find((n):n is ApparatusReplicator=>n.domain==='apparatus');if(!n)throw new Error('No apparatus');return n;}
function at(s:AmnesiacState,ticks:number):AmnesiacState {if(!s.world)throw new Error('No world');return {...s,world:{...s.world,ticks}};}
function installed() {
  let s=growApparatusEpoch(fixture());const n=apparatus(s);if(!s.world)throw new Error('No world');
  s={...s,world:{...s.world,buildings:[{id:'house',communityId:'g',builderId:n.contributorId,name:'Instrument house',kind:'workshop',use:n.payload.building,description:n.payload.detail,citation,x:20,y:20,progress:100,startedTick:25,completedTick:30,chapter:1}]}};
  return integrateApparatus(at(s,36));
}
describe('cultural niche construction benchmarks',()=>{
  const cases = [
    ['Fog Marshes','Keep scent signals and fragrant messages in the fog','marsh','Communication','scent'],
    ['Stone Ridge','Watch birds above the horizon and sky','mountain','Observation','aerial'],
    ['Ancestor Culture','Keep ancestor genealogy names and memory','plain','Memory','inscription'],
    ['River Omens','Watch river omens and currents for hidden signs','marsh','Observation','water'],
    ['Accounting Culture','Count ledger accounts by weight and measure','plain','Measurement','inscription'],
  ] as const;
  for(const [name,custom,terrain,niche,medium] of cases) it(`${name} pays attention to ${niche} through ${medium}`,()=>{
    for(const tick of [24,48,72]) {
      const s=fixture(custom,terrain,tick),p=functionalProfile(s,group(s));
      expect([...FUNCTIONAL_NICHES].sort((a,b)=>p.pressures[b]-p.pressures[a])[0]).toBe(niche);
      expect([...SENSORY_MEDIA].sort((a,b)=>p.media[b]-p.media[a])[0]).toBe(medium);
      const t=proposeApparatus(s,group(s),tick);expect(t?.apparatus?.niche).toBe(niche);expect(t?.apparatus?.medium).toBe(medium);
    }
  });
  it('same environment and stock produce different problems when held customs change',()=>{
    const a=fixture('Keep ancestor genealogy names and memory'),b=fixture('Count ledger accounts by weight and measure');
    expect(proposeApparatus(a,group(a),24)?.apparatus?.niche).toBe('Memory');expect(proposeApparatus(b,group(b),24)?.apparatus?.niche).toBe('Measurement');
  });
});
describe('ordered civilization metabolism',()=>{
  it('registers every new design with craft and cultural parents and a witnessed invention',()=>{
    const s=growApparatusEpoch(fixture()),n=apparatus(s);
    expect(n.parentIds).toHaveLength(2);expect(ancestryOf(s,n).some(p=>p.domain==='technique')).toBe(true);expect(ancestryOf(s,n).some(p=>p.domain==='ritual')).toBe(true);
    expect(n.origin.kind).toBe('event');expect(s.world?.events?.find(e=>e.id===`invention-${group(s).techs?.[0]?.id}`)?.witnesses).toEqual(['A']);
  });
  it('knowing a design does not operate it or conjure stock',()=>{
    const input=fixture(),s=growApparatusEpoch(input);
    expect(s.characters.map(c=>c.life?.stores)).toEqual(input.characters.map(c=>c.life?.stores));expect(activeApparatusEffects(s,group(s)).retention).toBe(0);expect(group(s).apparatuses).toBeUndefined();
  });
  it('installation consumes two units and waits for a later material pulse',()=>{
    const s=installed(),n=apparatus(s),c=s.characters.find(c=>c.id===n.contributorId);
    expect(group(s).apparatuses?.[0]?.operations).toBe(0);expect(c?.life?.stores[n.payload.material]).toBe(48);expect(activeApparatusEffects(s,group(s)).retention).toBe(0);
    const worked=growApparatusPulse(at(s,38));expect(group(worked).apparatuses?.[0]?.operations).toBe(1);expect(worked.characters.find(c=>c.id===n.contributorId)?.life?.stores[n.payload.material]).toBe(47);
    expect(activeApparatusEffects(worked,group(worked)).retention).toBe(0);expect(activeApparatusEffects(at(worked,39),group(worked)).retention).toBeGreaterThan(0);
  });
  it('established operation damps its niche while adoption redirects attention',()=>{
    const s=installed(),n=apparatus(s),worked=at(growApparatusPulse(at(s,38)),39);
    expect(functionalProfile(worked,group(worked)).pressures[n.payload.niche]).toBeLessThan(functionalProfile(at(s,39),group(s)).pressures[n.payload.niche]);
    const noDesign={...worked,characters:worked.characters.map(c=>({...c,cultural:{...c.cultural,positions:Object.fromEntries(Object.entries(c.cultural?.positions??{}).filter(([id])=>id!==n.id))}}))};
    expect(functionalProfile(worked,group(worked)).media[n.payload.medium]).toBeGreaterThan(functionalProfile(noDesign,group(noDesign)).media[n.payload.medium]);
  });
  it('missing stock stops operation and produces no event',()=>{
    const s=installed(),n=apparatus(s),starved=at({...s,characters:s.characters.map(c=>({...c,life:{...life(c),stores:{}}}))},38);
    const next=growApparatusPulse(starved);expect(group(next).apparatuses?.[0]?.operations).toBe(0);expect(next.world?.events).toEqual(starved.world?.events);
  });
  it('all three cadences are idempotent and persist across save/reload',()=>{
    const epoch=growApparatusEpoch(fixture());expect(growApparatusEpoch(epoch)).toEqual(epoch);
    const s=installed();expect(integrateApparatus(s)).toEqual(s);const pulse=growApparatusPulse(at(s,38));expect(growApparatusPulse(pulse)).toEqual(pulse);
    const loaded=decodeBook(compressBook(pulse));expect(group(loaded).apparatuses).toEqual(group(pulse).apparatuses);expect(loaded.world?.knowledge?.nodes).toEqual(pulse.world?.knowledge?.nodes);
  });
  it('mutation retains dependencies and transforms without building anything',()=>{
    const s=growApparatusEpoch(fixture()),n=apparatus(s),c=s.characters[1];if(!c)throw new Error('No listener');
    const m=mutateReplicator(n,c,28,s);if(m.domain!=='apparatus')throw new Error('Wrong domain');
    expect(m.parentIds).toEqual([n.id]);expect(m.payload.dependencies).toEqual(n.payload.dependencies);expect(m.payload.worldTransform).toEqual(n.payload.worldTransform);expect(m.payload.efficacy).not.toBe(n.payload.efficacy);
    const copied=transmit(s,s.characters[0]??c,c,{...n,fidelity:1},{sourceId:n.contributorId,strength:0.8,channels:['craft'],prestige:0.5,envy:0,notoriety:0},28);
    expect(adoptedReplicators(copied,copied.characters[1]??c).some(m=>m.id===n.id)).toBe(true);expect(group(copied).apparatuses).toBeUndefined();
  });
  it('a borrowed design requires its craft family before it can operate',()=>{
    const s=growApparatusEpoch(fixture()),n=apparatus(s),c=s.characters[0];if(!c)throw new Error('No person');
    expect(dependenciesAvailable(s,c,n)).toBe(true);expect(dependenciesAvailable(s,{...c,cultural:{positions:{}}},n)).toBe(false);
  });
  it('legacy technologies survive without fabricated installations or rewritten history',()=>{
    const input=fixture(),g=group(input);if(!input.world)throw new Error('No world');
    const old={id:'old-tech',name:'Old kiln',building:'kiln',detail:'old hearth',material:'clay' as const,substance:'clay',depth:1,inventorId:'A',tick:1};
    const s={...input,world:{...input.world,communities:[{...g,techs:[old]}]}};const next=growApparatusEpoch(s);
    expect(group(next).techs?.[0]).toEqual(old);expect(group(next).apparatuses).toBeUndefined();expect(next.world?.events?.some(e=>e.id==='invention-old-tech')).toBe(false);
  });
  it('subjective articles expose real apparatus ancestry without calling it mythic proof',()=>{
    const s=installed(),n=apparatus(s),c=s.characters.find(c=>c.id===n.contributorId);if(!c)throw new Error('No observer');const e=buildCompendiumEntry(s,c,n.id,n.payload.name);
    expect(e.layers.some(l=>l.basisId===`installation:${n.id}`)).toBe(true);expect(e.layers.some(l=>n.parentIds.includes(l.basisId))).toBe(true);
  });
});
function life(c:CharacterCard) {return c.life??{drive:'mastery' as const,food:3,morale:3,stores:{},log:[]};}