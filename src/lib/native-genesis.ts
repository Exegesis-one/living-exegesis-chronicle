import type { GenesisFrame, GenesisHistory } from './genesis-history';
import { globCascade } from './glob-cascade';
import { composePrimitives } from './genesis-primitives';
import type { DescentRecord } from './descent-types';
import type { NativeCivilization } from './native-civilization';
import { nativeAccount } from './native-civilization';

export function nativeGenesisHistory(w: NativeCivilization): GenesisHistory {
  const d = w.descent;
  const frames: GenesisFrame[] = globCascade(d.seed, d.pav).rounds.map((globs, round) => ({ id: `physical:${round}`, epoch: 'Physical descent',
    label: round ? `Division ${round}` : 'The first substrate', detail: `${d.pav.fluidMedium} · ${d.pav.mineralPrecipitation}`, sourceIds: globs.map(g => g.id), focus: 0,
    compositions: globs.map(g => composePrimitives(g.id, g.id, g.parent ? [g.parent] : [], 0, g.density)) }));
  const plate = (n: DescentRecord) => {
    const composed = composePrimitives(n.id, n.process, n.parents, n.parts.length, n.values['flexibility'] ?? n.values['retention'] ?? 0.5, (n.values['branching'] ?? 0) > 0.4);
    return { ...composed, marks: composed.marks.filter(m => n.parts.includes(m.kind)) };
  };
  // Simultaneous variants share a plate: no generation or record is skipped, and the camera can
  // follow branching populations instead of flashing thousands of disconnected single specimens.
  const groups = new Map<string, DescentRecord[]>();
  for (const n of d.records) {
    const key = `${n.domain}:${n.step}`;
    const group = groups.get(key); if (group) group.push(n); else groups.set(key, [n]);
  }
  const epochs: Record<DescentRecord['domain'], string> = { chemistry: 'Origin of life', cell: 'Common ancestry', ecology: 'Ecological radiation', body: 'Body and sensorium', tool: 'Tools and material work', usage: 'Signals and distinctions', game: 'Working language', mind: 'Public thought and self-report' };
  const domainOrder: DescentRecord['domain'][] = ['chemistry', 'cell', 'ecology', 'body', 'tool', 'usage', 'game', 'mind'];
  for (const [key, nodes] of [...groups].sort((a, b) => {
    const x = a[1][0], y = b[1][0];
    return x && y ? domainOrder.indexOf(x.domain) - domainOrder.indexOf(y.domain) || x.step - y.step : 0;
  })) {
    const n = nodes[0]; if (!n) continue;
    const focus = nodes.reduce((best, x, i) => x.parts.length > (nodes[best]?.parts.length ?? 0) ? i : best, 0);
    frames.push({ id: key, epoch: epochs[n.domain], label: `${n.domain === 'ecology' ? 'Generation' : n.domain === 'usage' ? 'Signal change' : 'Step'} ${n.step}`,
      detail: `${n.process}. ${n.reason}`, sourceIds: nodes.flatMap(x => [x.id, ...x.parents]), focus, compositions: nodes.map(plate) });
  }
  for (const n of w.records.filter(n => n.step === 0)) frames.push({ id: n.id, epoch: 'Native identification', label: w.people.find(p => p.nameParents.includes(n.id))?.name ?? w.sites.find(s => s.parentIds.includes(n.id))?.name ?? n.process,
    detail: n.reason, sourceIds: [n.id, ...n.parents], focus: 0, compositions: [plate(n)] });
  for (const fault of d.faults) frames.push({ id: `fault:${frames.length}`, epoch: 'Unresolved transition', label: 'The next transition has not formed', detail: fault, sourceIds: [], gap: true, compositions: [], focus: 0 });
  return { seed: d.seed, frames };
}

/** The pivotal contacts the camera visits: first self-report, beliefs naming a teacher, explanations
 *  invented for orphaned forms, trust after failure, walks to other sites and first namings of each
 *  kind of thing. All contacts stay in the saved world; only the selection is cinematic. */
export function pivotalEpisodes(w: NativeCivilization, limit = 160) {
  const score = new Map<string, number>(), bump = (id: string, v: number) => score.set(id, (score.get(id) ?? 0) + v);
  for (const p of w.people) {
    for (const x of p.posits ?? []) bump(x.episodeId, x.aboutId === p.id ? 6 : x.teacherId ? 3 : x.state === 'came-to-trust' ? 2 : 0.5);
    for (const x of p.etiologies ?? []) if (x.grounds[0]) bump(x.grounds[0], 4);
  }
  const firstKind = new Set<string>();
  for (const e of w.episodes) {
    if (e.visitSiteId) bump(e.id, 1.5);
    const kind = e.referent.split(':')[0] ?? '';
    if (!firstKind.has(kind)) { firstKind.add(kind); bump(e.id, 5); }
  }
  const chosen = new Set([...score].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => id));
  return w.episodes.filter(e => chosen.has(e.id));
}

export function nativeEncounterFrames(w: NativeCivilization): GenesisFrame[] {
  return pivotalEpisodes(w).map(e => {
    const listener = w.people.find(p => p.id === e.listener), story = listener?.stories.find(s => s.episodeId === e.id && s.kind === 'witnessed');
    const account = listener && story ? nativeAccount(w, listener, story) : null;
    const organism = w.descent.radiation.nodes.find(n => n.id === w.descent.body?.ancestorId);
    return { id: e.id, epoch: 'Living accounts', label: `${w.people.find(p => p.id === e.actor)?.name ?? e.actor} · ${listener?.name ?? e.listener}`,
      detail: account?.text ?? e.response, sourceIds: [e.id, e.gameId, ...e.parentIds], focus: e.tick % 2,
      compositions: [e.actor, e.listener].map(id => {
        const c = composePrimitives(id, id, [w.descent.body?.ancestorId ?? '', e.id], organism?.parts.length ?? 0, organism?.traits.flexibility ?? 0.5);
        return { ...c, marks: c.marks.filter(m => organism?.parts.includes(m.kind)) };
      }) };
  });
}