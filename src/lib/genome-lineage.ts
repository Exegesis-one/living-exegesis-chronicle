// A genome for each ecological lineage, so that what evolves is genes and traits are what they add up to.
// The first cell's metabolism and boundary give the ancestral genes (one per trait family). Every
// change that radiateClades used to apply to a trait is now realised as an event on genes:
//  - tune: a gene's weight shifts (a point change);
//  - duplicate: a copy of a gene adds dosage (gene duplication, Ohno 1970);
//  - loss: the weakest gene of a family is dropped (reductive evolution);
//  - transfer: a gene of that family is taken from another standing lineage (horizontal transfer,
//    likelier where the IAS inheritance channel copies poorly);
//  - capture: a lineage short of makers takes a partner's whole maker module (endosymbiosis, the
//    route by which a eukaryote host gains a plastid; Margulis 1967, Lane & Martin 2010), likelier
//    where the first cell's host-partner coupling was strong.
// A trait is the clamped sum of its family's gene weights. Plant-like and animal-like lineages are
// therefore the ones whose genomes carry maker genes, or uptake and motility genes: functions, not
// Earth taxa, and not named anywhere. The event mix and rates are engine posits.
import type { EcologicalNode, Gene, GenomeEvent, OrganismTraits } from './descent-types';

type Family = keyof OrganismTraits;
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

export const express = (genes: readonly Gene[], keys: readonly Family[]): OrganismTraits =>
  Object.fromEntries(keys.map(k => [k, clamp(genes.filter(g => g.family === k).reduce((a, g) => a + g.w, 0))])) as unknown as OrganismTraits;
/** One gene per trait family, or, where the first compartmentalized cell carried genes of that family, those genes sharing the trait's weight. */
export const ancestralGenome = (root: OrganismTraits, from: readonly { id: string; family?: Family }[] = []): Gene[] => (Object.keys(root) as Family[]).flatMap(k => {
  const kin = from.filter(g => g.family === k);
  return kin.length ? kin.map((g, i) => ({ id: `g:${k}:${i}`, family: k, w: root[k] / kin.length, origin: `cell:${g.id}` })) : [{ id: `g:${k}:0`, family: k, w: root[k], origin: 'ancestral' }];
});
export const familyOf = (genes: readonly Gene[], f: Family) => genes.filter(g => g.family === f);

export interface Mutation { genes: Gene[]; event: GenomeEvent }
/** Realise a requested change `delta` of family `key` as one event on genes. `u` and `pick` are draws from a dedicated stream. */
export function mutateGenome(parent: EcologicalNode, key: Family, delta: number, gen: number, u: () => number, standing: readonly EcologicalNode[], rates: { transfer: number }): Mutation {
  const genes = (parent.genome ?? []).map(g => ({ ...g })), fam = genes.filter(g => g.family === key), roll = u();
  const tuned = (note: string): Mutation => {
    const g = fam[Math.floor(u() * fam.length)] ?? (genes[genes.push({ id: `g:${key}:${genes.length}`, family: key, w: 0, origin: `new@${gen}` }) - 1]!);
    g.w = clamp(g.w + delta, -0.3, 1);
    return { genes, event: { kind: 'tune', family: key, gen, delta, note } };
  };
  if (roll < 0.08 && delta > 0 && fam.length) {
    const src = fam[Math.floor(u() * fam.length)]!;
    genes.push({ id: `g:${key}:${genes.length}`, family: key, w: delta, origin: `dup:${src.id}` });
    return { genes, event: { kind: 'duplicate', family: key, gen, delta, note: `a copy of ${src.id} adds dosage` } };
  }
  if (roll < 0.16 && delta < 0 && fam.length > 1) {
    const weakest = fam.reduce((a, b) => (b.w < a.w ? b : a)), at = genes.indexOf(weakest);
    genes.splice(at, 1);
    return { genes, event: { kind: 'loss', family: key, gen, delta: -weakest.w, note: `${weakest.id} lost` } };
  }
  if (roll < 0.16 + rates.transfer && delta > 0) {
    const donors = standing.filter(n => n.id !== parent.id && n.niche !== 'virus' && (n.genome ?? []).some(g => g.family === key && g.w > 0.05));
    const donor = donors[Math.floor(u() * donors.length)];
    if (donor) {
      const src = donor.genome!.filter(g => g.family === key).sort((a, b) => b.w - a.w)[0]!;
      genes.push({ id: `g:${key}:${genes.length}`, family: key, w: Math.min(src.w, Math.max(delta, 0.12)), origin: `transfer:${donor.id}` });
      return { genes, event: { kind: 'transfer', family: key, gen, delta: Math.min(src.w, Math.max(delta, 0.12)), from: donor.id, note: `took ${src.id} from ${donor.id}` } };
    }
  }
  return tuned('point change');
}
/** Endosymbiosis: a lineage with little maker genome takes a standing maker's module whole. */
export function capture(parent: EcologicalNode, gen: number, standing: readonly EcologicalNode[], u: () => number, coupling: number): Mutation | undefined {
  if (parent.niche === 'virus' || express(parent.genome ?? [], ['harvest']).harvest > 0.2) return;
  const partners = standing.filter(n => n.niche === 'harvester' && n.id !== parent.id && express(n.genome ?? [], ['harvest']).harvest >= 0.35);
  if (!partners.length || u() > 0.012 * (0.4 + coupling)) return;
  const partner = partners[Math.floor(u() * partners.length)]!, module = familyOf(partner.genome ?? [], 'harvest');
  const genes = (parent.genome ?? []).map(g => ({ ...g })), added = module.map((g, i) => ({ id: `g:harvest:${genes.length + i}`, family: 'harvest' as const, w: g.w * 0.9, origin: `capture:${partner.id}` }));
  genes.push(...added);
  return { genes, event: { kind: 'capture', family: 'harvest', gen, delta: added.reduce((a, g) => a + g.w, 0), from: partner.id, note: `took in the maker module of ${partner.id}` } };
}
