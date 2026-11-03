import { describe, expect, it } from 'vitest';
import { placeDialect, placeName } from '../lib/naming';
import { nextInfill, surveyBorder, withinSurvey } from '../lib/atlas';
import { generationText } from '../lib/recursive-reading';
import { hash } from '../lib/library';
import { worldSeedOf } from '../lib/community-text';
import { advanceLivingAtlas, applyRoll, chartPlace, emptyAmnesiac, rollDice, suggestEntry, visitCommunity, writeJournal, type AmnesiacState } from '../lib/amnesiac';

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
    expect(placeName('flame',0,3).name).toMatch(/^FeuTein /);
    expect(placeName('flame',0,6).name).toMatch(/^FeuFueg /);
    expect(placeName('flame',0,9).name).toMatch(/^FuegFeuer /);
    expect(placeName('flame',0,21)).toEqual(placeName('flame',0,15));
  });
});
describe('continuous saved atlas growth', () => {
  it('does not populate before three places or outside an enclosed border', () => {
    let s = emptyAmnesiac();
    for(let i=0;i<2;i++) s = chartPlace(applyRoll(s,rollDice(() => 0)),`Hill ${i}`,'region','A hillside.');
    for(let i=0;i<20;i++) s = inscribed(s);
    s=advanceLivingAtlas(s,100_000);
    expect(s.world).toBeUndefined();
    expect(nextInfill([{id:'a',x:0,y:0,description:''},{id:'b',x:10,y:0,description:''},{id:'c',x:20,y:0,description:''}],[])).toBeNull();
  });
  it('adds terrain every five active seconds, independent of inscriptions and preserving place history', () => {
    let s = frontier(); const original = s.places;
    expect(s.world).toBeUndefined();
    s=advanceLivingAtlas(s,4999); expect(s.world?.infill).toHaveLength(0);
    s=advanceLivingAtlas(s,1); expect(s.world?.infill).toHaveLength(1);
    s = inscribed(s); expect(s.world?.ticks).toBe(1);
    s=advanceLivingAtlas(s,5000); expect(s.world?.infill).toHaveLength(2);
    s=advanceLivingAtlas(s,80_000);
    expect(s.places).toEqual(original);
    const border = surveyBorder(s.places);
    for(const detail of s.world?.infill ?? []) { expect(withinSurvey(detail,border)).toBe(true); expect(detail.rule).toBe('coastal deposition'); }
    expect(JSON.parse(JSON.stringify(s)).world).toEqual(s.world);
  });
  it('creates a cited resident every fifteen active seconds and keeps one hearth until it can individuate', () => {
    let s = frontier();
    s=advanceLivingAtlas(s,14_999);
    expect(s.characters).toHaveLength(0);
    s=advanceLivingAtlas(s,1); expect(s.characters).toHaveLength(1);
    const resident = s.characters[0];
    if(!resident) throw new Error('Missing resident');
    const entry = resident.entries[0];
    if(!entry) throw new Error('Missing name');
    if (!resident.reading) throw new Error('Missing local recursive reading');
    expect(resident.reading.depth).toBe(2);
    const variant = (hash(`${worldSeedOf(s)}:${resident.id}:${entry.citation.cite}`) >>> 0) % 100000;
    expect(entry.value).toBe(suggestEntry(generationText(resident.reading, entry.citation.text),'character',{field:'Name',dialectIndex:0},variant).title);
    expect(entry.citation.cite).toContain('folio');
    s=advanceLivingAtlas(s,30_000);
    expect(s.world?.communities).toHaveLength(1);
    expect(s.world?.communities[0]?.residents).toHaveLength(3);
    s=advanceLivingAtlas(s,15_000);
    // No living married pair or reasonless custom yet, so the newcomer joins the first hearth.
    expect(s.world?.communities).toHaveLength(1);
    expect(s.world?.communities[0]?.residents).toHaveLength(4);
    expect(s.characters).toHaveLength(4);
    expect(s).toEqual(advanceLivingAtlas(frontier(),60_000));
  });
  it('never grows on save reload, turns or invalid elapsed time and preserves an active reading', () => {
    const s=applyRoll(advanceLivingAtlas(frontier(),4500),rollDice(() => 0));
    const restored=JSON.parse(JSON.stringify(s)) as AmnesiacState;
    expect(advanceLivingAtlas(restored,0)).toEqual(s);
    expect(advanceLivingAtlas(s,-1)).toBe(s);
    expect(advanceLivingAtlas(s,Infinity)).toBe(s);
    const grown=advanceLivingAtlas(restored,500);
    expect(grown.world?.infill).toHaveLength(1);
    expect(grown.current).toEqual(s.current);
    expect(grown.rolls).toBe(s.rolls);
    expect(inscribed(s).world).toEqual(s.world);
  });
  it('uses all three atlas places, including buildings, to enclose living territory', () => {
    const s=frontier();
    const grown=advanceLivingAtlas({...s,places:s.places.map(p => ({...p,kind:'building'}))},5000);
    expect(grown.world?.infill).toHaveLength(1);
  });
  it('saves interactions with the resident citation without speeding growth or consuming a reading', () => {
    let s=advanceLivingAtlas(frontier(),15_000);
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