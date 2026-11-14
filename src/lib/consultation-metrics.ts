import type { NativeCivilization, NativeReceipt } from './native-civilization';

/** Observational projections, not offices or ideology. All thresholds are explicit engine hypotheses. */
export const METRIC_WINDOW = 500;
export function routingGini(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b), sum = sorted.reduce((a, b) => a + b, 0);
  return sum ? sorted.reduce((a, x, i) => a + (2 * (i + 1) - sorted.length - 1) * x, 0) / (sorted.length * sum) : 0;
}
/** Brandes (2001), directed, unweighted shortest paths; edge counts remain separate traffic weights. */
export function betweenness(ids: string[], edges: { actor: string; listener: string }[]) {
  const adj = new Map(ids.map(id => [id, new Set<string>()]));
  for (const e of edges) if (adj.has(e.listener)) adj.get(e.actor)?.add(e.listener);
  const result = Object.fromEntries(ids.map(id => [id, 0]));
  for (const source of ids) {
    const stack: string[] = [], queue = [source], parents = new Map(ids.map(id => [id, [] as string[]]));
    const distance = new Map([[source, 0]]), sigma = new Map([[source, 1]]), delta = new Map<string, number>();
    for (let q = 0; q < queue.length; q++) {
      const v = queue[q]; if (v === undefined) continue;
      stack.push(v);
      for (const n of adj.get(v) ?? []) {
        if (!distance.has(n)) { distance.set(n, (distance.get(v) ?? 0) + 1); queue.push(n); }
        if (distance.get(n) === (distance.get(v) ?? 0) + 1) { sigma.set(n, (sigma.get(n) ?? 0) + (sigma.get(v) ?? 0)); parents.get(n)?.push(v); }
      }
    }
    for (const v of stack.reverse()) {
      for (const p of parents.get(v) ?? []) delta.set(p, (delta.get(p) ?? 0) + (sigma.get(p) ?? 0) / (sigma.get(v) ?? 1) * (1 + (delta.get(v) ?? 0)));
      if (v !== source) result[v] = (result[v] ?? 0) + (delta.get(v) ?? 0);
    }
  }
  const divisor = (ids.length - 1) * (ids.length - 2);
  return Object.fromEntries(ids.map(id => [id, divisor > 0 ? (result[id] ?? 0) / divisor : 0]));
}
export function consultationMetrics(w: NativeCivilization, from = 0, to = w.ticks) {
  const people = w.people.filter(p => (p.bornAt ?? 0) <= to && (p.diedAt === undefined || p.diedAt >= from));
  const ids = people.map(p => p.id), episodes = w.episodes.filter(e => e.tick > from && e.tick <= to);
  const inbound = Object.fromEntries(ids.map(id => [id, 0])), incoming = new Map(ids.map(id => [id, new Set<string>()]));
  const pairs = new Map<string, { actor: string; listener: string; count: number; sourceIds: string[] }>();
  const work = new Map<string, { attempts: number; yields: number }>();
  for (const e of episodes) {
    inbound[e.listener] = (inbound[e.listener] ?? 0) + 1; incoming.get(e.listener)?.add(e.actor);
    const key = `${e.actor}>${e.listener}`, pair = pairs.get(key) ?? { actor: e.actor, listener: e.listener, count: 0, sourceIds: [] };
    pair.count++; if (pair.sourceIds.length < 5) pair.sourceIds.push(e.id); pairs.set(key, pair);
    if (e.response !== 'repeat') { const x = work.get(e.actor) ?? { attempts: 0, yields: 0 }; x.attempts++; if (e.outcome > 0) x.yields++; work.set(e.actor, x); }
  }
  const apprenticing = people.flatMap(p => (p.copied ?? []).flatMap(model => {
    const contacts = episodes.filter(e => [e.actor, e.listener].includes(p.id) && [e.actor, e.listener].includes(model));
    return contacts.length ? [{ learner: p.id, model, contacts: contacts.length, sourceIds: contacts.slice(0, 5).map(e => e.id) }] : [];
  }));
  const centrality = betweenness(ids, episodes), total = episodes.length;
  const standings = ids.map(id => { const x = work.get(id); return { id, traffic: inbound[id] ?? 0, inDegree: incoming.get(id)?.size ?? 0, betweenness: centrality[id] ?? 0,
    competence: x?.attempts ? x.yields / x.attempts : null, attempts: x?.attempts ?? 0 }; }).sort((a, b) => b.traffic - a.traffic);
  // Authority is NOT recorded: compare inbound traffic share with observed productive-demonstration rate, named as a proxy only.
  const yieldTotal = [...work.values()].reduce((s, x) => s + x.yields, 0);
  const divergence = total && yieldTotal ? ids.reduce((s, id) => s + Math.abs((inbound[id] ?? 0) / total - (work.get(id)?.yields ?? 0) / yieldTotal), 0) / 2 : null;
  return { from, to, contacts: total, population: ids.length, routingGini: routingGini(Object.values(inbound)), inDegreeDistribution: standings,
    apprenticeshipDensity: ids.length > 1 ? apprenticing.length / (ids.length * (ids.length - 1)) : 0, apprenticeshipEdges: apprenticing,
    authorityCompetenceDivergenceProxy: divergence, clusters: [...pairs.values()].sort((a, b) => b.count - a.count).slice(0, 20) };
}

