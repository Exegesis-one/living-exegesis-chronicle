// Guest and host. When someone walks to another place and is met there, the host either feeds her or does not. HOW a place meets strangers is a custom it keeps and learns, the way it learns what to do with the dead's goods:
// each place starts with its own faint leaning among a few grounds (any stranger, kin only, those who have hosted us, the descendants of such hosts, those who bring something, no one), and the ground that was used is strengthened when it was REPAID (the one fed later feeds the host or the host's kin) and weakened when a refusal was met by hunger or grievance.
// Nothing is assigned: whether strangers are fed, and on what ground, comes of who travels, who is hungry, and who gave to whom. A place where no one ever travels never forms a rule (mobility gates it). Cf. the guest-host bond that appears in the reconstructed steppe herders as they began to cross each other's ground (Anthony 2007; Benveniste).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { relatedness } from './native-kinship';

export const HOSTING = { on: false, GIFT: 0.15, GIFT_MAX: 0.3, NEED: 0.4, MIN_HOST: 0.4, WIN: 1.15, LOSS: 0.97, DRIFT: 0.99, CAP: 4, WARM: 0.25, COLD: 0.15, KEEP: 400 };
export type Basis = 'any' | 'kin' | 'owed' | 'heirs' | 'brings' | 'none';
export const BASES: Basis[] = ['any', 'kin', 'owed', 'heirs', 'brings', 'none'];
export interface Tie { given: number; got: number; refused: number; last: number }
export interface Meeting { id: string; tick: number; host: string; guest: string; siteId: string; basis: Basis; fed: number; repaid?: boolean }
export interface Hosting { custom: Record<string, { weights: Record<Basis, number>; n: number; fed: number; turned: number; repaid: number }>; ties: Record<string, Tie>; log: Meeting[] }
export const cloneHosting = (h: Hosting | undefined): Hosting | undefined => h && { custom: Object.fromEntries(Object.entries(h.custom).map(([k, v]) => [k, { ...v, weights: { ...v.weights } }])), ties: Object.fromEntries(Object.entries(h.ties).map(([k, v]) => [k, { ...v }])), log: h.log.map(m => ({ ...m })) };
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
const alive = (p: NativePerson) => p.diedAt === undefined;
const tieOf = (h: Hosting, from: string, to: string) => (h.ties[`${from}>${to}`] ??= { given: 0, got: 0, refused: 0, last: 0 });

