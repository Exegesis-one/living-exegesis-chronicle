import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { combineMaterials, injectArtifact } from '@/lib/crafting-engine';
import { nativeConcepts } from '@/lib/native-civilization';
import { glossText, deriveGlossProfile } from '@/lib/native-gloss';

const path = '/tmp/browser/ontology/world.json';
describe('crafting', () => {
  it.skipIf(!existsSync(path))('offers 2-3 options and injects a word known at the site', () => {
    const w = JSON.parse(readFileSync(path, 'utf8'));
    const maker = w.people[0];
    const mats = [...nativeConcepts(w).values()].filter(c => ['organism', 'remains', 'ground', 'tool'].includes(c.kind) && c.siteIds.includes(maker.siteId));
    let best: ReturnType<typeof combineMaterials> | null = null;
    for (let i = 0; i < mats.length && !(best && best.candidates.length >= 2); i++) for (let j = i + 1; j < mats.length; j++) { const r = combineMaterials(w, [mats[i]!.id, mats[j]!.id]); if (r.candidates.length >= 2) { best = r; break; } }
    expect(best?.candidates.length).toBeGreaterThanOrEqual(2);
    expect(new Set(best!.candidates.map(c => c.role)).size).toBe(best!.candidates.length);
    const next = injectArtifact(w, maker.id, best!.candidates[0]!);
    const id = next.artifacts![0]!.id;
    expect(next.descent.lexicon.some((l: { referent: string }) => l.referent === id)).toBe(true);
    expect(next.people.filter((p: any) => p.siteId === maker.siteId).every((p: any) => p.known[id])).toBe(true);
    expect(nativeConcepts(next).get(id)).toBeTruthy();
  });
  it('joins bare voiced syllable names into one word', () => {
    const profile = { version: 1 as const, seed: 1, envelope: 'CV-CVC' as const, units: { gu: 'gu', de: 'de' }, sourceIds: [] };
    expect(glossText('at gu de gu de we met', profile)).toBe('at Gude-gude we met');
    void deriveGlossProfile;
  });
});
import { settlementTensions } from '@/lib/settlement-tension';
describe('tensions', () => {
  it.skipIf(!existsSync(path))('tools raise strain; a counterform reconciles and restores meaning', () => {
    const w = JSON.parse(readFileSync(path, 'utf8')), maker = w.people[0];
    const mats = [...nativeConcepts(w).values()].filter(c => ['organism', 'remains', 'ground', 'tool'].includes(c.kind) && c.siteIds.includes(maker.siteId)).map(c => c.id);
    const find = (role: string) => { for (let i = 0; i < mats.length; i++) for (let j = i + 1; j < mats.length; j++) { const c = combineMaterials(w, [mats[i]!, mats[j]!]).candidates.find(c => c.role === role); if (c) return c; } return undefined; };
    const tool = find('tool')!, rite = find('counterform');
    let x = w; for (let k = 0; k < 4; k++) x = injectArtifact(x, maker.id, tool);
    const t = Object.fromEntries(settlementTensions(x, maker.siteId).map(t => [t.kind, t.level]));
    expect(t['ecological']).toBeGreaterThan(0);
    if (rite) { let y = x; for (let k = 0; k < 4; k++) y = injectArtifact(y, maker.id, rite); const u = Object.fromEntries(settlementTensions(y, maker.siteId).map(t => [t.kind, t.level]));
      expect(t['hollowing']).toBeGreaterThan(0); expect(u['hollowing']).toBe(0); expect(u['schism']).toBe(0); }
  });
});
