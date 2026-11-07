/**
 * Pure lexical forms per archetype. Each helper refuses seeds from the wrong quadrant, so an
 * unforeseeable fever can never yield a watcher and smuggling never yields an office.
 * Grammars differ by construction, not by vocabulary:
 *  - observer:   [observable medium]-[sensing agent]       (Bar-Heeder)
 *  - office:     [Warden|Keeper|Reeve] of the [site]       (Keeper of the Low-Water Bench)
 *  - figure:     [symptom]-[thief|wife|stealer]            (Breath-Catcher)
 *  - rite:       [substance]-at-[threshold]                (Salt-at-the-Threshold)
 *  - nickname:   [marginal place]-[receptive sense]        (Back-Lane Ear)
 * Roots come from the failure kind's own lead indicators/symptoms. No world mutation.
 */
import { hash } from './library';
import type { CulturalArtifactSeed } from './cultural-routing';
import type { FailureKind } from './prediction-problem-extractor';

interface Roots { medium: string[]; sense: string[]; site: string[]; symptom: string[]; substance: string[]; threshold: string[]; lane: string[] }
const ROOTS: Partial<Record<FailureKind, Roots>> = {
  wreck: { medium: ['Bar', 'Breaker', 'Wrack'], sense: ['Heeder', 'Reader', 'Sounder'], site: ['Shingle-Spit', 'First Breaker'], symptom: [], substance: [], threshold: [], lane: [] },
  blight: { medium: ['Spore', 'Sheath', 'Husk'], sense: ['Sifter', 'Examiner', 'Turner'], site: ['Dry Store', 'Seventh Sheaf'], symptom: [], substance: [], threshold: [], lane: [] },
  flood: { medium: ['Sluice', 'Low-Water', 'Sheen'], sense: ['Gauger', 'Reader', 'Walker'], site: ['Low-Water Bench', 'Tail-Race'], symptom: [], substance: [], threshold: [], lane: [] },
  fever: { medium: [], sense: [], site: [], symptom: ['Breath', 'Cradle', 'Cold', 'Mist'], substance: ['Salt', 'Ash', 'Rue'], threshold: ['the Threshold', 'the Lintel', 'the Hearth'], lane: [] },
  illicit_trade: { medium: [], sense: ['Ear', 'Listener', 'Watcher'], site: [], symptom: [], substance: [], threshold: [], lane: ['Night', 'Back-Lane', 'Lantern'] },
  theft: { medium: [], sense: ['Ear', 'Counter', 'Watcher'], site: [], symptom: [], substance: [], threshold: [], lane: ['Store-Door', 'Fence', 'Tally'] },
  dispute: { medium: [], sense: ['Ear', 'Weigher'], site: [], symptom: [], substance: [], threshold: [], lane: ['Strand', 'Mark'] },
};
const AGENTS = ['Thief', 'Wife', 'Stealer', 'Catcher'];
const OFFICES = ['Warden', 'Keeper', 'Reeve'];

const pick = <T,>(xs: readonly T[], seed: CulturalArtifactSeed, salt: string): T | undefined =>
  xs.length ? xs[(hash(`${seed.id}:${salt}`) >>> 0) % xs.length] : undefined;
const roots = (seed: CulturalArtifactSeed) => ROOTS[seed.failureKind];

export function generateObserverRole(seed: CulturalArtifactSeed): string | null {
  const r = roots(seed); if (seed.archetype !== 'SpecialistWatcher' || !r) return null;
  const m = pick(r.medium, seed, 'medium'), s = pick(r.sense, seed, 'sense');
  return m && s ? `${m}-${s}` : null;
}

export function generateInstitutionalTitle(seed: CulturalArtifactSeed): string | null {
  const r = roots(seed); if (seed.archetype !== 'SpecialistWatcher' || !r) return null;
  const site = pick(r.site, seed, 'site'), o = pick(OFFICES, seed, 'office');
  return site && o ? `${o} of the ${site}` : null;
}

export function generateEtiologicalFigure(seed: CulturalArtifactSeed): string | null {
  const r = roots(seed); if (seed.archetype !== 'ApotropaicRite' || !r) return null;
  const s = pick(r.symptom, seed, 'symptom'), a = pick(AGENTS, seed, 'agent');
  return s && a ? `${s}-${a}` : null;
}

export function generateThresholdRite(seed: CulturalArtifactSeed): string | null {
  const r = roots(seed); if (seed.archetype !== 'ApotropaicRite' || !r) return null;
  const s = pick(r.substance, seed, 'substance'), t = pick(r.threshold, seed, 'threshold');
  return s && t ? `${s}-at-${t.replace(/ /g, '-')}` : null;
}

export function generateNickname(seed: CulturalArtifactSeed): string | null {
  const r = roots(seed); if (seed.archetype !== 'VigilantHabit' || !r) return null;
  const l = pick(r.lane, seed, 'lane'), s = pick(r.sense, seed, 'sense');
  return l && s ? `${l} ${s}`.replace(/^(\S+) /, '$1-') : null;
}
