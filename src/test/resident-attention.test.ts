import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard, type Citation } from '@/lib/amnesiac';
import { beginResident, compileResident, selectResident, touchResident, residentNode, recordResident, residentChronicle, backResident, followResidentLead } from '@/lib/resident-attention';
import { horizonIn, stepAttention } from '@/lib/alden-encounter';
import { encodeBook, decodeBook } from '@/lib/book-save';
import { composeOral, type OralReceipt } from '@/lib/oral-atoms';
const citation:Citation={text:'Recorded at the mill',cite:'test:mill',note:'A local record'};
function person(id:string,name:string,trade:string):CharacterCard {return {id,communityId:'village',entries:[{section:'Basics',field:'Name',value:name,points:null,citation,chapter:1},{section:'Basics',field:'Occupation',value:trade,points:null,citation,chapter:1}],kin:{lineage:'Reed',generation:1,sex:'f',bornYear:1,parents:['parent']},life:{drive:'mastery',food:2,morale:2,stores:{grain:2},coins:1,log:[]}};}
function fixture():AmnesiacState {return {...emptyAmnesiac(),characters:[person('miller','Elspeth','Miller'),person('carter','Orm','Carter'),person('parent','Ada','Smith')],world:{ticks:480,infill:[],communities:[{id:'village',name:'Reed village',siteId:'site',residents:['miller','carter','parent'],customs:[],visits:0}],events:[{id:'mill-debt',year:40,tick:468,kind:'dispute',text:'Elspeth owes Orm three bushels for carrying the millstone.',witnesses:['miller','carter'],settlementId:'village',motifs:['power'],citation}]}};}
function compiled(){const s=fixture(),c=s.characters[0];if(!c)throw new Error('Missing miller');const graph=compileResident(s,c);if(!graph)throw new Error('Missing graph');return {s,graph};}
describe('Resident Compiler Acceptance Test',()=>{
  it('compiles 2–3 competing basins from four input families, with unequal opening shares',()=>{const {graph}=compiled();expect(graph.basins.length).toBeGreaterThanOrEqual(2);expect(graph.basins.length).toBeLessThanOrEqual(3);expect(new Set(graph.basins.map(b=>b.share)).size).toBeGreaterThan(1);expect(graph.basins.reduce((sum,b)=>sum+b.share,0)).toBeCloseTo(1);expect(graph.nodes.flatMap(n=>n.sources).every(s=>['ledger','kinship','livelihood','receipt'].includes(s.kind))).toBe(true);});
  it('keeps a meaningful historical tension grounded in its exact ledger event',()=>{const {graph}=compiled();expect(graph.nodes.find(n=>n.id==='event-0')?.tension).toBe(true);expect(graph.nodes.find(n=>n.id==='event-0')?.sources).toContainEqual({kind:'ledger',id:'mill-debt',text:'Elspeth owes Orm three bushels for carrying the millstone.',contact:'direct'});});
  it('has a named external vector to an actual other resident',()=>{const {graph}=compiled();expect(graph.nodes.find(n=>n.externalId==='carter')?.label).toBe('Orm');});
  it('creates a Notebook lead only from actually heard and recorded testimony',()=>{const {s,graph}=compiled();let session=beginResident(graph);session=touchResident(session,'history');session=touchResident(session,'event-0');expect(s.residentNotebook).toBeUndefined();const next=recordResident(s,session);expect(next.residentNotebook?.leads.some(l=>l.targetId==='carter'&&l.targetName==='Orm')).toBe(true);expect(next.residentNotebook?.leads.every(l=>next.residentNotebook?.records.some(r=>r.id===l.sourceId))).toBe(true);expect(recordResident(next,session)).toBe(next);});
  it('creates a Chronicle with exact attributed testimony, never mutating world history',()=>{const {s,graph}=compiled();const session=touchResident(touchResident(beginResident(graph),'history'),'event-0');const next=recordResident(s,session),entry=residentChronicle(next)[0];expect(entry?.status).toBe('Uncorroborated testimony');expect(entry?.source.name).toBe('Elspeth');expect(entry?.source.quote).toContain('Elspeth owes Orm three bushels');expect(next.world).toBe(s.world);expect(next.current).toBe(s.current);expect(next.journal).toBe(s.journal);expect(decodeBook(encodeBook(next)).residentNotebook).toEqual(next.residentNotebook);});
  it('uses the frozen shared attention physics with one-turn sovereignty and exact Back',()=>{const {graph}=compiled();const start=beginResident(graph),frame=start.frames.at(-1);if(!frame)throw new Error('No frame');const next=touchResident(start,'work');expect(next.frames.at(-1)?.attention).toEqual(stepAttention(graph,frame.attention,'work'));expect(residentNode(next).id).toBe('work');expect(horizonIn(graph,next.frames.at(-1)?.attention??frame.attention)).toHaveLength(5);expect(backResident(next).frames).toEqual(start.frames);expect(touchResident(start,'not-discovered')).toBe(start);});
  it('selects a history-rich adult and never invents missing kin, debt or witnesses',()=>{
    const s=fixture(),world=s.world,c=s.characters[0];if(!world||!c)throw new Error('Missing fixture');
    expect(selectResident(s)?.id).toBe('miller');
    const absent:AmnesiacState={...s,characters:s.characters.map(c=>{const {kin,...rest}=c;return rest;}),world:{...world,events:[]}};
    expect(selectResident(absent)).toBeUndefined();
    const unknown=compileResident({...s,world:{...world,events:[{id:'alien',year:40,kind:'death',text:'A stranger died',motifs:[],citation,witnesses:['other']}]}},c);
    expect(unknown?.nodes.some(n=>n.sources.some(s=>s.id==='alien'))).toBe(false);
    expect(compileResident(s,{...c,kin:{lineage:'Reed',generation:1,sex:'f',bornYear:40}})).toBeUndefined();
  });
  it('lets the real named contact produce a different life with the same compiler',()=>{const {s,graph}=compiled();const target=s.characters.find(c=>c.id===graph.nodes.find(n=>n.externalId==='carter')?.externalId);if(!target)throw new Error('Missing target');const other=compileResident(s,target);expect(other?.name).toBe('Orm');expect(other?.trade).toBe('Carter');expect(other?.nodes.some(n=>n.externalId==='miller')).toBe(true);});
  it('carries a recorded lead to the same episode in the other witness’s own graph',()=>{
    const {s,graph}=compiled(),next=recordResident(s,touchResident(touchResident(beginResident(graph),'history'),'event-0'));
    const lead=next.residentNotebook?.leads.find(l=>l.targetId==='carter');if(!lead)throw new Error('Missing lead');
    const followed=followResidentLead(next,lead);if(!followed)throw new Error('Missing contact');
    expect(followed.graph.name).toBe('Orm');expect(residentNode(followed).sources.some(source=>source.id==='mill-debt')).toBe(true);
    expect(followResidentLead({...next,characters:next.characters.map(c=>c.id==='carter'?{...c,diedAt:480}:c)},lead)).toBeUndefined();
  });
  it('retains accepted oral words as inherited contact, never as eyewitness history',()=>{
    const {s,graph}=compiled(),event=s.world?.events?.[0],community=s.world?.communities[0],c=s.characters[0];if(!event||!community||!c)throw new Error('Missing event');
    const geometry=composeOral(event,community);if(!geometry)throw new Error('No geometry');
    const receipt:OralReceipt={id:'heard-one',nodeId:'oral-one',eventId:event.id,fromId:'carter',tick:470,year:40,age:39,words:'Keep the stone; remember the carrier.',geometry,response:[],accepted:true};
    const g=compileResident(s,{...c,oralReceipts:[receipt,{...receipt,id:'rejected',accepted:false}]});
    expect(g?.nodes.find(n=>n.id==='receipt-0')?.sources).toContainEqual({kind:'receipt',id:'heard-one',text:receipt.words,contact:'inherited'});
    expect(g?.nodes.some(n=>n.sources.some(source=>source.id==='rejected'))).toBe(false);
    expect(graph.nodes.some(n=>n.id==='receipt-0')).toBe(false);
  });
});