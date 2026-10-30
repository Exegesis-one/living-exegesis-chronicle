// Becoming: people as the meeting point of processes. Twins share a cradle but not a life — birth
// order, a crowded family trade, parental favour and the triads it sets up push them apart, and every
// later act (sharing, refusal, barter, the land's hand, received and refused practices) is traced as a
// cause in both directions. Harvest pressure is derived from residents' own gathering logs, so the
// land answers what people take from it. Pure, offline, nothing extra saved beyond what births write.
import { hash } from './library';
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { CAPACITY_WORDS, capacitiesOf, type Capacities, type Capacity } from './niche';
import { lifeOf } from './livelihood';
import { renderReplicator } from './replicators';

const nameOf = (c: CharacterCard) => characterName(c, 0);
const KEYS: Capacity[] = ['brawn', 'dexterity', 'cunning', 'scruple', 'plasticity'];
const clamp = (n: number) => Math.max(-2, Math.min(2, n)) || 0;

/** A twin's capacities: the same parental mean, but each bent the other way from the first-born,
 *  with the two most seeded axes pushed hardest — a shared house rewards difference, not sameness. */
export function divergentCapacities(first: Capacities, parentMean: Capacities, twinId: string): Capacities {
  const ranked = [...KEYS].sort((a, b) => (hash(`${twinId}#axis#${a}`) >>> 0) - (hash(`${twinId}#axis#${b}`) >>> 0));
  const out = {} as Capacities;
  for (const k of KEYS) {
    const away = first[k] >= parentMean[k] ? -1 : 1;
    const push = ranked.indexOf(k) < 2 ? 2 : 1;
    out[k] = clamp(Math.round(parentMean[k]) + away * push);
  }
  return out;
}
export function parentMean(a: CharacterCard, b: CharacterCard): Capacities {
  const m = capacitiesOf(a), f = capacitiesOf(b), out = {} as Capacities;
  for (const k of KEYS) out[k] = (m[k] + f[k]) / 2;
  return out;
}

const sameParents = (a: CharacterCard, b: CharacterCard) => {
  const x = a.kin?.parents, y = b.kin?.parents;
  return !!x?.length && x.length === y?.length && x.every(p => y.includes(p));
};
export function siblingsOf(s: AmnesiacState, c: CharacterCard) { return s.characters.filter(o => o.id !== c.id && sameParents(c, o)); }
export function twinOf(s: AmnesiacState, c: CharacterCard) { return siblingsOf(s, c).find(o => o.kin?.bornYear !== undefined && o.kin.bornYear === c.kin?.bornYear); }

/** Recent harvest from a community's ground, counted from its residents' own gathering. */
export function harvestPressure(s: AmnesiacState, communityId: string | undefined): Record<string, number> {
  const g = s.world?.communities.find(x => x.id === communityId);
  const out: Record<string, number> = {};
  if (!g) return out;
  for (const id of g.residents) {
    const c = s.characters.find(x => x.id === id);
    for (const e of c?.life?.log ?? []) { const m = /^Gathered \w+ from (.+?) through/.exec(e.text); if (m) out[m[1]!] = (out[m[1]!] ?? 0) + 1; }
  }
  return out;
}
/** How spent a resource is (0 fresh … 1 exhausted) given how many people work it. */
export function depletion(s: AmnesiacState, communityId: string | undefined, resource: string): number {
  const g = s.world?.communities.find(x => x.id === communityId);
  const pressure = harvestPressure(s, communityId)[resource] ?? 0;
  return Math.min(1, pressure / Math.max(6, (g?.residents.length ?? 1) * 1.5));
}

export interface BecomingSection { label: string; lines: string[] }
const lean = (k: Capacities) => KEYS.filter(x => Math.abs(k[x]) >= 1).map(x => CAPACITY_WORDS[x][k[x] > 0 ? 0 : 1]);

