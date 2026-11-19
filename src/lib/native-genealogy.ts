// Genealogies of custom, read off what a world did: not one account laid on every place, but which of the candidate accounts the record actually supports, and how much, for each custom and for the world.
// The candidates come from the history of philosophy and anthropology, each with the conditions it needs (read here, never assumed): Boehm's sanction from below, Mauss and Nietzsche's debt, Nietzsche's ressentiment that binds the strong,
// Douglas's pollution and boundary, Girard's scapegoat, Foucault's discipline by archive and watching, Nietzsche and Freud's conscience turned inward, Hobbes-Rousseau's convention made law. A custom's purpose is not its origin
// (Nietzsche, Second Essay): the report keeps the first deed and each way it was met after, and when no one living was there to see the beginning the custom is kept because it is kept. Read-time only; scores are bounded engine posits.
import type { NativeCivilization } from './native-civilization';
import type { Norm, Response } from './native-deeds';
import { standingOf } from './native-power';

export type Account = 'sanction' | 'debt' | 'ressentiment' | 'pollution' | 'scapegoat' | 'discipline' | 'conscience' | 'convention';
export const ACCOUNTS: Record<Account, { who: string; says: string }> = {
  sanction: { who: 'Boehm', says: 'custom is held by the band acting together to deflate, shun and send off those who would dominate or take' },
  debt: { who: 'Mauss, Nietzsche (Second Essay)', says: 'guilt and obligation begin in what is owed, and punishment is the settling of an account' },
  ressentiment: { who: 'Nietzsche (First Essay)', says: 'the weak, who cannot act, call the strong\'s way evil and bind it' },
  pollution: { who: 'Douglas', says: 'what is out of its place is dangerous, and avoidance keeps the world sorted and safe' },
  scapegoat: { who: 'Girard', says: 'rivalry and dread are discharged on one made to bear the cause' },
  discipline: { who: 'Foucault', says: 'order is kept by watching and by the record, until each is watched by herself' },
  conscience: { who: 'Nietzsche, Freud', says: 'what could not be answered outward is turned inward, and a custom is heeded from within' },
  convention: { who: 'Hobbes, Rousseau', says: 'custom is a rule agreed and set down so that all are bound alike' },
};
const FUNCTION: Record<Response, string> = { ridicule: 'to take the pride out of the doer', shun: 'to mark who is outside', repair: 'to make good what was owed', expel: 'to be rid of the doer', hide: 'to spare the doer and the place', accuse: 'to lay the harm on someone' };
export interface Era { span: string; uses: Partial<Record<Response, number>>; function: string }
export interface CustomGenealogy { normId: string; kind: string; siteId: string; origin?: { t: number; actor?: string; by: string[] }; forgotten: boolean; eras: Era[]; uses: Partial<Record<Response, number>>; accounts: { account: Account; weight: number }[] }
const sdOf = (xs: number[]) => { if (!xs.length) return 0; const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); };

