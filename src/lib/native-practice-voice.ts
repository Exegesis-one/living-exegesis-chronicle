// What people say of the ways they work and keep fire, and of the gatherings they sat in, read from the records the engine already keeps:
// p.tech (each way with its maker, the one it came from, the way it was joined with, and whether it came from another settlement), w.techSite, w.gatherings.
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Pursuit } from './native-pursuit';
import type { Tech } from './native-technique';
import { techNoun } from './native-technique';
import { hash } from './library';
const YEAR = 960;
const jit = (w: NativeCivilization, p: NativePerson, k: string) => (hash(`${w.descent.seed}:${p.id}:pv:${k}`) % 1000) / 1000;
const person = (w: NativeCivilization, id?: string) => id ? w.people.find(q => q.id === id) : undefined;
const siteName = (w: NativeCivilization, id?: string) => w.sites.find(s => s.id === id)?.name ?? 'here';
const ago = (w: NativeCivilization, tick: number) => { const y = Math.round((w.ticks - tick) / YEAR); return y <= 0 ? 'this year' : y === 1 ? 'a year ago' : `${y} years ago`; };
const TECHS = new WeakMap<object, Map<string, { t: Tech; holder: NativePerson }>>();
function techIndex(w: NativeCivilization) { let m = TECHS.get(w); if (!m) { m = new Map(); for (const q of w.people) for (const t of q.tech ?? []) if (!m.has(t.id) || q.id === t.by) m.set(t.id, { t, holder: q }); TECHS.set(w, m); } return m; }
const WHAT: Record<string, string> = { hearth: 'keep my fire', dwell: 'build and keep my house', road: 'lay a road', span: 'cross the water', boat: 'go on the water', tack: 'carry loads', hunt: 'hunt', gather: 'gather', fish: 'take fish' };
/** Who she had a way from, and from whom they had it: a short chain with the joinings and the far hands in it. */
function chainOf(w: NativeCivilization, t: Tech): { text: string; ids: string[] } {
  const idx = techIndex(w), ids: string[] = [], bits: string[] = []; let cur: Tech | undefined = t, depth = 0;
  while (cur && depth < 3 && bits.length < 2) { const maker = person(w, cur.by); const src = cur.from ? idx.get(cur.from) : undefined; if (cur.mix && !bits.some(b => b.includes('joined'))) { const other = idx.get(cur.mix)?.t, hand = other ? person(w, other.by) : undefined; if (maker && other && other.name !== src?.t.name) { ids.push(maker.id); if (hand) ids.push(hand.id); bits.push(`${maker.name} joined it from two ways: the ${src?.t.name ?? 'old way'} and ${hand ? `${hand.name}'s ${other.name}` : `the ${other.name}`}`); } }
    else if (maker && src && maker.id !== src.holder.id) { ids.push(maker.id); bits.push(`${maker.name} had it from ${src.t.by === src.holder.id || depth === 0 ? person(w, src.t.by)?.name ?? 'an elder' : src.holder.name}`); }
    if (cur.far) { const far = person(w, cur.far); if (far) { ids.push(far.id); bits.push(`it first came from ${far.name} at ${siteName(w, far.siteId)}, not from here`); } }
    cur = cur.from ? idx.get(cur.from)?.t : undefined; depth++; }
  return { text: bits.join('; ') + (bits.length ? '.' : ''), ids };
}
export function practicePursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  const out: Pursuit[] = []; if (p.diedAt !== undefined || !p.tech?.length) return out;
  const live = w.people.filter(q => q.diedAt === undefined && q.siteId === p.siteId && q.id !== p.id);
  const doms = [...new Set(p.tech.map(t => t.domain))];
  for (const d of doms) {
    const mine = p.tech.filter(t => t.domain === d).sort((a, b) => b.fit - a.fit)[0]!, own = mine.by === p.id, ch = chainOf(w, mine);
    // Others here who keep a different way of the same thing, and elsewhere.
    const other = live.flatMap(q => (q.tech ?? []).filter(t => t.domain === d && t.name !== mine.name).map(t => ({ q, t }))).sort((a, b) => hash(`${p.id}:${a.q.id}:${d}`) % 97 - hash(`${p.id}:${b.q.id}:${d}`) % 97)[0];
    const there = Object.entries(w.techSite ?? {}).filter(([s, v]) => s !== p.siteId && (v as Record<string, Tech>)[d] && (v as Record<string, Tech>)[d]!.name !== mine.name).map(([s, v]) => ({ s, t: (v as Record<string, Tech>)[d]! }))[0];
    const verdict = mine.fit > 0.7 ? 'It has served us well' : mine.fit > 0.45 ? 'It does what it must and no more' : 'It serves poorly and I know it';
    const lead = d === 'hearth' ? [`I keep my fire in a ${mine.name}`, `The fire in my house is a ${mine.name}`][hash(`${p.id}:h`) % 2] : `The way I ${WHAT[d] ?? 'work'} is the ${mine.name}`;
    const parts = [`${lead}, ${own ? `which I made` : `which I was shown`} ${ago(w, mine.tick)}.`, ch.text ? ch.text[0]!.toUpperCase() + ch.text.slice(1) : '', `${verdict}.`];
    const ids = [...ch.ids]; if (other) { ids.push(other.q.id); parts.push(`${other.q.name} keeps hers as a ${other.t.name}; ${other.t.fit > mine.fit + 0.05 ? ['hers seems to answer better than mine, and I have not worked out why', 'I have watched both, and I am not sure mine is the better'][hash(`${p.id}:${d}:o`) % 2] : mine.fit > other.t.fit + 0.05 ? ['mine has answered better, by what I have seen', 'I have watched both, and I would keep mine'][hash(`${p.id}:${d}:o`) % 2] : 'I cannot say that either is better'}.`); }
    else if (there) parts.push(`At ${siteName(w, there.s)} they have a ${there.t.name} instead; I have not seen which does better.`);
    const novel = (mine.mix ? 0.35 : 0) + (mine.far ? 0.35 : 0) + (other ? 0.15 : 0) + (d === 'hearth' ? 0.2 : 0) + (d === 'dwell' ? 0.1 : 0);
    out.push({ kind: 'practice', w: 0.85 * (0.1 + novel + 0.25 * Math.abs(mine.fit - 0.55) + 0.4 * jit(w, p, d)), say: parts.filter(Boolean).join(' '), ask: `If you have seen a better way to ${WHAT[d] ?? 'work'}, show me`, ids, ...(mine.from ? { who: person(w, mine.by)?.id !== p.id ? mine.by : (idxOf(w, mine.from)?.holder.id ?? mine.by) } : {}) });
  }
  void techNoun; return out;
}
const idxOf = (w: NativeCivilization, id: string) => techIndex(w).get(id);
/** What she has sat in: the gatherings after a death or a birth, who led, and what was added to or taken back from what is said among them. */
export function gatheringPursuits(w: NativeCivilization, p: NativePerson): Pursuit[] {
  const mine = (w.gatherings ?? []).filter(g => g.attendees.includes(p.id)); if (!mine.length) return [];
  const last = mine[mine.length - 1]!, led = mine.filter(g => g.lead === p.id).length, lead = person(w, last.lead), why = last.why.join(' and ');
  const said = [last.added ? `${last.added} new ${last.added === 1 ? 'saying was' : 'sayings were'} added` : '', last.recovered ? `${last.recovered} that had slipped ${last.recovered === 1 ? 'was' : 'were'} taken back` : '', last.struck ? `${last.struck} ${last.struck === 1 ? 'was' : 'were'} struck out` : '', last.asked ? `${last.asked} ${last.asked === 1 ? 'question was' : 'questions were'} put to the people` : ''].filter(Boolean);
  const say = `I have sat in ${mine.length === 1 ? 'a gathering' : `${mine.length} gatherings`} at ${siteName(w, last.siteId)}${led ? `, and led ${led === 1 ? 'one' : led}` : ''}. The last was ${ago(w, last.tick)}, after ${why}${lead && lead.id !== p.id ? `, and ${lead.name} led it` : led ? ', and I led it' : ''}${said.length ? `; ${said.join(', and ')}` : ''}.`;
  return [{ kind: 'gathering', w: 0.25 + 0.06 * Math.min(8, mine.length) + 0.3 * (led ? 1 : 0) + 0.35 * jit(w, p, 'gath'), say, ask: 'If your people sit together over what they keep, tell me how it goes', ids: [...(lead ? [lead.id] : [])] }];
}
