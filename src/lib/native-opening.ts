// The first opener comes from the resident's bounded, source-backed attention.
// Later accounts are read-time projections from lived biography and testimony.
import type { AccountSegment, NativeCivilization, NativePerson } from './native-civilization';
import { hash, rng } from './library';
import { lensOf } from './native-inner';
import { needOf } from './native-motive';
import { cravingOf, DIMS, DIM_WORD, supplyOf } from './native-taste';
import { thingName } from './native-voice';
import { nativeConcepts, plainThing } from './native-civilization';
import { livedOpening, linkedSpeech, ownContacts, contactSpeech, wantSpeech } from './native-lived-speech';
import { heritageOf } from './native-heritage';
import { chaptersOf } from './native-biography';
import { pursuitsOf } from './native-pursuit';
import { worthOf } from './native-ledger';

export interface Opening { /** The feeling-out: a question to the stranger, said first on its own. */ probe: AccountSegment[]; /** What is on their mind, said once the stranger has answered. */ segments: AccountSegment[]; /** who or what the question is about, so a reply can follow */ about?: string; sourceIds?: string[]; topic: 'lived' | 'person-warm' | 'person-sore' | 'taste' | 'food' | 'none'; skipped: boolean }
export interface AttentionCandidate { id: string; basin: 'focus' | 'local' | 'encounter'; score: number; segments: AccountSegment[]; sourceIds: string[] }
const aff = (w: NativeCivilization, a: string, b: string) => w.affinity?.[`${a}>${b}`] ?? 0;
const times = (n: number) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const LIFE_HORIZON = 5;

/** A bounded, source-backed horizon; only a resident's own attention, local experience, and held contacts enter it. */
export function attentionHorizon(w: NativeCivilization, p: NativePerson): AttentionCandidate[] {
  const candidates: AttentionCandidate[] = [], concepts = nativeConcepts(w);
  const add = (basin: AttentionCandidate['basin'], id: string, score: number, speech: { segments: AccountSegment[]; sourceIds: string[] }) => {
    if (score > 0) candidates.push({ id, basin, score, segments: speech.segments, sourceIds: speech.sourceIds });
  };
  const active = (id: string) => w.descent.radiation.nodes.some(n => n.id === id && n.extinctAt === undefined);
  const focus = p.interest;
  if (focus?.kind === 'concept' && concepts.has(focus.ref) && active(focus.ref)) {
    const word = thingName(w, p, focus.ref), text = `I keep coming back to ${word}; it has held my attention for a while now.`;
    add('focus', focus.ref, 2 + Math.min(1, focus.depth), linkedSpeech(w, text, [focus.ref], [{ text: word, target: focus.ref }]));
  }
  const local = Object.entries(p.ledger ?? {}).filter(([id, seen]) =>
    id.startsWith('life:') && seen.n > 0 && seen.t1 <= w.ticks && concepts.has(id) && active(id))
    .map(([id, seen]) => {
      const placeId = Object.entries(seen.at).sort((a, b) => b[1] - a[1])[0]?.[0];
      const place = w.sites.find(s => s.id === placeId);
      const word = thingName(w, p, id);
      const where = place ? ` at ${place.name}` : ' here';
      const first = seen.work > 1 ? `I keep returning to ${word}${where}.` : seen.work === 1 ? `I worked with ${word}${where}.` : `I have met ${word}${where} ${times(seen.n)}.`;
      const result = seen.work > 0
        ? seen.ok === seen.work ? 'The work has held each time.'
          : seen.ok > 0 ? 'Some days it holds; some it does not.'
            : 'I have not yet made it hold.'
        : seen.fed > 0 ? 'It has fed me when I needed it.'
          : 'I have not worked with it myself.';
      const speech = linkedSpeech(w, `${first} ${result}`, [id], [{ text: word, target: id }, ...(place ? [{ text: place.name, target: place.ecologyId }] : [])]);
      const age = Math.max(0, w.ticks - seen.t1);
      const pursuit = p.pursuit && seen.work > 0 ? 0.25 : 0;
      return { id, basin: 'local' as const, score: worthOf(p, id) + 0.6 / (1 + age / 960) + pursuit, segments: speech.segments, sourceIds: speech.sourceIds };
    }).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, 2);
  candidates.push(...local);
  const held = new Set(p.stories.filter(s => s.kind === 'witnessed').map(s => s.episodeId));
  const contacts = ownContacts(w, p).filter(e => held.has(e.id) && e.success && e.tick <= w.ticks)
    .sort((a, b) => b.tick - a.tick || a.id.localeCompare(b.id)).slice(0, 2);
  for (const event of contacts) {
    const age = Math.max(0, w.ticks - event.tick);
    add('encounter', event.id, 0.8 + 0.8 / (1 + age / 960), contactSpeech(w, p, event));
  }
  return candidates.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, LIFE_HORIZON);
}