/** One custom's history: where it began, how it was met over time (its purposes shifting), whether anyone alive was there, and which accounts its record supports. */
export function genealogyOf(w: NativeCivilization, n: Norm): CustomGenealogy {
  const ch = n.chain ?? [], org = ch.find(c => c.e === 'origin'), uses: Partial<Record<Response, number>> = {};
  for (const c of ch) if (c.resp) uses[c.resp] = (uses[c.resp] ?? 0) + 1;
  const found = ch.filter(c => c.e === 'found'), thirds = [0, 1, 2].map(i => found.slice(Math.floor(i * found.length / 3), Math.floor((i + 1) * found.length / 3)));
  const eras: Era[] = thirds.filter(x => x.length).map((xs, i) => { const u: Partial<Record<Response, number>> = {}; for (const c of xs) if (c.resp) u[c.resp] = (u[c.resp] ?? 0) + 1; const top = (Object.entries(u) as [Response, number][]).sort((a, b) => b[1] - a[1])[0]?.[0]; return { span: ['at first', 'then', 'lately'][i] ?? '', uses: u, function: top ? FUNCTION[top] : '' }; });
  const alive = w.people.filter(p => p.diedAt === undefined), witness = org ? alive.some(p => p.bornAt !== undefined && p.bornAt < org.t) : true;
  const total = Object.values(uses).reduce((a, b) => a + b, 0) || 1, share = (r: Response) => (uses[r] ?? 0) / total, debts = (w.mores?.debts ?? []).filter(d => w.mores?.deeds.find(x => x.id === d.deedId)?.siteId === n.siteId);
  const paid = debts.length ? debts.filter(d => d.paid >= d.owed).length / debts.length : 0, here = alive.filter(p => p.siteId === n.siteId);
  const accounts: { account: Account; weight: number }[] = ([
    ['sanction', share('ridicule') + share('shun') + share('expel')], ['debt', share('repair') + 0.5 * paid], ['pollution', n.kind === 'befoul' || n.kind === 'infect' ? 0.5 + 0.3 * n.strength : 0],
    ['scapegoat', share('accuse') + (n.kind === 'accuse' ? 0.5 : 0)], ['discipline', share('hide') * 0.6 + (n.strength > 0.5 && n.times > 3 ? 0.2 : 0)],
    ['conscience', here.length ? here.reduce((t, p) => t + (p.guilt ?? 0), 0) / here.length * 2 : 0], ['convention', (w.codex ?? []).some(t => t.kind === 'law' && t.siteId === n.siteId) ? 0.3 : 0],
  ] as [Account, number][]).map(([account, weight]) => ({ account, weight: +Math.min(1, weight).toFixed(2) })).filter(x => x.weight > 0.05).sort((a, b) => b.weight - a.weight);
  return { normId: n.id, kind: n.kind, siteId: n.siteId, ...(org ? { origin: { t: org.t, ...(org.actor ? { actor: org.actor } : {}), by: org.by ?? [] } } : {}), forgotten: !witness && n.strength > 0.2, eras, uses, accounts };
}
export interface BasinEntry { account: Account; score: number; present: boolean; evidence: string }
/** Which genealogies this world's record supports, and how much (not one, a mixture); the conditions each needs are measured here. */
export function genealogyBasin(w: NativeCivilization): BasinEntry[] {
  const md = w.mores, out: BasinEntry[] = [], alive = w.people.filter(p => p.diedAt === undefined), deeds = md?.deeds ?? [], found = deeds.filter(d => d.found), c = (x: number) => Math.max(0, Math.min(1, x));
  const resp = (r: Response) => found.filter(d => d.response === r).length, ft = Math.max(1, found.length), debts = md?.debts ?? [], stand = alive.map(p => standingOf(w, p)), med = [...stand].sort((a, b) => a - b)[Math.floor(stand.length / 2)] ?? 0;
  const strongDoers = found.filter(d => { const p = w.people.find(x => x.id === d.actor); return p ? standingOf(w, p) > med : false; }).length, low = alive.filter(p => standingOf(w, p) <= med), resentLow = low.length ? low.reduce((t, p) => t + (p.resent ?? 0), 0) / low.length : 0;
  const hiddenLater = deeds.filter(d => d.hidden && d.found).length, hidden = deeds.filter(d => d.hidden).length;
  const add = (account: Account, score: number, evidence: string) => out.push({ account, score: +c(score).toFixed(2), present: score >= 0.15, evidence });
  add('sanction', (resp('ridicule') + resp('shun') + resp('expel')) / ft * (1 - c(sdOf(stand))), `${resp('ridicule')} shamed, ${resp('shun')} shunned, ${resp('expel')} put out of ${found.length} found`);
  add('debt', 0.5 * resp('repair') / ft + 0.5 * (debts.length ? debts.filter(d => d.paid >= d.owed).length / debts.length : 0), `${debts.filter(d => d.paid >= d.owed).length} of ${debts.length} debts paid (${debts.filter(d => d.by === 'conscience').length} unasked)`);
  add('ressentiment', resentLow * (strongDoers / ft) * (1 + c(sdOf(stand))), `${strongDoers} of ${found.length} found deeds were by the above-median; the lower half holds ${resentLow.toFixed(2)} resentment`);
  add('pollution', (md?.norms ?? []).filter(n => n.kind === 'befoul' || n.kind === 'infect').reduce((t, n) => t + n.strength, 0) / Math.max(1, (md?.norms ?? []).length), `customs of cleanliness: ${(md?.norms ?? []).filter(n => n.kind === 'befoul' || n.kind === 'infect').length}`);
  add('scapegoat', (resp('accuse') + deeds.filter(d => d.kind === 'accuse').length) / Math.max(1, deeds.length) * 3, `${deeds.filter(d => d.kind === 'accuse').length} named for sickness no one could trace`);
  const recs = (w.keeps ?? []).filter(k => k.content === 'law' || k.content === 'myth').length, laws = (w.codex ?? []).filter(t => t.kind === 'law').length, lawsKept = (w.keeps ?? []).filter(k => k.content === 'law').length, unasked = debts.filter(d => d.by === 'conscience').length;
  add('discipline', (hidden ? hiddenLater / hidden : 0) * 0.6 + c(recs / Math.max(10, alive.length * 4)) * 0.4, `${hidden} kept quiet, ${hiddenLater} came out later; ${recs} records of law or myth kept for ${alive.length} living`);
  add('conscience', alive.reduce((t, p) => t + (p.guilt ?? 0), 0) / Math.max(1, alive.length) * 4 + unasked / Math.max(3, debts.length) * 2, `${alive.filter(p => (p.guilt ?? 0) > 0.1).length} bear guilt now; ${unasked} of ${debts.length} debts paid unasked`);
  add('convention', c(laws / Math.max(4, alive.length / 5)) * 0.5 * (laws ? c(lawsKept / laws) : 0) + (found.length ? 0.5 * c(found.filter(d => d.response === 'repair' || d.response === 'expel').length / ft) : 0), `${laws} laws, ${lawsKept} kept; ${found.filter(d => d.response === 'repair' || d.response === 'expel').length} found deeds met by settlement or expulsion`);
  return out.sort((a, b) => b.score - a.score);
}
