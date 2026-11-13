// Settlement tensions, derived at read time from crafted artifacts and the posits residents actually
// recorded about them. Never saved; a pure projection, so old worlds load unchanged.
import type { NativeCivilization } from './native-civilization';

export type TensionKind = 'ecological' | 'schism' | 'hollowing';
export interface Tension { kind: TensionKind; level: number; voice?: { personId: string; text: string } | undefined }
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const RATE: Record<string, number> = { 'rapid-weathering': 0.5, 'glass-static': 1.3 };

export function settlementTensions(w: NativeCivilization, siteId: string): Tension[] {
  const site = w.sites.find(s => s.id === siteId), here = w.people.filter(p => p.siteId === siteId);
  const arts = (w.artifacts ?? []).filter(a => a.siteId === siteId);
  const n = (r: string) => arts.filter(a => a.role === r).length;
  const tools = n('tool'), vessels = n('vessel'), rites = n('counterform');
  const place = site?.name ?? 'here';
  // Ecological: working edges draw on the ground faster than slow-recovering ground returns it; holders meter the draw.
  const eco = c01((tools - 0.6 * vessels) * (RATE[w.descent.pav.dissipationRate] ?? 1) / Math.max(2, here.length / 2));
  // Schism: residents whose latest posit about a crafted thing is to keep it the other way.
  const latest = here.map(p => (p.posits ?? []).filter(x => x.episodeId.startsWith('ep:craft:')).at(-1)).filter(Boolean);
  const apart = latest.filter(x => x!.state === 'kept-other-way').length, schism = latest.length ? c01(apart / latest.length * 1.4) : 0;
  // Hollowing: tools that take over work faster than rites keep the repeated practices meaningful.
  const reps = w.practices.filter(g => !g.id.startsWith('practice:artifact:') && g.criterion === 'repetition' && here.some(p => p.games.includes(g.id))).length;
  const hollow = c01((tools - rites) / Math.max(1, reps));
  const elder = here.find(p => latest.length && (p.posits ?? []).filter(x => x.episodeId.startsWith('ep:craft:')).at(-1)?.state === 'kept-other-way') ?? here[0];
  const young = here.at(-1) ?? here[0];
  const voice = (level: number, p: typeof here[number] | undefined, text: string) => level >= 0.4 && p ? { personId: p.id, text } : undefined;
  return [
    { kind: 'ecological', level: eco, voice: voice(eco, here[0], `The ground at ${place} gives less each time; the new edges bite deeper than it can return.`) },
    { kind: 'schism', level: schism, voice: voice(schism, elder, `When we gather at ${place}, some of us turn our hands away and call the new thing by an older sign.`) },
    { kind: 'hollowing', level: hollow, voice: voice(hollow, young, `The young no longer know why we repeat the old work at ${place}; the new thing does it, and their hands sit idle.`) },
  ];
}
export const tensionWord = (l: number) => l >= 0.7 ? 'breaking' : l >= 0.4 ? 'strained' : 'steady';
