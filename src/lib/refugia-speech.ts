// Read-time encounter forms from actual holdings, not a second cultural simulation.
import { characterName, chronicleYear, type AmnesiacState, type CharacterCard } from './amnesiac';
import { adoptedReplicators, renderReplicator, tradeOf, type CulturalReplicator } from './replicators';
import { griefPhrase, griefSpeech } from './counterform-speech';
import { parseSpeech } from './speech';
import { definitionAsked } from './dictionary';
import { performanceProvenance } from './oral-mnemonics';

export interface RefugeForm {
  id: string;
  medium: 'sound' | 'household' | 'workshop';
  phrase: string;
  body: string;
}
const plain = (t: string) => t.replace(/[“”"]/g, '').replace(/[.!?]+$/, '').trim().toLowerCase();
function project(s: AmnesiacState, n: CulturalReplicator): RefugeForm | undefined {
  if (n.domain === 'etiology' && n.payload.oral) {
    const phrase = renderReplicator(s, n);
    return { id: n.id, medium: 'sound', phrase, body: `I keep these words: “${phrase}”` };
  }
  if (n.domain === 'counterform' && n.payload.medium === 'sound') {
    const phrase = n.payload.species === 'grief' ? griefPhrase(n) : `${n.payload.mode}: ${n.payload.subject}.`;
    return { id: n.id, medium: 'sound', phrase, body: `I keep the refrain: “${phrase}”` };
  }
  if (n.domain === 'ritual' && n.payload.participation !== 'neighbours') {
    const custom = s.world?.communities.find(g => g.id === n.payload.communityId)?.customs[n.payload.customIndex];
    if (!custom?.text.trim()) return undefined;
    const workshop = n.payload.participation === 'craft';
    return { id: n.id, medium: workshop ? 'workshop' : 'household', phrase: custom.text,
      body: `${workshop ? 'In the workshop' : 'At home'}, I keep this: “${custom.text}”` };
  }
  if (n.domain === 'technique') {
    const phrase = renderReplicator(s, n);
    return { id: n.id, medium: 'workshop', phrase, body: `My hands keep the habit: “${phrase}”` };
  }
  return undefined;
}
/** These are refuge-capable settings, not proof that a form was ever suppressed. */
export function refugeForms(s: AmnesiacState, c: CharacterCard): RefugeForm[] {
  if (c.diedAt !== undefined) return [];
  const heard: RefugeForm[] = (c.oralReceipts ?? []).filter(r => r.accepted).map(r => ({ id: r.nodeId, medium: 'sound', phrase: r.words, body: `${r.performance ? `I carry the ${r.performance.kind === 'nursery' ? 'nursery words' : r.performance.kind === 'work' ? 'work chant' : r.performance.kind === 'mourning' ? 'lament' : 'festival refrain'}` : 'I keep these words'}: “${r.words}”` }));
  const held = adoptedReplicators(s, c).filter(n => n.domain !== 'technique' || n.payload.trade === tradeOf(c))
    .flatMap(n => { const form = project(s, n); return form ? [form] : []; });
  return [...heard, ...held.filter(f => !heard.some(h => h.id === f.id))];
}
export const refugeQuestion = (form: RefugeForm) => `What do you mean by “${form.phrase}”?`;
export function refugeInPassing(s: AmnesiacState, c: CharacterCard): RefugeForm | undefined {
  const forms = refugeForms(s, c);
  // Sound and private customs must not be buried beneath ubiquitous work techniques.
  return forms.find(f => f.medium === 'sound') ?? forms.find(f => f.medium === 'household') ?? forms[0];
}
export function refugeInquiry(s: AmnesiacState, c: CharacterCard, asked: string, previousId?: string): { id: string; body: string; phrase: string } | undefined {
  if (definitionAsked(asked)) return undefined;
  if (['offer', 'threat', 'insult', 'request', 'trade', 'declaration', 'promise', 'confession'].includes(parseSpeech(asked).act)) return undefined;
  const q = plain(asked), forms = refugeForms(s, c);
  const quoted = asked.match(/[“"]([^”"]+)[”"]/)?.[1];
  const named = quoted ? forms.filter(f => plain(f.phrase) === plain(quoted)) : [];
  const active = forms.find(f => f.id === previousId);
  const follow = !!active && /^(?:why|how do you know(?: that)?|who (?:taught|told|passed).*|how did you learn this practice|what (?:changed|was the origin|does (?:it|this|that) mean)|where did (?:it|this|that).*|tell me more)$/.test(q);
  const medium = /^(?:what|which|tell me about)\b.*\b(?:rhymes?|refrains?|lullabies|songs?)\b/.test(q) ? 'sound'
    : /^(?:what|which|tell me about)\b.*\bhousehold (?:sayings?|customs?|habits?)\b/.test(q) ? 'household'
    : /^(?:what|which|tell me about)\b.*\bworkshop habits?\b/.test(q) ? 'workshop' : undefined;
  // Quoting is referent selection only for a question, never an assertion about that form.
  const namedQuestion = named.length > 0 && /^(?:what do you mean|why|who|how|where|tell me about)\b/.test(q);
  if (!namedQuestion && !follow && !medium) return undefined;
  if (namedQuestion && named.length > 1 && !named.some(f => f.id === previousId)) return { id: 'unknown', phrase: quoted ?? '', body: 'I keep more than one version of those words. Which one do you mean?' };
  const form = namedQuestion ? named.find(f => f.id === previousId) ?? named[0] : follow ? active : forms.find(f => f.medium === medium);
  if (!form) return { id: 'unknown', phrase: '', body: 'I have no such form in my own keeping.' };
  const node = adoptedReplicators(s, c).find(n => n.id === form.id);
  if (!node) {
    const r = c.oralReceipts?.find(r => r.nodeId === form.id && r.accepted);
    const giver = s.characters.find(p => p.id === r?.fromId);
    return r ? { id: form.id, phrase: form.phrase, body: `${form.body} ${giver ? characterName(giver, 0) : 'A giver whose name is lost'} told me in year ${r.year}. I remember that telling, not the original event.` } : undefined;
  }
  // First encounter gives the performance, not the archaeological answer.
  if (medium && !namedQuestion && !follow) return { ...form };
  if (node.domain === 'counterform' && node.payload.species === 'grief') return { id: form.id, phrase: form.phrase,
    body: griefSpeech(s, c, node, true, /^(?:who|how do you know|where)/.test(q)).body };
  if (node.domain === 'etiology' && node.payload.oral) {
    const receipt = c.oralReceipts?.find(r => r.nodeId === node.id);
    const giver = s.characters.find(p => p.id === receipt?.fromId);
    const remembered = node.originPersonId === c.id;
    return { id: form.id, phrase: form.phrase, body: `${form.body} ${receipt ? `${giver ? characterName(giver, 0) : 'A giver whose name is lost'} told me this in year ${receipt.year}.${receipt.performance ? ` ${performanceProvenance(receipt.performance)}.` : ''}` : remembered ? 'I witnessed the event behind my version.' : 'No actual telling is recorded for me.'} ${node.payload.oral.explanation === 0 ? 'I keep the connection, not its explanation.' : 'These words are a reading of what happened, not proof of why it happened.'}` };
  }
  const position = c.cultural?.positions[node.id];
  const source = s.characters.find(p => p.id === position?.fromId);
  const receipt = source && position && position.tick >= node.tick && position.tick <= (s.world?.ticks ?? 0)
    && (source.diedAt === undefined || position.tick < source.diedAt)
    && (c.kin?.bornYear === undefined || c.kin.bornYear <= chronicleYear(position.tick));
  const pedigree = receipt && source ? `${characterName(source, 0)} passed me this version. That tells you where I received it, not its first purpose.`
    : node.contributorId === c.id ? 'This is my own recorded version. That does not establish the first purpose of every older form.'
    : 'I know the present form; I have no reliable giver recorded for it.';
  return { id: form.id, phrase: form.phrase, body: `${form.body} ${pedigree} ${/^what changed/.test(q) ? 'Earlier versions need tracing; I cannot speak for the whole chain.' : 'Keeping a form does not prove its explanation.'}` };
}