/** Someone who cannot feel another person out goes straight to what they know. */
export function awkward(w: NativeCivilization, p: NativePerson): boolean { const l = lensOf(w, p); return (l['reflexivity'] + l['acuity']) / 2 < 0.28; }

export function openingOf(w: NativeCivilization, p: NativePerson, variant = 0): Opening {
  const raw = Math.max(0, Math.floor(variant));
  if (raw === 0) {
    const attention = attentionHorizon(w, p)[0];
    if (attention) return { probe: [], segments: attention.segments, sourceIds: attention.sourceIds, topic: 'lived', skipped: false };
    return { probe: [], segments: [], topic: 'none', skipped: true };
  }
  // Then her life in order, childhood first (native-biography.ts), then what reached her of those before her (native-heritage.ts), then her ordinary tellings.
  const life = [...chaptersOf(w, p), ...pursuitsOf(w, p).slice(0, 1).flatMap(x => x.lineage ? [x.lineage] : [])], past = heritageOf(w, p);
  if (raw >= 1 && raw <= life.length) { const c = life[raw - 1]!, sp = linkedSpeech(w, c.text, c.ids), about = c.who ?? sp.segments.find(x => x.target)?.target; return { probe: [], segments: sp.segments, ...(about ? { about } : {}), sourceIds: sp.sourceIds, topic: 'lived', skipped: false }; }
  if (raw - life.length >= 1 && raw - life.length <= past.length) { const h = past[raw - life.length - 1]!, sp = linkedSpeech(w, h.text, h.ids), about = sp.segments.find(x => x.target)?.target; return { probe: [], segments: sp.segments, ...(about ? { about } : {}), sourceIds: sp.sourceIds, topic: 'lived', skipped: false }; }
  const lived = livedOpening(w, p, Math.max(0, raw - 1 - life.length - past.length));
  if (lived) {
    const about = lived.segments.find(s => s.target)?.target;
    return { probe: [], segments: lived.segments, ...(about ? { about } : {}), sourceIds: lived.sourceIds, topic: 'lived', skipped: false };
  }
  const r = rng(hash(`${w.descent.seed}:${p.id}:opening:${Math.max(0, Math.floor(variant))}`)), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
  const segs: AccountSegment[] = [], add = (t: string, target?: string) => segs.push(target ? { text: t, target } : { text: t });
  if (awkward(w, p)) return { probe: [], segments: [], topic: 'none', skipped: true };
  const site = w.sites.find(s => s.id === p.siteId), eco = w.eco?.sites[p.siteId], need = needOf(w, p), l = lensOf(w, p);
  const live = w.people.filter(q => q.diedAt === undefined && q.id !== p.id);
  // 1. Feeling the stranger out: what a person wants to know first is what they most need to know.
  const probes: string[] = [];
  if (need?.need === 'food') probes.push('Have you eaten? You look as though you have come a way, and I have little to share.', 'Did you bring anything with you? I do not mean to ask, but I am short.');
  if (need?.need === 'bond' || (l['security'] ?? 0.5) < 0.4) probes.push('You are not from here. Are you staying long, or only passing?', 'I do not know your face. Will you sit a while?');
  if (need?.need === 'standing') probes.push('You are not one of ours. Who sent you, or did you come on your own?');
  if (eco && eco.surface < 0.2) probes.push(`It has been dry at ${site?.name ?? 'here'}. Was it dry where you came from?`);
  if (eco && eco.surface > 0.6) probes.push(`It has been wet at ${site?.name ?? 'here'}. Was it wet where you came from?`);
  probes.push('Which way did you come? I have not seen you here before.', 'You are not from here. How are you finding it?');
  add(pick(probes)); const probe = segs.splice(0);
  // 2. What is on their mind, from their own state.
  let topic: Opening['topic'] = 'none', about: string | undefined;
  const warm = live.map(q => ({ q, a: aff(w, p.id, q.id) })).filter(x => x.a >= 1).sort((a, b) => b.a - a.a)[0], sore = live.map(q => ({ q, a: aff(w, p.id, q.id) })).filter(x => x.a <= -0.5).sort((a, b) => a.a - b.a)[0];
  const t = p.taste ?? {}, top = DIMS.map(d => ({ d, v: t[d] ?? 0 })).sort((a, b) => b.v - a.v)[0], craved = cravingOf(w, p);
  const led = Object.entries(p.ledger ?? {}).filter(([k, s]) => k.startsWith('life:') && s.fed >= 2 && s.work > 0 && w.descent.radiation.nodes.some(n => n.id === k && n.extinctAt === undefined)).sort((a, b) => b[1].fed / (b[1].work + 1) - a[1].fed / (a[1].work + 1))[0];
  const c1 = (x: number) => Math.max(0, Math.min(1, x)), score = { warm: warm ? c1(warm.a / 5) * (need?.need === 'bond' ? 1.6 : 1) : 0, sore: sore ? c1(-sore.a / 2) * (need?.need === 'standing' ? 1.6 : 1.2) : 0, taste: craved ? c1(craved.c * 2) : top && top.v >= 0.15 ? c1(top.v * 1.5) : 0, food: led ? c1(0.25 + 0.3 * (led[1].fed / (led[1].work + 1))) * (need?.need === 'food' ? 2 : 1) : 0 };
  const ents = (Object.entries(score) as [keyof typeof score, number][]).filter(x => x[1] > 0), tot = ents.reduce((a, x) => a + x[1], 0); let at = r() * tot, best: [keyof typeof score, number] = ents[0] ?? ['warm', 0]; for (const x of ents) { at -= x[1]; if (at <= 0) { best = x; break; } }
  if (best[1] > 0) {
    if (best[0] === 'warm' && warm) {
      topic = 'person-warm'; about = warm.q.id; const bond = w.bonds?.some(b => !b.endedAt && ((b.a === p.id && b.b === warm.q.id) || (b.b === p.id && b.a === warm.q.id)));
      const met = w.episodes.filter(e => (e.actor === p.id && e.listener === warm.q.id) || (e.listener === p.id && e.actor === warm.q.id)).length;
      add(bond ? 'I will tell you what is on my mind. ' : pick(['I will tell you what is on my mind. ', 'Since you ask, there is someone. ']));
      add(warm.q.name, warm.q.id); add(bond ? ' and I have chosen to live as one household' : ` and I have come to be close${met > 1 ? `; we have spoken ${met > 6 ? 'a great deal' : times(met)}` : ''}`); add(bond ? '. ' : ', and I want to be closer. ');
      add(pick(['If you pass that way, will you say a good word for me? ', 'Would you speak to them for me? I am not sure how I stand. ']));
    } else if (best[0] === 'sore' && sore) {
      topic = 'person-sore'; about = sore.q.id; const failed = w.episodes.filter(e => !e.success && ((e.actor === p.id && e.listener === sore.q.id) || (e.listener === p.id && e.actor === sore.q.id))).length;
      const grudge = (w.lifeEvents ?? []).some(x => x.personId === p.id && x.other === sore.q.id && (x.kind === 'grievance' || x.kind === 'wound'));
      add(pick(['Let me warn you about someone. ', 'There is one I would keep away from, if I were you. '])); add(sore.q.name, sore.q.id);
      add(grudge ? ' has cost me, and I have not forgotten it. ' : failed ? ` and I have tried to work together ${times(failed)} and it came to nothing. ` : ' is someone I feel wary of; I have no shared work to tell you of. ');
      add(pick(['Do not take their word for anything until you have seen it yourself. ', 'If they come to you with a story, ask me first. ']));
    } else if (best[0] === 'taste') {
      const d = craved?.dim ?? top!.d; topic = 'taste'; const supply = supplyOf(w, p.siteId, d), at = supply ? w.sites.find(s => s.id === supply) : undefined;
      const sent = (w.demands ?? []).filter(x => x.by === p.id).at(-1), wasSent = p.sent;
      add(pick(['What is on my mind is food. ', 'I will tell you what I want. '])); add(`I have come to want ${DIM_WORD[d]}. `);
      if (wasSent) add('I am on my way to fetch it for someone who does not ask twice. '); else if (sent) { const c = w.people.find(q => q.id === sent.to); if (c) { add('I sent '); add(c.name, c.id); add(` for it${sent.done !== undefined ? ' and it came' : ' and I am waiting'}. `); } }
      else if (at) add(`The most of it is at ${at.name}, and I have not got there. `);
      add(pick(['Do you know where I could get more? ', 'Have you come across any? ']));
    } else if (best[0] === 'food' && led) {
      topic = 'food'; about = led[0]; add(pick(['I will tell you what I have got fond of. ', 'Let me tell you about something I have taken to. '])); { const nm = plainThing(thingName(w, p, led[0])); add(nm[0]!.toUpperCase() + nm.slice(1), led[0]); } add(` has fed me well for the work I put into it. `); add(pick(['Would you try some? ', 'Have you had it where you come from? ']));
    }
  }
  if (topic === 'none') add(pick(['I do not have much to say yet. What are you looking for here? ', 'Do you want to talk, or only to look? ']));
  return { probe, segments: segs, ...(about ? { about } : {}), topic, skipped: false };
}

