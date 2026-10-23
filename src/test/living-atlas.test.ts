import { describe, expect, it } from 'vitest';
import { placeDialect, placeName } from '../lib/naming';
import { nextInfill, surveyBorder, withinSurvey } from '../lib/atlas';
import { applyRoll, chartPlace, emptyAmnesiac, rollDice, suggestEntry, visitCommunity, writeJournal, type AmnesiacState } from '../lib/amnesiac';

function inscribed(s: AmnesiacState) { return writeJournal(applyRoll(s,rollDice(() => 0)), 'A reading', 'The traveller pauses beside a river.'); }
function frontier() {
  let s = emptyAmnesiac();
  for (let i=0;i<3;i++) s = chartPlace(applyRoll(s,rollDice(() => 0)),placeName('The sea below the hill.',i,i).name,'region','A terraced hillside above a tidal coast.');
  return s;
}
describe('gradual geographical naming', () => {
  it('keeps the first three discoveries Gaelic', () => {
    expect([0,1,2].map(placeDialect)).toEqual(['Gaelic','Gaelic','Gaelic']);
    expect(placeName('The sun over the hill.',0,0).name).toBe(placeName('The sun over the hill.',0,2).name);
  });
  it('moves through each hybrid for three discoveries then reverses', () => {
    expect(Array.from({length:13},(_,i) => placeDialect(i*3))).toEqual(['Gaelic','French–Gaelic','French–Spanish','Spanish–German','German–Russian','Russian–Japanese','Japanese–Hindi','Russian–Japanese','German–Russian','Spanish–German','French–Spanish','French–Gaelic','Gaelic']);
  });
  it('uses both languages in a hybrid and keeps naming reproducible', () => {
    expect(placeName('flame',0,3).name).toBe('Feutein');
    expect(placeName('flame',0,6).name).toBe('Feufueg');
    expect(placeName('flame',0,9).name).toBe('Fuegfeuer');
    expect(placeName('flame',0,21)).toEqual(placeName('flame',0,15));
  });
});
describe('slow saved atlas growth', () => {
  it('does not populate before three places or outside an enclosed border', () => {
    let s = emptyAmnesiac();
    for(let i=0;i<2;i++) s = chartPlace(applyRoll(s,rollDice(() => 0)),`Hill ${i}`,'region','A hillside.');
    for(let i=0;i<20;i++) s = inscribed(s);
    expect(s.world).toBeUndefined();
    expect(nextInfill([{id:'a',x:0,y:0,description:''},{id:'b',x:10,y:0,description:''},{id:'c',x:20,y:0,description:''}],[])).toBeNull();
  });
  it('adds at most one small detail every two inscriptions and preserves place history', () => {
    let s = frontier(); const original = s.places;
    expect(s.world?.ticks).toBe(1); expect(s.world?.infill).toHaveLength(0);
    s = inscribed(s); expect(s.world?.infill).toHaveLength(1);
    s = inscribed(s); expect(s.world?.infill).toHaveLength(1);
    for(let i=0;i<16;i++) s = inscribed(s);
    expect(s.places).toEqual(original);
    const border = surveyBorder(s.places);
    for(const detail of s.world?.infill ?? []) { expect(withinSurvey(detail,border)).toBe(true); expect(detail.rule).toBe('coastal deposition'); }
    expect(JSON.parse(JSON.stringify(s)).world).toEqual(s.world);
  });
  it('creates one cited resident every six inscriptions and grows a community before founding another', () => {
    let s = frontier();
    for(let i=0;i<4;i++) s=inscribed(s);
    expect(s.characters).toHaveLength(0);
    s=inscribed(s); expect(s.characters).toHaveLength(1);
    const resident = s.characters[0];
    if(!resident) throw new Error('Missing resident');
    const entry = resident.entries[0];
    if(!entry) throw new Error('Missing name');
    expect(entry.value).toBe(suggestEntry(entry.citation.text,'character',{field:'Name'}).title);
    expect(entry.citation.cite).toContain('folio');
    for(let i=0;i<12;i++) s=inscribed(s);
    expect(s.world?.communities).toHaveLength(1);
    expect(s.world?.communities[0]?.residents).toHaveLength(3);
    for(let i=0;i<6;i++) s=inscribed(s);
    expect(s.world?.communities).toHaveLength(2);
    expect(s.characters).toHaveLength(4);
    expect(s).toEqual(Array.from({length:23}).reduce<AmnesiacState>(state => inscribed(state),frontier()));
  });
  it('saves interactions with the resident citation without speeding growth or consuming a reading', () => {
    let s=frontier(); for(let i=0;i<5;i++) s=inscribed(s);
    const community = s.world?.communities[0], resident = s.characters[0];
    if(!community || !resident) throw new Error('Missing community');
    s=applyRoll(s,rollDice(() => 0));
    const visited = visitCommunity(s,community.id,resident.id,'work');
    expect(visited.world?.ticks).toBe(s.world?.ticks);
    expect(visited.current).toEqual(s.current);
    expect(visited.world?.communities[0]?.visits).toBe(1);
    expect(visited.journal.at(-1)?.citation?.cite).toBe(resident.entries[0]?.citation.cite);
    expect(visitCommunity(s,community.id,'missing','greeting')).toBe(s);
  });
});