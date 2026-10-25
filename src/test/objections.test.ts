import {describe,expect,it} from 'vitest';
import {beginAmnesiac, type AmnesiacState} from '../lib/amnesiac';
import {objectionGrounds,relevantEvents} from '../lib/objections';
import {openDispute,resolveDispute} from '../lib/dispute';
import {groundsFor,councilRound,openCouncil} from '../lib/council';
import {ledgerOf} from '../lib/events';

function fixture() {
  let s=beginAmnesiac(()=>0.42,36);
  const c=s.characters.find(c=>c.communityId),world=s.world;
  if(!c || !world || !c.communityId)throw new Error('No resident');
  const other=s.characters.find(o=>o.communityId===c.communityId && o.id!==c.id);
  if(!other)throw new Error('No neighbour');
  const citation=c.entries[0]?.citation;if(!citation)throw new Error('No citation');
  const question={id:'salvage-test',askerId:c.id,targetId:other.id,targetResidentId:other.id,targetKind:'resident' as const,text:'Does salvage belong to the finder or the drowned?',claimFragment:'salvage',motifs:['faith' as const],citation,createdTick:36};
  s={...s,world:{...world,events:[
    {id:'irrelevant',year:2,kind:'omen',text:'A bird appeared on the meeting stone',motifs:['water'],citation},
    {id:'wreck-test',year:3,kind:'wreck',text:'A wreck came ashore; the crew recovered timber and the drowned sailor’s kin claimed it',motifs:['faith'],citation,settlementId:c.communityId,witnesses:[other.id]},
  ]},characters:s.characters.map(x=>x.id===c.id ? {...x,questions:[question]}:x)};
  return {s,c,other,question};
}
describe('concern-led historical objections',()=>{
  it('retrieves relevant events by their meaning, not arbitrary passage motifs',()=>{
    const {s,other,question}=fixture();
    expect(relevantEvents(s,other,question.text).map(e=>e.id)).toEqual(['wreck-test']);
    const grounds=objectionGrounds(s,other,question.text);
    expect(grounds.find(g=>g.eventId)?.citation).toEqual(s.world?.events?.[1]?.citation);
    expect(grounds.some(g=>g.eventId==='irrelevant')).toBe(false);
  });
  it('uses the same evidence planner for opening interjections and council turns',()=>{
    const {s,c,question}=fixture(),d=openDispute(s,c.id,question.id);
    if(!d)throw new Error('No dispute');
    expect(d.evidence?.[0]?.eventId).toBe('wreck-test');
    const speaker=s.characters.find(x=>x.id===d.interjectorId);if(!speaker)throw new Error('No speaker');
    expect(groundsFor(s,speaker,d).some(g=>g.eventId==='wreck-test')).toBe(true);
    const round=councilRound(s,d,openCouncil(d),'inspect');
    expect(round.log.some(l=>l.eventId==='wreck-test' && l.citation)).toBe(true);
    const next=councilRound(s,d,round,'inspect');
    expect(next.log.find(l=>l.speakerId===speaker.id && l.round===2)?.grounds).not.toBe(round.log.find(l=>l.speakerId===speaker.id && l.round===1)?.grounds);
  });
  it('does not invent a historical match when no relevant episode exists',()=>{
    const {s,other}=fixture();const world=s.world;if(!world)throw new Error('No world');
    const empty:AmnesiacState={...s,world:{...world,events:[]}};
    expect(objectionGrounds(empty,other,'Which account should be copied?').every(g=>!g.eventId)).toBe(true);
  });
  it('a fish sale is not evidence for a boat safety dispute',()=>{
    const {s,other}=fixture(),world=s.world;if(!world)throw new Error('No world');
    const citation=other.entries[0]?.citation;if(!citation)throw new Error('No citation');
    const next={...s,world:{...world,events:[{id:'fish-sale',year:3,kind:'trade' as const,text:'A neighbour sold smoked fish for a bowl',motifs:[],citation}]}};
    expect(relevantEvents(next,other,'Who decides when the boats may not go out?')).toHaveLength(0);
    expect(relevantEvents(next,other,'Must the first fish catch be shared or sold?').map(e=>e.id)).toEqual(['fish-sale']);
  });
  it('rulings append live episodes once and become retrievable future evidence',()=>{
    const {s,c,question}=fixture(),d=openDispute(s,c.id,question.id);if(!d)throw new Error('No dispute');
    const once=resolveDispute(s,d,'asker').state;
    expect(ledgerOf(once).some(e=>e.kind==='ruling' && e.witnesses?.includes(c.id))).toBe(true);
    expect(resolveDispute(once,d,'asker').state).toBe(once);
  });
});