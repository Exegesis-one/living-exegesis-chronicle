// One resident's history, assembled only from what the world recorded: arrival or birth, the people they bonded with and had children with,
// the settlements they left for, every contact (with whom, where, about what, how it went), each thing that happened to them or in them
// (wounds, learned craft, the imprint, recalls, anticipations, brooding), contacts they only witnessed, warnings, and death. Nothing is invented
// here; a kind with no record is simply absent. The family tree and the map of their interactions are read from the same entries.
import type { NativeCivilization, NativePerson } from './native-civilization';

export type HistoryKind = 'arrived' | 'born' | 'bond' | 'bond-ended' | 'child' | 'moved' | 'contact' | 'saw' | 'wound' | 'craft' | 'imprint' | 'recall' | 'anticipate' | 'brood' | 'warn' | 'warned' | 'grievance' | 'deed' | 'lapse' | 'died';
export interface HistoryEntry { id: string; tick: number; kind: HistoryKind; withIds: string[]; siteId?: string | undefined; toSiteId?: string | undefined; referent?: string | undefined; response?: 'repair' | 'coordinate' | 'repeat' | undefined; success?: boolean | undefined; value?: number | undefined; cause?: string | undefined; refId?: string | undefined }
export const FAMILY_KINDS: readonly HistoryKind[] = ['arrived', 'born', 'bond', 'bond-ended', 'child', 'moved', 'died'];
export const INNER_KINDS: readonly HistoryKind[] = ['recall', 'anticipate', 'brood'];
export const LIFE_KINDS: readonly HistoryKind[] = ['wound', 'craft', 'imprint', 'grievance', 'deed', 'lapse'];
export const CONTACT_KINDS: readonly HistoryKind[] = ['contact', 'saw', 'warn', 'warned'];

const ORDER: Record<string, number> = { arrived: 0, born: 0, bond: 1, child: 2, moved: 3, died: 9 };
export function personHistory(w: NativeCivilization, id: string): HistoryEntry[] {
  const p = w.people.find(x => x.id === id); if (!p) return [];
  const out: HistoryEntry[] = [], put = (e: HistoryEntry) => out.push(e);
  if (p.bornAt === undefined) put({ id: `arrived:${id}`, tick: 0, kind: 'arrived', withIds: [], siteId: p.siteId });
  else put({ id: `born:${id}`, tick: p.bornAt, kind: 'born', withIds: p.parentIds ?? [], ...(p.sex ? {} : {}) });
  for (const b of w.bonds ?? []) if (b.a === id || b.b === id) {
    const other = b.a === id ? b.b : b.a;
    put({ id: `bond:${b.a}:${b.b}:${b.tick}`, tick: b.tick, kind: 'bond', withIds: [other], siteId: b.siteId });
    if (b.endedAt !== undefined) put({ id: `bond-ended:${b.a}:${b.b}`, tick: b.endedAt, kind: 'bond-ended', withIds: [other], siteId: b.siteId });
  }
  for (const c of w.people) if (c.parentIds?.includes(id) && c.bornAt !== undefined) put({ id: `child:${c.id}`, tick: c.bornAt, kind: 'child', withIds: [c.id, ...c.parentIds.filter(q => q !== id)], siteId: c.siteId });
  for (const r of w.records) if (r.process === 'daughter settlement founded' && r.parents.includes(id)) put({ id: `moved:${r.id}`, tick: r.step, kind: 'moved', withIds: r.parents.filter(q => q !== id && w.people.some(x => x.id === q)), siteId: r.parents[0], toSiteId: r.id });
  for (const e of w.episodes) {
    if (e.actor === id || e.listener === id) put({ id: e.id, tick: e.tick, kind: 'contact', withIds: [e.actor === id ? e.listener : e.actor], siteId: e.visitSiteId ?? e.siteId, referent: e.referent, response: e.response, success: e.success, refId: e.gameId });
    else if (e.witnesses?.includes(id)) put({ id: `saw:${e.id}`, tick: e.tick, kind: 'saw', withIds: [e.actor, e.listener], siteId: e.visitSiteId ?? e.siteId, referent: e.referent, response: e.response, success: e.success, refId: e.id });
  }
  for (const l of w.lifeEvents ?? []) {
    if (l.personId === id) put({ id: l.id, tick: l.tick, kind: l.kind === 'witness' ? 'saw' : l.kind, withIds: l.other ? [l.other] : [], siteId: l.siteId, value: l.value, ...(l.ref ? { refId: l.ref } : {}) });
    else if (l.kind === 'warn' && l.other === id) put({ id: `warned:${l.id}`, tick: l.tick, kind: 'warned', withIds: [l.personId], siteId: l.siteId, value: l.value, ...(l.ref ? { refId: l.ref } : {}) });
  }
  // A witness is recorded twice (on the contact and as a life event); keep the contact's richer entry.
  const seenSaw = new Set(out.filter(e => e.kind === 'saw' && e.id.startsWith('saw:')).map(e => e.refId));
  const list = out.filter(e => !(e.kind === 'saw' && !e.id.startsWith('saw:') && seenSaw.has(e.refId)));
  if (p.diedAt !== undefined) list.push({ id: `died:${id}`, tick: p.diedAt, kind: 'died', withIds: [], siteId: p.siteId, ...(p.cause ? { cause: p.cause } : {}) });
  return list.sort((a, b) => a.tick - b.tick || (ORDER[a.kind] ?? 5) - (ORDER[b.kind] ?? 5) || a.id.localeCompare(b.id));
}

