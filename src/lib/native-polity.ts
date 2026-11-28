// Following: politics from the stories a people hold. A person who has won arguments (canon.wins) and holds tales with lessons in them (a fable's beats of harm, warning, wrong; a myth's precedent) can call on a lesson, and
// those who trust her take it up: they come to stand behind her, adopt the way she settles disputes (which is how a village's habit becomes a rule, then a law, then a kept record), and when she dies the follower with most
// standing takes it on. A record of her tales kept at the place, and read by her, backs her. Nothing here assigns a leader or a government; a following begins only where such a person and such a place meet, and ends
// when no one stands behind. Records can serve other ends the same way (a kept count is a claim on who owes; a kept tale a claim to descent); here the tale and the kept tale are taken.
// Engine posits (stated): POLITY.TRY, TAKE, MIN, the weighting of lessons against myth lines.
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { lensOf } from './native-inner';
import { repertoire } from './native-argument';

/** TIERS (default off): in a place big enough for more than one following, a follower who has won authority of her own can begin a following under the one she stands behind, so rank can have levels. Engine posit: one following per PER people. */
export const POLITY = { on: false, TRY: 0.03, TAKE: 0.3, MIN: 4, TIERS: false, PER: 12 };
export interface Following { id: string; leader: string; siteId: string; since: number; until?: number; /** The cause named in the lesson she called on, if any. */ call?: string; basis: ('lesson' | 'myth' | 'record')[]; followers: Record<string, number>; successions: number; /** the leader she stood behind when she began her own (POLITY.TIERS) */ under?: string }
const u = (seed: number, tag: string, id: string, t: number) => (hash(`${seed}:${tag}:${id}:${t}`) % 100000) / 100000;

