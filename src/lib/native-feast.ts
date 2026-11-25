// A feast (default off, `FEAST.on`). Following Hayden's account of feasting: it needs a surplus and is not held under stress; ambitious individuals with surplus in hand spend part of it
// feeding others, which binds the fed to them with obligation and raises the host's standing; much of what is spent is not eaten (the cost is part of the display). Here: in a place that is
// not short of food, one with a store well above the place's mean and a want for standing or goods may host. She spends a share of her store; the guests are fed from it (most of it);
// each guest owes the host something and warms to her; the host gains fame. A guest who later has surplus pays back by feasting in turn or by giving to the host, which clears the debt
// (Mauss). Nothing says who is chief: a person who often hosts and is owed by many is read as one afterwards (`owedBy`). Kinds of luxury, craft for hosts and the rest build on this later.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { desiresOf } from './native-desire';
import { addFame } from './native-acclaim';
import { noteAct } from './native-works';
import { HUNGRY_BELOW } from './native-power';
import { juvenile } from './native-grammar';

export const FEAST = { on: false, EVERY: 40, P: 0.08, SPEND: 0.3, EATEN: 0.7, SURPLUS: 2, MINHOST: 1.0, OWE: 0.5, FAME: 0.15, WARM: 0.1, PAYBACK: 0.2, MAXSHORT: 0.4, MINGUESTS: 3 };
export const FSTATS = { feasts: 0, spent: 0, guests: 0, repaid: 0, hosts: new Set<string>(), series: [] as { tick: number; hostsNow: number }[] };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => { let h = 2166136261; for (const ch of `${w.descent.seed}:${k.join(':')}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % 100000) / 100000; };

export function stepFeast(w: NativeCivilization, tick: number) {
  if (!FEAST.on || tick % FEAST.EVERY) return;
  const by = new Map<string, NativePerson[]>(); for (const p of w.people) if (p.diedAt === undefined) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const p of w.people) if (p.owes) { for (const k of Object.keys(p.owes)) { p.owes[k] = p.owes[k]! * 0.995; if (p.owes[k]! < 0.01) delete p.owes[k]; } }
  for (const here of by.values()) {
    const adults = here.filter(p => !juvenile(p, tick)); if (adults.length < FEAST.MINGUESTS + 1) continue;
    const mean = here.reduce((t, p) => t + (p.store ?? 0), 0) / here.length, short = here.filter(p => (p.store ?? 0) < HUNGRY_BELOW).length / here.length;
    if (short > FEAST.MAXSHORT || mean < 0.5 * HUNGRY_BELOW) continue; // not under stress
    // A guest who has surplus pays back one she owes: a gift to the host, which clears what she owed.
    for (const g of adults) { if (!g.owes || (g.store ?? 0) < FEAST.SURPLUS * mean) continue; const [hid, amt] = Object.entries(g.owes).sort((a, b) => b[1] - a[1])[0] ?? []; const h = hid ? here.find(q => q.id === hid) : undefined; if (!h || !amt) continue;
      const pay = Math.min(amt, FEAST.PAYBACK * (g.store ?? 0)); g.store = (g.store ?? 0) - pay; h.store = (h.store ?? 0) + pay; g.owes[hid!] = amt - pay; FSTATS.repaid += pay; }
    const hosts = adults.filter(p => (p.store ?? 0) >= Math.max(FEAST.MINHOST, FEAST.SURPLUS * mean)).sort((a, b) => (b.store ?? 0) - (a.store ?? 0));
    for (const h of hosts) {
      const d = desiresOf(w, h, here, adults), amb = Math.max(d.standing, d.goods); if (amb < 0.2 || u(w, 'fe', h.id, tick) > FEAST.P * (0.5 + amb)) continue;
      const guests = here.filter(q => q.id !== h.id), spend = FEAST.SPEND * (h.store ?? 0), fed = spend * FEAST.EATEN;
      h.store = (h.store ?? 0) - spend; for (const q of guests) {
        const share = fed / guests.length; q.store = (q.store ?? 0) + share;
        const a = (w.affinity ??= {}); a[`${q.id}>${h.id}`] = (a[`${q.id}>${h.id}`] ?? 0) + FEAST.WARM; q.owes = { ...(q.owes ?? {}), [h.id]: ((q.owes ?? {})[h.id] ?? 0) + FEAST.OWE * share };
        (q.dayRing ??= []).push({ t: tick, kind: 'feasted', with: h.id }); if (q.dayRing.length > 8) q.dayRing.shift();
      }
      addFame(w, h, FEAST.FAME * Math.min(1, guests.length / 8)); noteAct(h, 'host', 2); (h.dayRing ??= []).push({ t: tick, kind: 'feast' }); if (h.dayRing.length > 8) h.dayRing.shift();
      h.hosted = (h.hosted ?? 0) + 1; FSTATS.feasts++; FSTATS.spent += spend; FSTATS.guests += guests.length; FSTATS.hosts.add(h.id);
      break; // one feast a place a pass
    }
  }
}
/** Read afterwards: how many are in her debt. */
export const owedBy = (w: NativeCivilization, p: NativePerson) => w.people.filter(q => q.diedAt === undefined && (q.owes?.[p.id] ?? 0) > 0.02).length;