export interface TreeNode { id: string; level: number; partner?: boolean }
export interface TreeEdge { from: string; to: string; kind: 'parent' | 'partner' }
/** Ancestors up, descendants down (levels -n..+n), with each person's partners beside them. Ancestry stops where the record does: a founder has no recorded parents. */
export function familyTree(w: NativeCivilization, id: string, up = 5, down = 5): { nodes: TreeNode[]; edges: TreeEdge[] } {
  const by = new Map(w.people.map(p => [p.id, p])), nodes = new Map<string, TreeNode>(), edges: TreeEdge[] = [];
  const add = (pid: string, level: number, partner = false) => { if (!nodes.has(pid) && by.has(pid)) nodes.set(pid, { id: pid, level, ...(partner ? { partner } : {}) }); };
  add(id, 0);
  const climb = (pid: string, level: number) => { if (-level >= up) return; for (const par of by.get(pid)?.parentIds ?? []) if (by.has(par)) { edges.push({ from: par, to: pid, kind: 'parent' }); add(par, level - 1); climb(par, level - 1); } };
  const descend = (pid: string, level: number) => { if (level >= down) return; for (const c of w.people) if (c.parentIds?.includes(pid) && !edges.some(e => e.from === pid && e.to === c.id)) { edges.push({ from: pid, to: c.id, kind: 'parent' }); add(c.id, level + 1); descend(c.id, level + 1); } };
  climb(id, 0); descend(id, 0);
  for (const n of [...nodes.values()]) for (const b of w.bonds ?? []) if (b.a === n.id || b.b === n.id) { const o = b.a === n.id ? b.b : b.a; if (by.has(o)) { add(o, n.level, !nodes.has(o)); if (!edges.some(e => e.kind === 'partner' && ((e.from === n.id && e.to === o) || (e.from === o && e.to === n.id)))) edges.push({ from: n.id, to: o, kind: 'partner' }); } }
  return { nodes: [...nodes.values()], edges };
}

/** Where, with whom and about what, counted from the entries. */
export function interactionMap(h: readonly HistoryEntry[]) {
  const tally = (key: (e: HistoryEntry) => string[], pick: (e: HistoryEntry) => boolean) => { const m = new Map<string, number>(); for (const e of h) if (pick(e)) for (const k of key(e)) m.set(k, (m.get(k) ?? 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); };
  const social = (e: HistoryEntry) => ['contact', 'saw', 'bond', 'child', 'warn', 'warned'].includes(e.kind);
  return {
    people: tally(e => e.withIds, social), places: tally(e => e.siteId ? [e.siteId] : [], e => !!e.siteId),
    features: tally(e => e.referent ? [e.referent] : [], e => !!e.referent),
    contacts: h.filter(e => e.kind === 'contact').length, saw: h.filter(e => e.kind === 'saw').length,
  };
}
export const summaryOf = (p: NativePerson, h: readonly HistoryEntry[]) => ({ entries: h.length, first: h[0]?.tick ?? 0, last: h.at(-1)?.tick ?? 0, kinds: new Set(h.map(e => e.kind)).size });
