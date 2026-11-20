import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { migrateWorld } from '../lib/world-migrate';
import type { NativeCivilization } from '../lib/native-civilization';
import { bodyPlanOf, personBodyPlanOf } from '../lib/native-bodyplan';
import { phenotypeOf } from '../lib/organism-phenotype';
import { looksOf } from '../lib/native-appearance';
import { inheritGenome, LOCI } from '../lib/native-temperament';

function load(seed: number) {
  const w = migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString()));
  if (!w) throw new Error('Missing saved world');
  const p = w.people.find(p => p.genes && p.diedAt === undefined);
  if (!p?.genes) throw new Error('Missing resident birth genome');
  return { w, p };
}

describe('actual evolutionary and personal phenotype bridge', () => {
  it('takes mouth, limb/eye counts and surface from the resident’s own evolved lineage', () => {
    const { w, p } = load(19), plan = bodyPlanOf(w, p.ancestorId), ph = phenotypeOf(w, p.ancestorId);
    if (!plan || !ph) throw new Error('Missing ancestral phenotype');
    expect(plan.phenotype).toBe(ph);
    expect(plan.limbs).toBe(ph.limbs);
    expect(plan.eyes).toBe(ph.eyes);
    expect(plan.form?.cover).toBe(ph.s.surface);
    expect(plan.mouth).toBe(({ jaws: 'jaw', probe: 'proboscis', filter: 'filter', beak: 'beak' } as Record<string, string>)[ph.s.organ]);
  });
  it('reads birth genes without mutating existing genetic or historical records', () => {
    const { w, p } = load(19), before = JSON.stringify({ genes: p.genes, parents: p.parentIds, records: w.records, nodes: w.descent.radiation.nodes });
    const plan = personBodyPlanOf(w, p);
    expect(plan?.phenotype?.id).toBe(p.ancestorId);
    expect(JSON.stringify({ genes: p.genes, parents: p.parentIds, records: w.records, nodes: w.descent.radiation.nodes })).toBe(before);
  });
  it('keeps identical inherited genomes anatomically identical despite different names, sites or moods', () => {
    const { w, p } = load(19);
    const clone = { ...p, id: 'clone-copy', name: 'Different name', siteId: 'elsewhere', plastic: LOCI.map(() => .3), genes: [...(p.genes ?? [])] };
    const a = personBodyPlanOf(w, p), b = personBodyPlanOf(w, clone);
    expect(b?.phenotype).toEqual(a?.phenotype);
    expect(b?.form).toEqual(a?.form);
    const looks = looksOf({ ...w, people: [p, clone] }, { w: 1, temp: [.1], sites: [] });
    expect(looks.get(clone.id)).toEqual(looks.get(p.id));
  });
  it('expresses a real segregating birth locus in cranial proportions, not another cosmetic draw', () => {
    const { w, p } = load(19), genes = [...(p.genes ?? [])], index = LOCI.indexOf('sensing');
    genes[index] = genes[index] === 0 ? 1 : 0;
    const changed = personBodyPlanOf(w, { ...p, genes });
    expect(changed?.form?.headWidth).not.toBe(personBodyPlanOf(w, p)?.form?.headWidth);
  });
  it('uses the actual recombined child genome rather than the average of parental looks', () => {
    const { w, p } = load(19), other = { ...p, id: 'other-parent', genes: LOCI.map(() => .15) };
    const birth = inheritGenome(w, [p, other], 'phenotype-child');
    const child = { ...p, id: 'phenotype-child', parentIds: [p.id, other.id], genes: birth.genes };
    const look = looksOf({ ...w, people: [p, other, child] }, { w: 1, temp: [.5], sites: [] }).get(child.id);
    expect(look?.stature).toBe(birth.genes[LOCI.indexOf('size')]);
    expect(look?.girth).toBe(birth.genes[LOCI.indexOf('cohesion')]);
    expect(look?.reach).toBe(birth.genes[LOCI.indexOf('mobility')]);
  });
  it('does not fabricate a personal genome for a legacy resident without one', () => {
    const { w, p } = load(19), legacy = { ...p }; delete legacy.genes;
    expect(personBodyPlanOf(w, legacy)).toBe(bodyPlanOf(w, p.ancestorId));
    expect(legacy.genes).toBeUndefined();
  });
  it('retains genuinely different first cells and phenotypes in saved worlds 35 and 26', () => {
    const a = load(35), b = load(26);
    expect(a.w.descent.origin.ancestor?.genes?.length).toBe(700);
    expect(b.w.descent.origin.ancestor?.genes?.length).toBe(30);
    const pa = bodyPlanOf(a.w, a.p.ancestorId)?.phenotype, pb = bodyPlanOf(b.w, b.p.ancestorId)?.phenotype;
    expect(pa?.s).not.toEqual(pb?.s);
    expect(pa?.id).toBe(a.p.ancestorId);
    expect(pb?.id).toBe(b.p.ancestorId);
  });
});