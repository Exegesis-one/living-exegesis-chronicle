import { expect, it } from 'vitest';
import { nativePortraitOf } from './native-portrait';
import type { NativeCivilization, NativePerson } from './native-civilization';
const world = {descent:{seed:23,radiation:{nodes:[]}}} as unknown as NativeCivilization;
const person: NativePerson = {id:'one',name:'One',ancestorId:'ancestor',siteId:'site',nameParents:[],originEpisodeId:'origin',known:{},stories:[],games:[],genes:Array(10).fill(.4)};
it('projects saved size and manipulation into different bodies without changing history',()=>{
  const other={...person,id:'two',genes:Array(10).fill(.9)};
  const before=JSON.stringify(person), a=nativePortraitOf(world,person), b=nativePortraitOf(world,other);
  expect(b.stature).toBeGreaterThan(a.stature); expect(b.reach).toBeGreaterThan(a.reach);
  expect(JSON.stringify(person)).toBe(before); expect(nativePortraitOf(world,person)).toEqual(a);
});
it('never adds a carried tool without learned tool holdings',()=>{
  expect(nativePortraitOf(world,person).attire.carried).toBe('none');
  expect(nativePortraitOf(world,{...person,known:{'tool:1':{form:['a'],receiptId:'actual-contact'}}}).attire.carried).toBe('probe');
});