/** Same surviving callers before/after an actual death; no injected death or automatic succession. */
export function mortalityDisplacement(w: NativeCivilization) {
  return w.people.filter(p => p.diedAt !== undefined).map(hub => {
    const tick = hub.diedAt ?? 0, before = w.episodes.filter(e => e.tick > tick - METRIC_WINDOW && e.tick <= tick), after = w.episodes.filter(e => e.tick > tick && e.tick <= tick + METRIC_WINDOW);
    const callers = new Set(before.filter(e => e.listener === hub.id).map(e => e.actor));
    const cohort = w.people.filter(p => callers.has(p.id) && (p.diedAt === undefined || p.diedAt > tick + METRIC_WINDOW)).map(p => p.id);
    const sample = after.filter(e => cohort.includes(e.actor));
    const children = w.people.filter(p => p.parentIds?.includes(hub.id)).map(p => p.id), learners = w.people.filter(p => p.copied?.includes(hub.id)).map(p => p.id);
    const site = before.filter(e => e.listener === hub.id).at(-1)?.siteId;
    const anchors: Record<string, number> = { lineage: 0, apprentice: 0, site: 0, other: 0 };
    const successors = new Map<string, number>();
    for (const e of sample) { const kind = children.includes(e.listener) ? 'lineage' : learners.includes(e.listener) ? 'apprentice' : site && e.siteId === site ? 'site' : 'other'; anchors[kind] = (anchors[kind] ?? 0) + 1; successors.set(e.listener, (successors.get(e.listener) ?? 0) + 1); }
    const eligible = tick >= METRIC_WINDOW && tick + METRIC_WINDOW <= w.ticks && cohort.length > 0 && sample.length > 0;
    const retained = (anchors['lineage'] ?? 0) + (anchors['apprentice'] ?? 0) + (anchors['site'] ?? 0);
    return { id: hub.id, tick, eligible, incomingBefore: before.filter(e => e.listener === hub.id).length, survivingCallers: cohort.length, contactsAfter: sample.length,
      anchors, retentionRatio: eligible ? retained / sample.length : null, successors: [...successors].sort((a, b) => b[1] - a[1]),
      fragmentation: sample.length ? 1 - [...successors.values()].reduce((s, n) => s + (n / sample.length) ** 2, 0) : null };
  });
}
export function consultationRunReport(w: NativeCivilization) {
  const deaths = mortalityDisplacement(w), eligible = deaths.filter(d => d.eligible);
  return { seed: w.descent.seed, ticks: w.ticks, routing: w.routingMode ?? 'brownian', metricDefinitions: {
    traffic: 'Actor → listener contacts, NOT explicit advice requests; initiators also demonstrate work.',
    betweenness: 'Directed unweighted shortest paths, normalized; traffic counts reported separately.',
    apprenticeship: 'Recorded copied-model edges with contact in window, not invented apprentice appointments.',
    authority: 'Total-variation distance between inbound traffic share and productive actor yield share; a proxy, not authority.',
    institution: 'Post-death caller traffic retained by recorded child, copied model or recorded site (exclusive precedence in that order); candidate topology only.',
    artifacts: 'Artifact/workshop attraction is not implemented by person-only listener routing.' },
    final: consultationMetrics(w), windows: Array.from({ length: Math.ceil(w.ticks / METRIC_WINDOW) }, (_, i) => consultationMetrics(w, i * METRIC_WINDOW, Math.min(w.ticks, (i + 1) * METRIC_WINDOW))),
    deaths, institutionalizationRatioProxy: eligible.length ? eligible.reduce((s, d) => s + (d.retentionRatio ?? 0), 0) / eligible.length : null };
}