// Not telling the player the same thing twice. What she has said to the player is in the player's notebook, each opening carrying a `unit:` mark of what it was; an opening whose mark
// is already there is passed over. When she has told it all she remarks on it, or her attention has gone to something else of her own (what she wants), and she does not repeat herself.
export const RECENT = 600;
/** What an opening is, by its words, so the same thing said again is known. */
export const unitOf = (o: Opening): string => `unit:${hash(o.segments.map(x => x.text).join('')) % 1000003}`;
/** The first opening, from `from` on, that she has not already told the player; -1 if she has told them all (within a bounded look). */
export function nextFresh(w: NativeCivilization, p: NativePerson, told: ReadonlySet<string>, from = 0, cap = 40): number {
  for (let v = Math.max(0, from); v <= cap; v++) { const o = openingOf(w, p, v); if (o.skipped || !o.segments.length) continue; if (!told.has(unitOf(o))) return v; }
  return -1;
}
/** When there is nothing untold: something of her own that has nothing to do with what she told (her wants), if not told yet, else a remark that she has said what she had. `since` is the ticks since she last spoke to the player. */
export function remarkOpening(w: NativeCivilization, p: NativePerson, told: ReadonlySet<string>, since: number | undefined): Opening {
  const recent = since !== undefined && since < RECENT, r = rng(hash(`${w.descent.seed}:${p.id}:remark:${told.size}:${recent ? 1 : 0}`));
  if (!recent) { const want = wantSpeech(w, p); const o: Opening = { probe: [], segments: want.segments, sourceIds: want.sourceIds, topic: 'lived', skipped: false }; if (want.segments.length && !told.has(unitOf(o))) return o; }
  const lines = recent ? ['We have only just spoken.', 'You are back already. I told you what I had.', 'Again so soon? Walk with me a while.'] : ['I have told you what I had to tell.', 'You again. I have nothing new for you today.', 'I have said all I have to say. Sit with me a while.'];
  return { probe: [], segments: [{ text: lines[Math.floor(r() * lines.length)]! }], sourceIds: [`remark:${p.id}`], topic: 'none', skipped: false };
}
