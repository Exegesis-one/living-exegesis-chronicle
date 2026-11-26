// Knowledge that joins a practice, and joins other knowledge (default off, `LORE.on`). A practitioner who has done a thing a good while looks about her at what she has to hand and combines it:
// a feast maker with a hand for marks hangs them in her hall; a thief with a quick way of play uses it to draw the eye; someone who keeps beasts trains one to follow and to keep others off;
// someone with a full store pays hands to follow her and speak well of her. Recombination of what is to hand, and of earlier combinations, is how practices grow past what one skill gives
// (Arthur, *The Nature of Technology*; Kauffman's adjacent possible; Boyd & Richerson / Henrich on cumulative culture). The combinations are not listed: they are drawn from what she has.
//  ATOMS  a thing she does often (her days), a living kind she knows here (only if she keeps beasts), hands she could pay (only if her store is full and others near her are poor), or a device she has already made.
//         Each carries a vector over a small alphabet of FUNCS (what it can do), read from the kind's traits, or from the act, or from what hands are (posits, below).
//  DEVICE two or three atoms; its vector is the sum plus what the pairs make of each other (SYN, posit). A device may be an atom of a later one, so depth is open.
//  FIT    the cosine of a device with what the practice draws on (NEED, posit); kept only if it fits, and if she can bear what it costs each step (a beast's feeding, hands' pay, paid to the hands).
// Effects: the practice does better by `loreGain`; a device that defends makes her harder to steal from or strike; a device that persuades earns acclaim from the hands that follow her.
// Nothing names a cook, a thief, a trainer or an influencer: devices are told, and the person is read afterwards from what she practises and keeps.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { express } from './native-temperament';
import { learn, fond } from './native-habit';
import { acclaimTo } from './native-acclaim';
import { noteAct } from './native-works';
import { callingOf } from './native-calling';
import { interestBoost, circleMates } from './native-attune';
import { trOf } from './native-traits';
import { ringOnce } from './native-greed';

