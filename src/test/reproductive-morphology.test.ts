import '../lib/sapient-body';
import { describe, expect, it } from 'vitest';
import { buildEvolutionaryWorld } from '../lib/evolutionary-world';
import { foundNativeCivilization, type NativePerson } from '../lib/native-civilization';
import { reproductiveMorphology, courtshipReception, reproductiveEstablishment } from '../lib/reproductive-morphology';
import { nativePortraitOf } from '../lib/native-portrait';
import { kinStep, weatherOf, richness } from '../lib/native-kinship';

const base = foundNativeCivilization(buildEvolutionaryWorld({ worldSeed: 23 } as never, true));
const person = (id: string, sex: NativePerson['sex'] = 'female'): NativePerson => ({ id, sex, name:id, nameParents:[], ancestorId:base.descent.body?.ancestorId ?? '', originEpisodeId:'origin', siteId:base.sites[0]?.id ?? '', known:{},stories:[],games:[],genes:Array(10).fill(.8),plastic:Array(10).fill(0),health:1,store:10,mood:1 });
const world = () => structuredClone(base);

describe('reproductive morphology and selection', () => {
  it('does not manufacture reproductive ancestry in older incomplete saves', () => {
    const w = world(); w.descent.reproduction = undefined;
    expect(reproductiveMorphology(w, person('one'))).toBeNull();
    expect(courtshipReception(w,person('a'),person('b'))).toBe(0);
    expect(reproductiveEstablishment(w,[person('a')])).toBe(1);
  });
  it('clones have bud structures but neither courtship benefit nor display cost', () => {
    const m = reproductiveMorphology(base, person('clone','clone'));
    expect(m?.care).toBe('bud seam'); expect(m?.display).toBe(0); expect(m?.cost).toBe(0);
    expect(courtshipReception(base,person('a'),person('clone','clone'))).toBe(0);
  });
  it('never uses sound when thin gas and sparse vapor cannot carry it', () => {
    const w = world(); w.descent.pav.fluidDensity='thin-gaseous';w.descent.pav.fluidMedium='vapor-sparse';
    const b=w.descent.body; if(!b) throw new Error('Expected descended body');
    b.channels=['voice','touch'];
    expect(reproductiveMorphology(w,person('a'))?.channel).toBe('touch');
  });
  it('dark worlds without recorded dark sight cannot support visual courtship', () => {
    const w=world();w.descent.pav.energyFlux='low-geothermal';
    const b=w.descent.body;if(!b) throw new Error('Expected descended body');
    b.darkSight=false;b.channels=['sign','touch'];
    expect(reproductiveMorphology(w,person('a'))?.channel).toBe('touch');
  });
  it('display strength costs more in low-energy worlds, rather than being a free bonus', () => {
    const a=world(),b=world();a.descent.pav.energyFlux='steady-thermal';b.descent.pav.energyFlux='low-geothermal';
    expect(reproductiveMorphology(b,person('a'))?.cost).toBeGreaterThan(reproductiveMorphology(a,person('a'))?.cost ?? 0);
  });
  it('poor health discounts attraction, and receiver variation changes the result', () => {
    const receiver=person('a'), sender=person('b','male');
    expect(courtshipReception(base,receiver,sender)).toBeGreaterThan(courtshipReception(base,receiver,{...sender,health:.1}));
    expect(courtshipReception(base,receiver,sender)).not.toBe(courtshipReception(base,{...receiver,genes:Array(10).fill(.1)},sender));
  });
  it('investment improves establishment while larger displays reduce it', () => {
    const a=person('a'),b=person('b'); b.genes=[.8,.8,.8,.8,1,.8,.8,.8,1,.8];
    expect(reproductiveEstablishment(base,[b])).toBeGreaterThan(reproductiveEstablishment(base,[a]));
    const c={...a,genes:[.8,.8,.8,1,.8,1,.8,.8,.8,.8]};
    expect(reproductiveEstablishment(base,[c])).toBeLessThan(reproductiveEstablishment(base,[a]));
  });
  it('portraits project different reproductive roles without editing stored traits or ancestry', () => {
    const w=world(),p=person('a'); const before=JSON.stringify(w);
    const a=nativePortraitOf(w,p),b=nativePortraitOf(w,{...p,sex:'clone'});
    expect(a.reproduction?.care).not.toBe(b.reproduction?.care);
    expect(a.parts.some(q=>q.name.startsWith(a.reproduction?.organ ?? 'missing'))).toBe(true);
    expect(JSON.stringify(w)).toBe(before);
    expect(nativePortraitOf(w,p)).toEqual(a);
  });
  it('a real kinship birth records selection and transmits parental somatic loci with bounded copy error', () => {
    const w=world(),site=[...w.sites].sort((a,b)=>richness(w,b.id)-richness(w,a.id))[0];
    const body=w.descent.body,signals=w.descent.signals;
    if(!site||!body||!signals) throw new Error('Expected populated native descent');
    const a={...person('mother'),siteId:site.id},b={...person('father','male'),siteId:site.id};
    w.people=[a,b]; w.affinity={'mother>father':10,'father>mother':10};w.bonds=[{a:a.id,b:b.id,tick:0,siteId:site.id}];
    let day=1;while(day<1000&&weatherOf(w,site.id,day)<.1)day++;
    w.ticks=day*2;
    let draws=0;
    kinStep(w,{worldSeed:w.descent.seed,body,channels:body.channels,dense:w.descent.pav.fluidDensity!=='thin-gaseous',base:signals.best},a.id,b.id,{id:'selection-contact',tick:w.ticks,actor:a.id,listener:b.id,referent:'body:derived',gameId:'game',parentIds:[],form:[],received:[],success:true,effort:0,response:'coordinate',outcome:1},()=>++draws<=6?.9:.001);
    const child=w.people.find(p=>p.bornAt===w.ticks);
    expect(child?.parentIds).toEqual(['mother','father']);
    const record=w.records.find(r=>r.id===child?.id);
    expect(record?.values.establishment).toBeGreaterThan(0);
    expect(Object.keys(record?.values ?? {}).filter(k=>k.startsWith('locus'))).toHaveLength(10);
    child?.genes?.forEach((g,i)=>expect(Math.abs(g-(a.genes[i] ?? 0))).toBeLessThanOrEqual(.120001));
  });
});