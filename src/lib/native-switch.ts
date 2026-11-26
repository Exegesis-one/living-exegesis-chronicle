// Code-switching (default off, `SWITCH.on`). A person with a personality (native-persona.ts) shows it, and shows it differently to different people: to kin, to the strong, to the small, to her equals.
// Some can read what each group values and shift toward it (skill: how well she reads and holds a face: reflexivity, memory, sensing); some will not (will: how little she is troubled by
// being two things, from security, trust and kindness, after Snyder's self-monitoring and Goffman's front and back regions); and it costs her (strain, from holding more than one face, and a slip
// when the strain is high and the skill low). What a group values is read from the group: the average personality of its members, weighted toward the stronger. If she shows a group more of what
// it already is she is liked there (affinity, favours, a little of its store from the strong); if a slip shows one group what another was shown, those who saw it think less of her (two-faced).
// Nothing is a spy or a courtier by assignment: the same skill used by a secure person is ease, by an insecure one is strain. Weights are posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { CH, WORD_OF } from './native-persona';
import { lensOf } from './native-inner';
import { express } from './native-temperament';
import { standingOf } from './native-power';
import { hash } from './library';
import { attuneRank, circleMates } from './native-attune';

export const SWITCH = { on: false, EVERY: 40, SHIFT: 0.6, LIKE: 0.04, FAVOUR: 0.02, STRAIN: 0.12, SLIP: 0.3, FADE: 0.9, MINSKILL: 0.2, SAY: 0.25 };
export const SSTATS = { steps: 0, shifted: 0, slips: 0, byKind: {} as Record<string, number>, skillWill: { n: 0, skill: 0, will: 0, both: 0 }, strain: [] as number[], said: 0 };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:sw:${k.join(':')}`) % 100000) / 100000;
type Vec = Record<string, number>;
const cos = (a: Vec, b: Vec) => { let d = 0, na = 0, nb = 0; for (const c of CH) { const x = a[c] ?? 0, y = b[c] ?? 0; d += x * y; na += x * x; nb += y * y; } return na && nb ? d / Math.sqrt(na * nb) : 0; };
/** How well she can read a group and hold a face for it. */
export const skillOf = (w: NativeCivilization, p: NativePerson) => { const L = lensOf(w, p); return c01(((L.reflexivity + express(w, p, 'memory') + L.acuity) / 3) * (0.6 + 0.8 * attuneRank(w, p))); };
/** How little it troubles her to be two things (the secure, the trusting and the unkind find it easy). */
export const willOf2 = (w: NativeCivilization, p: NativePerson) => { const L = lensOf(w, p); return c01(0.2 + 0.8 * (1 - (0.5 * L.security + 0.3 * (1 - L.skepticism) + 0.2 * Math.tanh(1 + (p.bent?.['kind'] ?? 0)) ))); };
const top = (v: Vec) => Object.entries(v).sort((a, b) => b[1] - a[1])[0];

export function stepSwitch(w: NativeCivilization, tick: number) {
  if (!SWITCH.on || tick % SWITCH.EVERY) return; SSTATS.steps++;
  const live = w.people.filter(p => p.diedAt === undefined && p.persona), by = new Map<string, NativePerson[]>(); for (const p of live) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  const aff = (w.affinity ??= {});
  for (const here of by.values()) {
    if (here.length < 5) continue; const st = new Map(here.map(p => [p.id, standingOf(w, p)])), ord = [...here].sort((a, b) => st.get(b.id)! - st.get(a.id)!), q = Math.max(1, Math.floor(here.length / 4)), strong = ord.slice(0, q), small = ord.slice(-q);
    const audienceVec = (g: NativePerson[]): Vec => { const v: Vec = {}; let tw = 0; for (const m of g) { const wt = 0.5 + (st.get(m.id) ?? 0); tw += wt; for (const [c, x] of Object.entries(m.persona ?? {})) v[c] = (v[c] ?? 0) + wt * x; } for (const c of Object.keys(v)) v[c]! /= Math.max(0.01, tw); return v; };
    const V = { strong: audienceVec(strong), small: audienceVec(small), peers: audienceVec(here) };
    for (const p of here) {
      const skill = skillOf(w, p), will = willOf2(w, p); SSTATS.skillWill.n++; SSTATS.skillWill.skill += skill; SSTATS.skillWill.will += will; if (skill > 0.45 && will > 0.5) SSTATS.skillWill.both++;
      const kin = here.filter(m => m.id !== p.id && (p.parentIds?.includes(m.id) || m.parentIds?.includes(p.id) || m.parentIds?.some(id => p.parentIds?.includes(id)))), kinV = audienceVec(kin), base = p.persona as Vec, shown: Record<string, Vec> = {};
      p.strain = (p.strain ?? 0) * SWITCH.FADE;
      if (skill >= SWITCH.MINSKILL && u(w, 'try', p.id, tick) < will) {
        const groups: [string, NativePerson[], Vec][] = [['strong', strong.filter(m => m.id !== p.id), V.strong], ['small', small.filter(m => m.id !== p.id), V.small], ['kin', kin, kinV], ...(circleMates(w, p).length ? [['circle', circleMates(w, p), audienceVec(circleMates(w, p))] as [string, NativePerson[], Vec]] : [])];
        for (const [name, g, v] of groups) { if (!g.length || !Object.keys(v).length) continue; const s: Vec = {}; for (const c of CH) s[c] = Math.max(0, (base[c] ?? 0) + SWITCH.SHIFT * skill * ((v[c] ?? 0) - (base[c] ?? 0))); shown[name] = s;
          const gain = cos(s, v) - cos(base, v); if (gain <= 0.02) continue; SSTATS.shifted++; SSTATS.byKind[name] = (SSTATS.byKind[name] ?? 0) + 1;
          for (const m of g) { aff[`${m.id}>${p.id}`] = Math.max(-1, Math.min(1, (aff[`${m.id}>${p.id}`] ?? 0) + SWITCH.LIKE * gain)); if (name === 'strong' && (m.store ?? 0) > (p.store ?? 0) + 0.5 && u(w, 'fav', p.id, m.id, tick) < 0.25 * gain) { const f = Math.min(0.2, SWITCH.FAVOUR * (m.store ?? 0)); m.store = (m.store ?? 0) - f; p.store = (p.store ?? 0) + f; } }
          p.strain = (p.strain ?? 0) + SWITCH.STRAIN * (1 - will) * (1 + (1 - skill)); }
        const faces = Object.keys(shown); if (faces.length >= 2) p.strain = (p.strain ?? 0) + 0.5 * SWITCH.STRAIN;
        // a slip: those who see the other face think less of her; the strain falls away a little
        if (faces.length >= 2 && u(w, 'slip', p.id, tick) < SWITCH.SLIP * c01(p.strain ?? 0) * (1 - skill)) { SSTATS.slips++; for (const m of here) if (m.id !== p.id && u(w, 'sees', p.id, m.id, tick) < 0.3) aff[`${m.id}>${p.id}`] = Math.max(-1, (aff[`${m.id}>${p.id}`] ?? 0) - 0.08); p.strain = (p.strain ?? 0) * 0.5; }
        if (faces.length >= 2 && u(w, 'say', p.id, tick) < SWITCH.SAY * skill) { const a = top(shown['strong'] ?? shown[faces[0]!]!)?.[0], b = top(shown['small'] ?? shown[faces[1]!]!)?.[0]; if (a && b && a !== b) { (p.dayRing ??= []).push({ t: tick, kind: 'switch', src: `${a}|${b}|${shown['strong'] ? 'strong' : faces[0]}|${shown['small'] ? 'small' : faces[1]}` }); if (p.dayRing.length > 8) p.dayRing.shift(); SSTATS.said++; } }
      }
    }
  }
  if (SSTATS.steps % 16 === 0) { const l = w.people.filter(p => p.diedAt === undefined); SSTATS.strain.push(+(l.reduce((t, p) => t + (p.strain ?? 0), 0) / Math.max(1, l.length)).toFixed(3)); }
}
void WORD_OF;
