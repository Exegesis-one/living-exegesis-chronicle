// A person's map of knots: the real ties between one resident and the things and people round them,
// read from saved homes, builders, kin, bonds, shared work and received tellings. Read-time only; never saved, never invents history.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { isCivic } from './native-shelter';

export interface KnotSpeech { text: string; sourceIds: string[] }

const FIXTURE: Record<string, string> = {
  fire: 'the fire ring, where things are put to the fire', rack: 'the drying rack', mortar: 'the mortar, where we pound', trough: 'the soaking trough',
  mound: 'the burial mound', post: 'the notched post we count on', plot: 'the tended beds', jar: 'the jars', well: 'the ring of stones at the water', pen: 'the pen where the herd is held',
};
const names = (w: NativeCivilization, ids: readonly string[]) => ids.map(id => w.people.find(q => q.id === id)?.name).filter((n): n is string => !!n);
const list = (xs: string[]) => xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;
const alive = (w: NativeCivilization, q: NativePerson) => q.diedAt === undefined || q.diedAt > w.ticks;

export function shelterKnot(w: NativeCivilization, p: NativePerson, id: string): KnotSpeech | undefined {
  const s = w.shelters?.at[id]; if (!s) return;
  const dwellers = w.people.filter(q => q.home === id && alive(w, q) && q.id !== p.id).map(q => q.name);
  const builders = names(w, s.by.filter(b => b !== p.id)), iBuilt = s.by.includes(p.id);
  const what = s.kind === 'hall' ? 'the gathering hall' : s.kind === 'workshop' ? 'the workshop' : s.kind === 'built' ? 'a house with raised walls' : `a ${s.kind}`;
  const out: string[] = [];
  if (p.home === id) out.push(`That is where I sleep, ${what}.`, dwellers.length ? `${list(dwellers.slice(0, 4))} ${dwellers.length > 1 ? 'share' : 'shares'} it with me.` : 'I keep it alone now.');
  else if (isCivic(s)) out.push(`That is ${what}.`, builders.length ? `${list(builders.slice(0, 3))} raised it.` : '');
  else out.push(`That is ${what}.`, dwellers.length ? `${list(dwellers.slice(0, 3))} ${dwellers.length > 1 ? 'live' : 'lives'} there.` : 'No one I know sleeps there now.');
  if (iBuilt) out.push('My own hands went into it.');
  else if (!isCivic(s) && builders.length && p.home !== id) out.push(`${list(builders.slice(0, 2))} worked on it.`);
  if (s.materials.length) out.push(`It is made of ${list(s.materials.slice(0, 3).map(m => m.replace(/[-_]/g, ' ')))}.`);
  return { text: out.filter(Boolean).join(' '), sourceIds: [id] };
}

function fixtureKnot(w: NativeCivilization, p: NativePerson, seed: string): KnotSpeech | undefined {
  const m = /^(.+):([a-z]+):\d+$/.exec(seed); if (!m) return;
  const site = w.sites.find(s => s.id === m[1]), what = FIXTURE[m[2]!]; if (!site || !what) return;
  if (site.id !== p.siteId) return { text: `That is ${what} at ${site.name}. It is not ours; I only know it from passing.`, sourceIds: [site.id] };
  const users = w.people.filter(q => q.siteId === site.id && alive(w, q) && q.id !== p.id).slice(0, 3).map(q => q.name);
  return { text: `That is ${what} here at ${site.name}.${users.length ? ` ${list(users)} and I use it.` : ' I use it.'}`, sourceIds: [site.id] };
}

function organismKnot(w: NativeCivilization, p: NativePerson, id: string): KnotSpeech | undefined {
  const c = nativeConcepts(w).get(id); if (!c || c.kind !== 'organism') return;
  const here = c.siteIds.includes(p.siteId) || w.sites.some(s => s.id === p.siteId && c.siteIds.includes(s.ecologyId));
  const taught = p.stories.find(s => s.referent === id && s.kind === 'received');
  const teller = taught ? w.people.find(q => q.id === taught.fromId)?.name : undefined;
  if (taught) return { text: `That is ${c.describe}. I have it only by telling${teller ? `, from ${teller}` : '; I no longer have the teller’s name'}.`, sourceIds: [id, taught.episodeId] };
  return here ? { text: `That is ${c.describe}. It lives round here; I see it often, though I have no dealings with it.`, sourceIds: [id] } : undefined;
}

/** Ties to another person beyond shared work: blood, bond, one roof, one place, a telling passed on. */
export function personKnots(w: NativeCivilization, p: NativePerson, o: NativePerson): string[] {
  const out: string[] = [];
  if (p.parentIds?.includes(o.id)) out.push(`${o.name} is the one I came from.`);
  else if (o.parentIds?.includes(p.id)) out.push(`${o.name} is my own child.`);
  else if (p.parentIds?.length && o.parentIds?.some(x => p.parentIds!.includes(x))) out.push(`${o.name} and I share a parent.`);
  const bond = (w.bonds ?? []).find(b => (b.a === p.id && b.b === o.id) || (b.b === p.id && b.a === o.id));
  if (bond) out.push(bond.endedAt !== undefined ? `We were bound once, ${o.name} and I. That is over.` : `${o.name} and I are bound to each other.`);
  if (p.home && p.home === o.home) out.push('We sleep under the same roof.');
  else if (p.siteId === o.siteId) out.push(`${o.name} lives here at ${w.sites.find(s => s.id === p.siteId)?.name ?? 'this place'}.`);
  else { const at = w.sites.find(s => s.id === o.siteId)?.name; if (at) out.push(`${o.name} lives at ${at}, not here.`); }
  const told = p.stories.filter(s => s.kind === 'received' && s.fromId === o.id).length, heard = o.stories.filter(s => s.kind === 'received' && s.fromId === p.id).length;
  if (told) out.push(told > 1 ? 'They have told me things more than once.' : 'They told me something once, and I kept it.');
  if (heard) out.push('Some of what they know they had from me.');
  const aff = w.affinity?.[`${p.id}>${o.id}`] ?? 0;
  if (aff > 1) out.push('I am glad when they are near.'); else if (aff < -0.5) out.push('I do not go out of my way to see them.');
  if (!alive(w, o)) out.push('They are dead now.');
  return out;
}

/** Answer about a clicked thing or a person from this resident's knots, or undefined when no knot holds. */
export function knotSpeech(w: NativeCivilization, p: NativePerson, target: string): KnotSpeech | undefined {
  const o = w.people.find(q => q.id === target);
  if (o && o.id !== p.id) { const k = personKnots(w, p, o); return k.length ? { text: k.join(' '), sourceIds: [o.id] } : undefined; }
  return shelterKnot(w, p, target) ?? fixtureKnot(w, p, target) ?? organismKnot(w, p, target)
    ?? (/^rock:/.test(target) ? { text: 'Bare rock. Nothing grows there and no one goes there for anything.', sourceIds: [] }
      : /^reed:/.test(target) ? { text: 'Reeds at the water’s edge. The ground there is wet underfoot.', sourceIds: [] } : undefined);
}