function customOf(w: NativeCivilization, siteId: string) {
  const h = (w.hosting ??= { custom: {}, ties: {}, log: [] }); let c = h.custom[siteId];
  if (!c) c = h.custom[siteId] = { weights: Object.fromEntries(BASES.map(b => [b, (b === 'none' ? 0.2 : 0.5) + 0.8 * u(w.descent.seed, 'host', siteId, b)])) as Record<Basis, number>, n: 0, fed: 0, turned: 0, repaid: 0 };
  return c;
}
/** Does this host hold herself bound to this guest on that ground? */
function bound(w: NativeCivilization, host: NativePerson, guest: NativePerson, b: Basis): boolean {
  const h = w.hosting!;
  switch (b) {
    case 'any': return true;
    case 'none': return false;
    case 'kin': return relatedness(w, host.id, guest.id, 3) > 0 || (w.bonds ?? []).some(x => !x.endedAt && ((x.a === host.id && x.b === guest.id) || (x.b === host.id && x.a === guest.id)));
    case 'owed': return (h.ties[`${host.id}>${guest.id}`]?.got ?? 0) > 0 || (h.ties[`${guest.id}>${host.id}`]?.given ?? 0) > 0;
    case 'heirs': { const ps = (x: NativePerson) => x.parentIds ?? []; return ps(guest).some(a => ps(host).some(c => (h.ties[`${c}>${a}`]?.given ?? 0) > 0 || (h.ties[`${a}>${c}`]?.given ?? 0) > 0) || (h.ties[`${host.id}>${a}`]?.given ?? 0) > 0 || (h.ties[`${a}>${host.id}`]?.given ?? 0) > 0); }
    case 'brings': return (guest.store ?? 0) >= 0.3;
  }
}
/** A walker arrives at a place and is met by one who lives there. Returns the meeting. */
export function receive(w: NativeCivilization, guest: NativePerson, host: NativePerson, siteId: string): Meeting | undefined {
  if (guest.siteId === siteId || host.siteId !== siteId || !alive(guest) || !alive(host)) return;
  const c = customOf(w, siteId), h = w.hosting!, need = (guest.store ?? 0) < HOSTING.NEED;
  // the host leans on one ground, drawn by the place's weights and the host's own (her warmth to this guest counts for as much as the custom)
  const tot = BASES.reduce((t, b) => t + c.weights[b], 0); let x = u(w.descent.seed, 'hb', host.id, guest.id, w.ticks) * tot, basis: Basis = 'none'; for (const b of BASES) { x -= c.weights[b]; if (x <= 0) { basis = b; break; } }
  const warm = Math.max(0, Math.min(1, ((w.affinity ?? {})[`${host.id}>${guest.id}`] ?? 0) / 2));
  const willing = bound(w, host, guest, basis) || u(w.descent.seed, 'hw', host.id, guest.id, w.ticks) < 0.25 * warm;
  const hs = host.store ?? 0, fed = willing && hs >= HOSTING.MIN_HOST ? Math.min(HOSTING.GIFT_MAX, HOSTING.GIFT * hs) : 0;
  const back = h.ties[`${guest.id}>${host.id}`], repaid = fed > 0 && !!back && back.given > 0; // the guest once fed this host (or is feeding back)
  c.n++;
  if (fed > 0) {
    host.store = hs - fed; guest.store = Math.min(8, (guest.store ?? 0) + fed); tieOf(h, host.id, guest.id).given += fed; tieOf(h, guest.id, host.id).got += fed; tieOf(h, host.id, guest.id).last = w.ticks;
    const aff = (w.affinity ??= {}); aff[`${guest.id}>${host.id}`] = (aff[`${guest.id}>${host.id}`] ?? 0) + HOSTING.WARM; aff[`${host.id}>${guest.id}`] = (aff[`${host.id}>${guest.id}`] ?? 0) + HOSTING.WARM * 0.4;
    c.fed++; if (repaid) { c.repaid++; c.weights[basis] = Math.min(HOSTING.CAP, c.weights[basis] * HOSTING.WIN); }
  } else {
    tieOf(h, host.id, guest.id).refused++; c.turned++; const aff = (w.affinity ??= {}); aff[`${guest.id}>${host.id}`] = (aff[`${guest.id}>${host.id}`] ?? 0) - HOSTING.COLD;
    if (need) c.weights[basis] = Math.max(0.05, c.weights[basis] * HOSTING.LOSS); // a hungry stranger sent away is a thing the place feels
  }
  for (const b of BASES) c.weights[b] *= HOSTING.DRIFT;
  const m: Meeting = { id: `meet:${w.ticks}:${guest.id}`, tick: w.ticks, host: host.id, guest: guest.id, siteId, basis, fed: +fed.toFixed(2), ...(repaid ? { repaid } : {}) };
  h.log.push(m); if (h.log.length > HOSTING.KEEP) h.log.splice(0, h.log.length - HOSTING.KEEP);
  return m;
}
const LABEL: Record<Basis, string> = { any: 'any stranger is fed', kin: 'kin only', owed: 'those who fed us before', heirs: 'the children of those who fed us', brings: 'those who bring something', none: 'no one outside' };
/** How a place meets strangers as it now stands. Read-only. */
export function hostingRule(w: NativeCivilization, siteId: string): { label: string; fedShare: number; n: number; repaid: number } | undefined {
  const c = w.hosting?.custom[siteId]; if (!c || c.n < 3) return undefined;
  const top = [...BASES].sort((a, b) => c.weights[b] - c.weights[a]).slice(0, 2);
  return { label: `${LABEL[top[0]!]}${c.weights[top[1]!] > 0.85 * c.weights[top[0]!] && top[1] !== 'none' ? `, and ${LABEL[top[1]!]}` : ''}`, fedShare: +(c.fed / c.n).toFixed(2), n: c.n, repaid: c.repaid };
}
