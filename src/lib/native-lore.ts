// Knowledge that joins a practice (default off, `LORE.on`). Someone who has practised a thing a good while looks about her at what else she does and knows, and some of it fits: a feast
// maker who also makes marks hangs them in her hall; a thief with a quick way of play uses it to draw the eye; a thief who keeps animals teaches one to take for her. This is how
// practices grow past what one skill gives (recombination of what is to hand: Arthur, *The Nature of Technology*; the adjacent possible in Kauffman; cumulative culture in Boyd & Richerson,
// Henrich). Here: each practice draws on a few capacities (`NEED`, a posit like works.ts DRIVE); a thing she does often (her days) or knows of here (a living kind) draws on some
// capacities too; the more they overlap, the better the fit; with practice and openness she may take it in. A taken-in thing is a `refinement` with a strength from its fit; a practice's
// refinements make it work better (more come to the feast; a theft is less found out), and a neighbour who sees a better practitioner may take it up from her. Nothing here names who is a
// cook, a thief or a trainer: the refinements are told, and the person is read afterwards from what she practises and holds.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { express, LOCI } from './native-temperament';
import { learn, fond } from './native-habit';

type L = typeof LOCI[number];
export const LORE = { on: false, EVERY: 40, P: 0.08, MIN: 3, FIT: 0.4, GAIN: 0.5, MAX: 3, COPY: 0.15, SEE: 0.05 };
export const LSTATS = { refined: 0, copied: 0, byPractice: {} as Record<string, number>, bySource: {} as Record<string, number>, series: [] as string[] };
export interface Refinement { src: string; kind: 'habit' | 'kind'; obj?: string | undefined; fit: number; t: number; from?: string | undefined }
/** What each practice draws on in a person (posit). */
export const NEED: Record<string, L[]> = { host: ['cohesion', 'memory', 'manipulation', 'flexibility'], steal: ['sensing', 'manipulation', 'mobility', 'flexibility'], poison: ['memory', 'manipulation', 'sensing'], gather: ['harvest', 'ingestion', 'sensing'], hunt: ['mobility', 'sensing', 'manipulation'], trade: ['cohesion', 'memory'], farm: ['manipulation', 'harvest', 'memory'], herd: ['cohesion', 'sensing', 'mobility'], fish: ['sensing', 'manipulation', 'mobility'], mark: ['manipulation', 'memory', 'sensing'] };
/** What an everyday act draws on (posit). */
const HABIT: Record<string, L[]> = { mark: ['manipulation', 'memory', 'sensing'], play: ['mobility', 'sensing', 'flexibility'], mind: ['cohesion', 'memory', 'sensing'], swap: ['cohesion', 'memory'], greet: ['cohesion', 'sensing'], wash: ['manipulation'], share: ['cohesion'], eat: ['ingestion'] };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => { let h = 2166136261; for (const ch of `${w.descent.seed}:${k.join(':')}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % 100000) / 100000; };
/** How much a person's refinements raise a practice (saturating). */
export const loreGain = (p: NativePerson, practice: string) => LORE.on ? Math.min(LORE.MAX * LORE.GAIN, ((p.lore ?? {})[practice] ?? []).reduce((t, r) => t + LORE.GAIN * r.fit, 0)) : 0;

export function stepLore(w: NativeCivilization, tick: number) {
  if (!LORE.on || tick % LORE.EVERY) return;
  const alive = w.people.filter(p => p.diedAt === undefined), concepts = [...nativeConcepts(w).values()].filter(c => c.kind === 'organism');
  const node = (id: string) => w.descent.radiation.nodes.find(n => n.id === id);
  for (const p of alive) {
    const practised = Object.entries(p.work ?? {}).filter(([k, v]) => NEED[k] && v >= LORE.MIN).sort((a, b) => b[1] - a[1]).slice(0, 2); if (!practised.length) continue;
    const ds = p.days ?? {}, dt = Object.values(ds).reduce((a, b) => a + b, 0) || 1, open = (express(w, p, 'memory') + express(w, p, 'manipulation')) / 2;
    for (const [pr, level] of practised) {
      const have = (p.lore ??= {})[pr] ??= []; if (have.length >= LORE.MAX) continue;
      if (u(w, 'lo', p.id, pr, tick) > LORE.P * (0.3 + open) * Math.min(2, level / LORE.MIN)) continue;
      // the candidates: what she does often, what she knows of living kinds here (and, for a living kind that moves, only if she keeps animals)
      const need = NEED[pr]!, cands: Refinement[] = [];
      for (const [k, loci] of Object.entries(HABIT)) { if (k === pr || (ds[k] ?? 0) / dt < 0.04 || have.some(r => r.src === k)) continue; cands.push({ src: k, kind: 'habit', fit: need.filter(l => loci.includes(l)).length / need.length, t: tick }); }
      const keeps = ((p.skills ?? []) as string[]).some(s => s === 'tending' || s === 'herding');
      for (const c of concepts) { if (!c.siteIds.includes(p.siteId) || !p.known[c.id] || have.some(r => r.obj === c.id)) continue; const n = node(c.id); if (!n || (n.niche === 'ingestor' && !keeps)) continue;
        const t = n.traits as unknown as Record<string, number>, fit = need.reduce((s, l) => s + c01(t[l] ?? 0), 0) / need.length; cands.push({ src: n.niche, kind: 'kind', obj: c.id, fit, t: tick }); }
      const good = cands.filter(c => c.fit >= LORE.FIT).sort((a, b) => b.fit - a.fit); if (!good.length) continue;
      const pick = good[Math.floor(u(w, 'lp', p.id, pr, tick) * Math.min(3, good.length))]!; have.push(pick); LSTATS.refined++; LSTATS.byPractice[pr] = (LSTATS.byPractice[pr] ?? 0) + 1; LSTATS.bySource[pick.kind === 'habit' ? pick.src : `kind:${pick.src}`] = (LSTATS.bySource[pick.kind === 'habit' ? pick.src : `kind:${pick.src}`] ?? 0) + 1;
      (p.dayRing ??= []).push({ t: tick, kind: 'learn', how: pr, ...(pick.obj ? { obj: pick.obj } : { src: pick.src }) }); if (p.dayRing.length > 8) p.dayRing.shift();
    }
  }
  // seen and taken up: a practitioner who sees a better one of her own practice, and is on good terms with her, takes up the best of what she holds
  const bySite = new Map<string, NativePerson[]>(); for (const p of alive) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const here of bySite.values()) for (const p of here) for (const [pr] of Object.entries(p.work ?? {}).filter(([k, v]) => NEED[k] && v >= LORE.MIN)) {
    const mine = (p.lore ??= {})[pr] ??= []; if (mine.length >= LORE.MAX) continue;
    const peer = here.filter(q => q.id !== p.id && (q.work?.[pr] ?? 0) >= LORE.MIN && loreGain(q, pr) > loreGain(p, pr)).sort((a, b) => loreGain(b, pr) - loreGain(a, pr))[0]; if (!peer) continue;
    const warm = c01(((w.affinity ?? {})[`${p.id}>${peer.id}`] ?? 0)) + 0.5 * fond(p, `p:${peer.id}`); if (u(w, 'cp', p.id, pr, tick) > LORE.COPY * (0.2 + warm)) continue;
    const r = ((peer.lore ?? {})[pr] ?? []).filter(x => !mine.some(m => m.src === x.src && m.obj === x.obj))[0]; if (!r) continue;
    mine.push({ ...r, t: tick, from: peer.id }); LSTATS.copied++; learn(p, `p:${peer.id}`, 0.3); (p.dayRing ??= []).push({ t: tick, kind: 'learn', how: pr, with: peer.id, ...(r.obj ? { obj: r.obj } : { src: r.src }) }); if (p.dayRing.length > 8) p.dayRing.shift();
  }
}
