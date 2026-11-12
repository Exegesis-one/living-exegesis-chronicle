// Live bridge: attach biological inheritance when a resident enters a newly generated descent world,
// then accumulate actual co-present learning receipts on active ticks. No retroactive legacy repair.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash, rng } from './library';
import { channelUnits } from './signal-channels';
import type { ResidentDescent } from './descent-types';

export function growResidentDescent(s: AmnesiacState): AmnesiacState {
  const descent = s.descent, body = descent?.body, world = s.world;
  if (!descent || !body || !world) return s;
  const byId = new Map(s.characters.map(c => [c.id, c]));
  const characters = s.characters.map(c => {
    if (c.descent) return c;
    const parents = (c.kin?.parents ?? []).filter(id => byId.get(id)?.descent);
    const source = parents.map(id => byId.get(id)?.descent).find(d => !!d);
    const morphology = source?.morphology ?? descent.radiation.nodes.find(n => n.id === body.ancestorId)?.traits;
    const inherited: ResidentDescent = { ancestorId: source?.ancestorId ?? body.ancestorId, parentIds: parents, bornTick: world.ticks, ...(morphology ? { morphology: { ...morphology } } : {}), receipts: [] };
    return { ...c, descent: inherited };
  });
  if (world.ticks % 4 !== 0) return { ...s, characters };
  const chars = new Map(characters.map(c => [c.id, c]));
  for (const g of world.communities) {
    const present = g.residents.map(id => chars.get(id)).filter((c): c is CharacterCard => !!c && c.diedAt === undefined);
    if (present.length < 2) continue;
    const r = rng(hash(`${descent.seed}:${g.id}:learning:${world.ticks}`));
    const teacher = present[Math.floor(r() * present.length)], pupil = present[Math.floor(r() * present.length)];
    const word = descent.lexicon[Math.floor(r() * descent.lexicon.length)];
    if (!teacher || !pupil || teacher.id === pupil.id || !word || !pupil.descent) continue;
    const model = teacher.descent?.receipts.filter(x => x.referent === word.referent).at(-1)?.form ?? word.form.units;
    const previous = pupil.descent.receipts.filter(x => x.referent === word.referent).at(-1);
    const form = [...model], success = previous?.form.join('|') === model.join('|');
    const pool = channelUnits(body, word.form.channel);
    if (r() < 0.15 && pool.length > 1) form[0] = pool[Math.floor(r() * pool.length)] ?? form[0] ?? '';
    const episodeId = `learning:${g.id}:${world.ticks}:${pupil.id}`;
    if (pupil.descent.receipts.some(x => x.id === episodeId)) continue;
    chars.set(pupil.id, { ...pupil, descent: { ...pupil.descent, receipts: [...pupil.descent.receipts, { id: episodeId, episodeId,
      fromId: teacher.id, referent: word.referent, form, tick: world.ticks, success } ] } });
  }
  return { ...s, characters: characters.map(c => chars.get(c.id) ?? c) };
}

export function descentTopics(s: AmnesiacState, c: CharacterCard) {
  const world = s.descent, d = c.descent; if (!world || !d) return [];
  // Biological causes are supplied as evidence to the reader, never as the NPC's innate knowledge.
  return d.receipts.slice(-6).map(receipt => {
    const teacher = s.characters.find(p => p.id === receipt.fromId);
    const name = teacher?.entries.filter(e => e.field === 'Name').at(-1)?.value ?? receipt.fromId;
    const ref = world.records.find(n => n.id === receipt.referent);
    const label = ref?.domain === 'ecology' ? `${(ref.values['mobility'] ?? 0) > 0.3 ? 'moving' : 'rooted'} ${ref.parts.includes('matrix') ? 'latticed' : 'enclosed'} life` : ref?.process ?? receipt.referent;
    return { id: receipt.id, label, teacherId: teacher?.id, words: `At our hearth, ${name} showed me ${receipt.form.join(' ')} while we attended to ${label}. ${receipt.success ? 'I recognized the form they used.' : 'My earlier form did not match theirs; this is the one I received.'}`,
      source: `Received at active tick ${receipt.tick} from ${receipt.fromId}; referent ${receipt.referent}; episode ${receipt.episodeId}.` };
  });
}