/** Causal wiki entries for a person: each line names what acted on them and what they acted on. */
export function becomingOf(s: AmnesiacState, c: CharacterCard): BecomingSection[] {
  const out: BecomingSection[] = [];
  const find = (id?: string) => s.characters.find(x => x.id === id);
  const twin = twinOf(s, c);
  if (twin) {
    const mine = lean(capacitiesOf(c)), theirs = lean(capacitiesOf(twin));
    const elder = c.id < twin.id;
    const lines = [`Born the same year as ${nameOf(twin)}, to the same parents — the ${elder ? 'first' : 'second'} out of the cradle.`];
    if (mine.join() !== theirs.join()) lines.push(`Where ${nameOf(twin)} grew ${theirs.slice(0, 2).join(' and ') || 'ordinary'}, this one grew ${mine.slice(0, 2).join(' and ') || 'ordinary'}.`);
    const t1 = [...c.entries].reverse().find(e => e.field === 'Occupation')?.value, t2 = [...twin.entries].reverse().find(e => e.field === 'Occupation')?.value;
    if (t1 && t2) lines.push(t1 === t2 ? `Both work as ${t1.toLowerCase()}s, and the work is thinner for it.` : `${nameOf(twin)} took up ${t2.toLowerCase()}; this one turned to ${t1.toLowerCase()}.`);
    for (const p of (c.kin?.parents ?? []).map(find).filter((x): x is CharacterCard => !!x)) {
      const a = p.bonds?.[c.id] ?? 0, b = p.bonds?.[twin.id] ?? 0;
      if (a !== b) lines.push(`${nameOf(p)} has always favoured ${a > b ? 'this one' : nameOf(twin)}${a > b ? '' : ', and it shows'}.`);
    }
    const tie = c.bonds?.[twin.id] ?? 0;
    lines.push(tie <= -1 ? `There is no love lost between them now.` : tie >= 2 ? `They still close ranks against anyone else.` : `They are civil, and no closer.`);
    out.push({ label: 'The other twin', lines });
  } else {
    const sibs = siblingsOf(s, c);
    if (sibs.length) out.push({ label: 'Brothers and sisters', lines: sibs.slice(0, 6).map(o => `${nameOf(o)}${(c.bonds?.[o.id] ?? 0) <= -1 ? ' — estranged' : (c.bonds?.[o.id] ?? 0) >= 2 ? ' — close' : ''}`) });
  }
  // Ties traced to the acts that made them.
  const log = c.life?.log ?? [];
  const ties = Object.entries(c.bonds ?? {}).filter(([, v]) => Math.abs(v) >= 1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 6).flatMap(([id, v]) => {
    const o = find(id); if (!o) return [];
    const acts = log.filter(e => e.withId === id);
    const shared = acts.filter(e => /shared/i.test(e.text)).length, refused = acts.filter(e => /refus|turned .* away|would not/i.test(e.text)).length, traded = acts.filter(e => e.kind === 'barter').length;
    const why = [shared && `${shared} time${shared > 1 ? 's' : ''} sharing food`, traded && `${traded} barter${traded > 1 ? 's' : ''}`, refused && `${refused} refusal${refused > 1 ? 's' : ''}`].filter(Boolean).join(', ');
    const kin = c.kin?.parents?.includes(id) ? 'parent' : c.kin?.spouseId === id ? 'spouse' : c.kin?.children?.includes(id) ? 'child' : '';
    return [`${v > 0 ? 'Warm toward' : 'Cold toward'} ${nameOf(o)}${kin ? ` (${kin})` : ''}${why ? ` — from ${why}` : ''}.`];
  });
  if (ties.length) out.push({ label: 'What made their ties', lines: ties });
  // Triads: whose friends and enemies they took on.
  const tri: string[] = [];
  for (const [yId, cy] of Object.entries(c.bonds ?? {})) {
    const y = find(yId); if (!y || Math.abs(cy) < 1) continue;
    for (const [xId, yx] of Object.entries(y.bonds ?? {})) {
      const cx = c.bonds?.[xId] ?? 0, x = find(xId);
      if (!x || xId === c.id || Math.abs(yx) < 1 || Math.abs(cx) < 0.5 || Math.sign(cx) !== Math.sign(cy * yx)) continue;
      tri.push(cy > 0 ? `${yx > 0 ? 'Likes' : 'Distrusts'} ${nameOf(x)} as ${nameOf(y)} does.` : `${yx > 0 ? 'Distrusts' : 'Sides with'} ${nameOf(x)}, ${yx > 0 ? 'a friend' : 'an enemy'} of ${nameOf(y)}.`);
      if (tri.length >= 4) break;
    }
    if (tri.length >= 4) break;
  }
  if (tri.length) out.push({ label: 'Taken on through others', lines: tri });
  // The land: what they took from it, and what it did to them.
  const taken: Record<string, number> = {};
  for (const e of log) { const m = /^Gathered (\w+) from (.+?) through/.exec(e.text); if (m) taken[m[2]!] = (taken[m[2]!] ?? 0) + 1; }
  const land = Object.entries(taken).map(([r, n]) => { const d = depletion(s, c.communityId, r); return `Took from the ${r} ${n} time${n > 1 ? 's' : ''}${d >= 1 ? ' — it is now spent near home' : d >= 0.6 ? ' — it grows thin' : ''}.`; });
  for (const e of log.filter(e => e.kind === 'environment' && !/^Gathered/.test(e.text)).slice(-3)) land.push(`${e.text}.`);
  if (land.length) out.push({ label: 'The land and them', lines: land });
  // Practices received, refused and passed on.
  const nodes = s.world?.knowledge?.nodes ?? [];
  const pos = Object.entries(c.cultural?.positions ?? {});
  const got = pos.filter(([, p]) => p.adoption >= 0.1 && p.fromId).slice(0, 4).flatMap(([id, p]) => { const n = nodes.find(x => x.id === id), f = find(p.fromId); return n && f ? [`Took “${renderReplicator(s, n)}” from ${nameOf(f)}.`] : []; });
  const refused = pos.filter(([, p]) => p.rejection > p.adoption && p.rejection >= 0.1).slice(0, 3).flatMap(([id, p]) => { const n = nodes.find(x => x.id === id), f = find(p.fromId); return n ? [`Turned against “${renderReplicator(s, n)}”${f ? ` because ${nameOf(f)} held it` : ''}.`] : []; });
  const carriers = s.characters.filter(o => o.id !== c.id && Object.values(o.cultural?.positions ?? {}).some(p => p.fromId === c.id && p.adoption >= 0.1));
  const passed = carriers.length ? [`${carriers.slice(0, 4).map(nameOf).join(', ')}${carriers.length > 4 ? ` and ${carriers.length - 4} more` : ''} now keep${carriers.length === 1 ? 's' : ''} something learned from them.`] : [];
  if (got.length + refused.length + passed.length) out.push({ label: 'Practices received and passed on', lines: [...got, ...refused, ...passed] });
  // Fortune: the material state these causes left.
  const l = lifeOf(c);
  out.push({ label: 'Where it has left them', lines: [`${l.food <= 2 ? 'Hungry' : l.food >= 6 ? 'Well fed' : 'Getting by'}, ${l.morale <= 1 ? 'low in spirit' : l.morale >= 5 ? 'in good heart' : 'even in temper'}, with ${l.coins ?? 0} coin${(l.coins ?? 0) === 1 ? '' : 's'}.`] });
  return out;
}