export const FUNCS = ['defend', 'distract', 'carry', 'find', 'persuade', 'conceal', 'feed', 'signal', 'follow', 'fear'] as const;
type Fn = typeof FUNCS[number]; type V = Partial<Record<Fn, number>>;
export const LORE = { on: false, EVERY: 40, P: 0.1, MIN: 3, FIT: 0.55, GAIN: 0.5, MAX: 4, COPY: 0.05, SAMPLES: 8, SYNK: 0.5, AFFORD: 8, PAY: 0.05, HANDS: 2, ACCLAIM: 0.01, GUARD: 0.6, COSTK: 1, RESERVE: 1 };
export const LSTATS = { made: 0, copied: 0, lapsed: 0, byPractice: {} as Record<string, number>, byFunc: {} as Record<string, number>, shapes: {} as Record<string, number>, hands: 0, paid: 0, depth: 0 };
export interface Atom { k: 'beast' | 'act' | 'folk' | 'device'; ref: string; f: V; cost: number }
export interface Device { key: string; parts: Atom[]; f: V; cost: number; fit: number; dom: Fn; t: number; from?: string | undefined; hands?: string[] | undefined }
/** What each practice draws on (posit). */
export const NEED: Record<string, V> = { host: { persuade: 1, signal: 1, feed: 0.8, follow: 0.6 }, steal: { distract: 1, conceal: 1, carry: 0.8, find: 0.6 }, poison: { conceal: 1, find: 0.7 }, gather: { find: 1, carry: 0.8, follow: 0.3 }, hunt: { find: 1, follow: 0.7, carry: 0.6, fear: 0.5 }, trade: { persuade: 1, signal: 0.7, carry: 0.8 }, farm: { feed: 1, carry: 0.7, follow: 0.5 }, herd: { follow: 1, fear: 0.6, find: 0.6 }, fish: { find: 1, carry: 0.7 }, mark: { signal: 1, persuade: 0.7 }, serve: { follow: 1, carry: 0.6 } };
/** What each everyday act can do (posit). */
const ACT: Record<string, V> = { mark: { signal: 0.9, persuade: 0.5, conceal: 0.2 }, play: { distract: 0.9, signal: 0.4 }, mind: { follow: 0.6, feed: 0.5 }, swap: { persuade: 0.6, find: 0.4, carry: 0.4 }, greet: { persuade: 0.6 }, wash: { conceal: 0.7 }, share: { persuade: 0.4, feed: 0.6 }, eat: { feed: 0.8 } };
/** What two things make of each other: [a, b, makes] — read with the smaller of the two (posit). */
const SYN: [Fn, Fn, Fn][] = [['follow', 'fear', 'defend'], ['follow', 'signal', 'persuade'], ['distract', 'carry', 'conceal'], ['find', 'carry', 'carry'], ['signal', 'persuade', 'persuade'], ['feed', 'follow', 'follow'], ['persuade', 'follow', 'persuade'], ['conceal', 'find', 'find'], ['fear', 'signal', 'defend']];
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => { let h = 2166136261; for (const ch of `${w.descent.seed}:${k.join(':')}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % 100000) / 100000; };
const mag = (v: V) => Math.sqrt(FUNCS.reduce((t, f) => t + (v[f] ?? 0) ** 2, 0));
const cos = (a: V, b: V) => { const m = mag(a) * mag(b); return m ? FUNCS.reduce((t, f) => t + (a[f] ?? 0) * (b[f] ?? 0), 0) / m : 0; };
function combine(parts: Atom[]): V {
  const f: V = {}; for (const a of parts) for (const k of FUNCS) if (a.f[k]) f[k] = (f[k] ?? 0) + a.f[k]!;
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) for (const [x, y, z] of SYN) { const m = Math.max(Math.min(parts[i]!.f[x] ?? 0, parts[j]!.f[y] ?? 0), Math.min(parts[i]!.f[y] ?? 0, parts[j]!.f[x] ?? 0)); if (m > 0) f[z] = (f[z] ?? 0) + LORE.SYNK * m; }
  return f;
}
const dominant = (f: V): Fn => FUNCS.reduce((b, k) => ((f[k] ?? 0) > (f[b] ?? 0) ? k : b), FUNCS[0]);
const gainOf = (d: Device, practice: string) => LORE.GAIN * d.fit * Math.min(1, mag(d.f) / 2);
/** How much a person's devices raise a practice (saturating). */
export const loreGain = (p: NativePerson, practice: string) => LORE.on ? Math.min(LORE.MAX * LORE.GAIN, ((p.lore ?? {})[practice] ?? []).reduce((t, d) => t + gainOf(d, practice), 0)) : 0;
/** How much she is guarded: beasts that keep others off, hands that stand by her. */
export const defenceOf = (p: NativePerson) => LORE.on && p.lore ? Math.min(1, Object.values(p.lore).flat().reduce((t, d) => t + (d.f.defend ?? 0) * 0.5, 0) / 2) : 0;
export const guarded = (w: NativeCivilization, q: NativePerson, tick: number) => LORE.on && defenceOf(q) > 0 && u(w, 'df', q.id, tick) < LORE.GUARD * defenceOf(q);

export function stepLore(w: NativeCivilization, tick: number) {
  if (!LORE.on || tick % LORE.EVERY) return;
  const alive = w.people.filter(p => p.diedAt === undefined), byId = new Map(alive.map(p => [p.id, p]));
  const concepts = [...nativeConcepts(w).values()].filter(c => c.kind === 'organism'), node = (id: string) => w.descent.radiation.nodes.find(n => n.id === id);
  // upkeep first: beasts are fed and hands paid out of her store; when she cannot, they go
  for (const p of alive) for (const [pr, ds] of Object.entries(p.lore ?? {})) for (const d of [...ds]) {
    if (d.cost <= 0) continue; if ((p.store ?? 0) < d.cost * 2 + LORE.RESERVE) { ds.splice(ds.indexOf(d), 1); LSTATS.lapsed++; for (const h of d.hands ?? []) { const q = byId.get(h); if (q && q.hiredBy === p.id) delete q.hiredBy; } continue; }
    p.store = (p.store ?? 0) - d.cost * LORE.COSTK; const hands = (d.hands ?? []).map(h => byId.get(h)).filter((q): q is NativePerson => !!q && q.siteId === p.siteId && q.hiredBy === p.id);
    for (const q of hands) { const pay = d.cost / Math.max(1, d.hands!.length); q.store = Math.min(8, (q.store ?? 0) + pay); LSTATS.paid += pay; noteAct(q, 'serve', 0.5); if ((d.f.persuade ?? 0) > 0) acclaimTo(w, q, p, LORE.ACCLAIM * Math.min(2, d.f.persuade!)); const aff = (w.affinity ??= {}); aff[`${q.id}>${p.id}`] = (aff[`${q.id}>${p.id}`] ?? 0) + 0.02; }
    void pr;
  }
  const bySite = new Map<string, NativePerson[]>(); for (const p of alive) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const p of alive) {
    const practised = Object.entries(p.work ?? {}).filter(([k, v]) => NEED[k] && v >= LORE.MIN).sort((a, b) => b[1] - a[1]).slice(0, 2); if (!practised.length) continue;
    const ds = p.days ?? {}, dt = Object.values(ds).reduce((a, b) => a + b, 0) || 1, open = (express(w, p, 'memory') + express(w, p, 'manipulation')) / 2, lore = (p.lore ??= {}), here = bySite.get(p.siteId) ?? [];
    // what she has to hand
    const pool: Atom[] = [];
    for (const [k, f] of Object.entries(ACT)) if ((ds[k] ?? 0) / dt >= 0.04) pool.push({ k: 'act', ref: k, f, cost: 0 });
    if (((p.skills ?? []) as string[]).some(s => s === 'tending' || s === 'herding')) for (const c of concepts) {
      if (!c.siteIds.includes(p.siteId) || !p.known[c.id]) continue; const n = node(c.id); if (!n || n.niche !== 'ingestor') continue; const t = n.traits as unknown as Record<string, number>, g = (l: string) => c01(t[l] ?? 0);
      pool.push({ k: 'beast', ref: c.id, f: { follow: (g('memory') + g('cohesion')) / 2, carry: (g('mobility') + g('size')) / 2, find: g('sensing'), distract: g('mobility') * g('flexibility') * 2, fear: g('size'), defend: g('size') * 0.4 }, cost: 0.01 + 0.04 * g('ingestion') });
    }
    const poor = here.filter(q => q.id !== p.id && q.hiredBy === undefined && (q.store ?? 0) < (p.store ?? 0) * 0.5 && !(p.parentIds?.includes(q.id) || q.parentIds?.includes(p.id)));
    if ((p.store ?? 0) >= 1.5 && poor.length >= LORE.HANDS) pool.push({ k: 'folk', ref: 'hands', f: { follow: 0.8, persuade: 0.5, defend: 0.4, distract: 0.4, carry: 0.3 }, cost: LORE.PAY * LORE.HANDS });
    for (const ds2 of Object.values(lore)) for (const d of ds2) if (d.parts.length < 3) pool.push({ k: 'device', ref: d.key, f: Object.fromEntries(FUNCS.map(k => [k, (d.f[k] ?? 0) * 0.7])) as V, cost: d.cost });
    if (!pool.length) continue;
    for (const [pr, level] of practised) {
      const have = (lore[pr] ??= []); if (have.length >= LORE.MAX || u(w, 'lo', p.id, pr, tick) > LORE.P * callingOf(w, p, pr) * interestBoost(p, pr) * (0.3 + open) * Math.min(2, level / LORE.MIN)) continue;
      let best: Device | undefined;
      for (let s = 0; s < LORE.SAMPLES; s++) {
        const size = 1 + Math.floor(u(w, 'ls', p.id, pr, tick, s) * Math.min(3, pool.length)), pick: Atom[] = [];
        for (let i = 0; i < size; i++) { const a = pool[Math.floor(u(w, 'la', p.id, pr, tick, s, i) * pool.length)]!; if (!pick.includes(a)) pick.push(a); }
        if (pick.filter(a => a.k === 'folk').length > 1) continue;
        if (pick.every(a => a.k === 'device')) continue;
        const key = pick.map(a => `${a.k}:${a.ref}`).sort().join('+'); if (have.some(d => d.key === key)) continue;
        const f = combine(pick), fit = cos(f, NEED[pr]!), cost = pick.reduce((t, a) => t + a.cost, 0); if (fit < LORE.FIT || (p.store ?? 0) < cost * LORE.AFFORD) continue;
        const score = fit * Math.min(1, mag(f) / 2) - cost; if (!best || score > best.fit * Math.min(1, mag(best.f) / 2) - best.cost) best = { key, parts: pick, f, cost, fit, dom: dominant(f), t: tick };
      }
      if (!best) continue;
      if (best.parts.some(a => a.k === 'folk')) { const hands = poor.filter(q => q.hiredBy === undefined).sort((a, b) => (a.store ?? 0) - (b.store ?? 0)).slice(0, LORE.HANDS); if (hands.length < LORE.HANDS) continue; for (const q of hands) { q.hiredBy = p.id; ringOnce(q, tick, 'hired', p.id); } ringOnce(p, tick, 'hire', hands[0]!.id); best.hands = hands.map(q => q.id); LSTATS.hands += hands.length; }
      { const tr = trOf(p); tr.cre = Math.min(1, tr.cre + 0.25 * (1 + 0.5 * (best.parts.length - 1) + (best.parts.some(a => a.k === 'device') ? 0.5 : 0))); }
      have.push(best); LSTATS.made++; LSTATS.byPractice[pr] = (LSTATS.byPractice[pr] ?? 0) + 1; LSTATS.byFunc[best.dom] = (LSTATS.byFunc[best.dom] ?? 0) + 1;
      const shape = best.parts.map(a => a.k === 'act' ? `act:${a.ref}` : a.k === 'beast' ? 'beast' : a.k).sort().join('+'); LSTATS.shapes[shape] = (LSTATS.shapes[shape] ?? 0) + 1; if (best.parts.some(a => a.k === 'device')) LSTATS.depth++;
      const beast = best.parts.find(a => a.k === 'beast');
      (p.dayRing ??= []).push({ t: tick, kind: 'learn', how: pr, ...(beast ? { obj: beast.ref } : {}), src: `${best.dom}|${best.parts.map(a => a.k === 'act' ? a.ref : a.k).join(',')}` }); if (p.dayRing.length > 8) p.dayRing.shift();
    }
  }
  // seen and taken up: she who sees a better practitioner of her own practice, on good terms, may take up one of her devices (hands and beasts are her own to find, so only the way is taken)
  for (const here of bySite.values()) for (const p of here) for (const [pr] of Object.entries(p.work ?? {}).filter(([k, v]) => NEED[k] && v >= LORE.MIN)) {
    const mine = (p.lore ??= {})[pr] ??= []; if (mine.length >= LORE.MAX) continue;
    const peer = here.filter(q => q.id !== p.id && (q.work?.[pr] ?? 0) >= LORE.MIN && loreGain(q, pr) > loreGain(p, pr) + 0.1).sort((a, b) => loreGain(b, pr) - loreGain(a, pr))[0]; if (!peer) continue;
    const warm = c01(((w.affinity ?? {})[`${p.id}>${peer.id}`] ?? 0)) + 0.5 * fond(p, `p:${peer.id}`) + (circleMates(w, p).some(q => q.id === peer.id) ? 0.5 : 0); if (u(w, 'cp', p.id, pr, tick) > LORE.COPY * (0.2 + warm)) continue;
    const r = ((peer.lore ?? {})[pr] ?? []).find(x => !mine.some(m => m.key === x.key) && !x.parts.some(a => a.k !== 'act') ); if (!r) continue;
    mine.push({ ...r, parts: r.parts.map(a => ({ ...a })), t: tick, from: peer.id, hands: undefined }); LSTATS.copied++; learn(p, `p:${peer.id}`, 0.3);
    (p.dayRing ??= []).push({ t: tick, kind: 'learn', how: pr, with: peer.id, src: `${r.dom}|${r.parts.map(a => a.ref).join(',')}` }); if (p.dayRing.length > 8) p.dayRing.shift();
  }
}