/** Lessons (fable beats) and myth lines a person holds, and the commonest cause among her harms. */
export function talesOf(w: NativeCivilization, p: NativePerson): { lessons: number; myth: number; call?: string } {
  const by = new Map((w.codex ?? []).map(t => [t.id, t] as const)), causes = new Map<string, number>(); let lessons = 0, myth = 0;
  for (const id of p.texts ?? []) { const t = by.get(id); if (!t) continue;
    if (t.kind === 'myth') myth += t.lines.length;
    else if (t.kind === 'fable') for (const l of t.lines) if (l.fb) { lessons++; if (l.fb.k === 'harm' && l.fb.cause) causes.set(l.fb.cause, (causes.get(l.fb.cause) ?? 0) + 1); } }
  const call = [...causes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return { lessons, myth, ...(call ? { call } : {}) };
}
const backed = (w: NativeCivilization, p: NativePerson) => (w.keeps ?? []).some(k => k.siteId === p.siteId && (k.content === 'myth' || k.content === 'fable') && k.readers[p.id] !== undefined);
export function authorityOf(w: NativeCivilization, p: NativePerson): number {
  const t = talesOf(w, p), wins = p.canon?.wins ?? 0; if (wins < 2 || t.lessons + t.myth < 3) return 0;
  return (0.3 + 0.1 * Math.min(5, wins)) * (0.4 + 0.6 * Math.min(1, (t.lessons + 0.3 * t.myth) / 6)) * (backed(w, p) ? 1.5 : 1);
}

export function stepPolity(w: NativeCivilization, tick: number) {
  if (!POLITY.on) return;
  const seed = w.descent.seed, alive = w.people.filter(p => p.diedAt === undefined), fs = (w.followings ??= []), live = new Set(alive.map(p => p.id));
  const bySite = new Map<string, NativePerson[]>(); for (const p of alive) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const f of fs) {
    if (f.until !== undefined) continue;
    const here = bySite.get(f.siteId) ?? [];
    if (!live.has(f.leader)) { // succession: whoever of the followers has most authority takes it on, if anyone can
      const heirs = here.filter(p => f.followers[p.id] !== undefined).map(p => ({ p, a: authorityOf(w, p) + 0.02 * (p.canon?.wins ?? 0) })).sort((x, y) => y.a - x.a);
      if (heirs[0] && heirs[0].a > 0 && Object.keys(f.followers).filter(id => live.has(id)).length >= 2) { f.leader = heirs[0].p.id; f.successions++;
        w.records.push({ id: `polity:heir:${f.id}:${tick}`, parents: [heirs[0].p.id], step: tick, domain: 'usage', process: 'a following passed to one of its own', parts: ['tether'], values: { followers: Object.keys(f.followers).length }, reason: `${heirs[0].p.name} had stood behind the one who led, and took it on when she died.` }); }
      else f.until = tick;
      continue; }
    const lead = alive.find(p => p.id === f.leader)!, a = authorityOf(w, lead);
    for (const id of Object.keys(f.followers)) if (!live.has(id)) delete f.followers[id];
    if (Object.keys(f.followers).length < 2 && u(seed, 'folend', f.id, tick) < 0.2) { f.until = tick; continue; }
    for (const p of here) {
      if (p.id === lead.id || f.followers[p.id] !== undefined) continue;
      if (POLITY.TIERS && fs.some(g => g !== f && g.until === undefined && g.siteId === f.siteId && g.followers[p.id] !== undefined && g.leader !== p.id)) continue; // already stands behind someone here
      const lb = lensOf(w, p), warm = Math.max(0, Math.min(1, (w.affinity?.[`${p.id}>${lead.id}`] ?? 0) / 2));
      if (u(seed, 'follow', `${f.id}:${p.id}`, tick) < POLITY.TAKE * a * (0.4 + 0.6 * lb.credulity) * (1 - 0.6 * lb.skepticism) * (0.4 + warm) * 0.25) f.followers[p.id] = tick;
    }
    // Those who stand behind her pick up her craft, so what she knows how to make spreads (tools and what is made of them are carried by who follows whom).
    for (const id of Object.keys(f.followers)) { const p = alive.find(q => q.id === id); if (p && p.id !== lead.id && (lead.craft ?? 0) > (p.craft ?? 0) && u(seed, 'fcraft', `${id}`, tick) < 0.25) p.craft = (p.craft ?? 0) + 0.1 * ((lead.craft ?? 0) - (p.craft ?? 0)); }
    // Her way of settling a dispute is taken up by those who stand behind her.
    const mine = repertoire(lead), top = Object.keys(mine).sort((x, y) => (mine[y]!.ok / Math.max(1, mine[y]!.n)) - (mine[x]!.ok / Math.max(1, mine[x]!.n)))[0];
    if (top) for (const id of Object.keys(f.followers)) { const p = alive.find(q => q.id === id); if (!p || p.id === lead.id || u(seed, 'fway', `${id}:${top}`, tick) >= 0.3) continue; const e = (repertoire(p)[top] ??= { n: 0, ok: 0 }); e.n += 1; if (mine[top]!.ok / Math.max(1, mine[top]!.n) >= 0.5) e.ok += 1; }
  }
  for (const [siteId, here] of bySite) {
    const open = fs.filter(f => f.siteId === siteId && f.until === undefined);
    if (here.length < POLITY.MIN || (open.length && !(POLITY.TIERS && here.length >= POLITY.PER * (open.length + 1)))) continue;
    const leading = new Set(open.map(f => f.leader)), cand = here.filter(p => !leading.has(p.id)).map(p => ({ p, a: authorityOf(w, p) })).filter(x => x.a > 0).sort((x, y) => y.a - x.a)[0]; if (!cand) continue;
    if (u(seed, 'found', `${siteId}:${cand.p.id}`, tick) >= POLITY.TRY * cand.a) continue;
    const t = talesOf(w, cand.p), basis: Following['basis'] = [...(t.lessons ? ['lesson' as const] : []), ...(t.myth ? ['myth' as const] : []), ...(backed(w, cand.p) ? ['record' as const] : [])];
    fs.push({ id: `following:${siteId}:${tick}`, leader: cand.p.id, siteId, since: tick, ...(t.call ? { call: t.call } : {}), basis, followers: { [cand.p.id]: tick }, successions: 0, ...(open.find(f => f.followers[cand.p.id] !== undefined) ? { under: open.find(f => f.followers[cand.p.id] !== undefined)!.leader } : {}) });
    w.records.push({ id: `polity:found:${siteId}:${tick}`, parents: [cand.p.id], step: tick, domain: 'usage', process: 'a following begun', parts: ['tether'], values: { lessons: t.lessons, myth: t.myth },
      reason: `${cand.p.name} had won arguments and held tales with lessons in them${t.call ? ` (the harm that came of ${t.call})` : ''}${basis.includes('record') ? ', and the tales were kept where she lived' : ''}, and others came to stand behind her.` });
  }
}
export const followersOf = (w: NativeCivilization, id: string) => { const f = (w.followings ?? []).find(x => x.leader === id && x.until === undefined); return f ? Object.keys(f.followers).length - 1 : 0; };
