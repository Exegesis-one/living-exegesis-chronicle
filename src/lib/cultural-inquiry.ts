import type { AmnesiacState, CharacterCard } from './amnesiac';
import { characterName } from './amnesiac';
import { parseSpeech } from './speech';
import { counterformInquiry, griefSpeech } from './counterform-speech';
import { adoptedReplicators, ancestryOf, originDescription, renderReplicator } from './replicators';
import { culturalAccount, REGIME_LABELS } from './cultural-apparatus';
export function culturalInquiry(s: AmnesiacState, c: CharacterCard, asked: string, previousId?: string): { body: string; id: string } | undefined {
  const grief = counterformInquiry(s, c, asked, previousId);
  if (grief) return grief;
  const act = parseSpeech(asked).act;
  if (['offer', 'threat', 'insult', 'request', 'trade', 'declaration', 'promise', 'confession'].includes(act)) return undefined;
  const q = asked.toLowerCase().trim(); const held = adoptedReplicators(s, c);
  const explicit = /^(?:what|which|tell me about)\b.*\b(?:practice|practices|custom|customs|local words|techniques|traditions)\b/.test(q) || /^how did you learn this practice/.test(q);
  const follow = !!previousId && /^(?:why|where did|who (?:taught|told)|how did|what changed|who disagrees|what was the origin|what kind of (?:reason|claim)|is (?:this|that) (?:a fact|binding|proof)|what does (?:this|that) establish)\b/.test(q);
  if (!explicit && !follow) return undefined;
  const node = held.find(n => n.id === previousId) ?? held.find(n => q.includes(renderReplicator(s, n).toLowerCase().replace(/[.!]$/, ''))) ?? (follow ? undefined : held[0]);
  if (!node) return { body: 'I cannot trace a transmitted practice from my own experience yet.', id: 'unknown' };
  if (follow && /^(?:what kind of (?:reason|claim)|is (?:this|that) (?:a fact|binding|proof)|what does (?:this|that) establish)\b/.test(q)) {
    const account = culturalAccount(s, c, node.id);
    if (account) return { id: node.id, body: `I keep it in the register of ${REGIME_LABELS[account.utterance.intent].toLowerCase()}. ${account.warrant.verdict === 'supported' ? 'Its original recorded scope has a ground; that does not extend it to every new case.' : account.warrant.verdict === 'not-inferential' ? 'Keeping the form does not make it proof of a cause or a right.' : 'I cannot establish this claim from its transmission alone.'}` };
  }
  // The generic ancestry branch must not turn a held grief form into eyewitness knowledge.
  if (node.domain === 'counterform' && node.payload.species === 'grief') return griefSpeech(s, c, node, follow);
  const position = c.cultural?.positions[node.id]; const fromId = position?.fromId;
  const source = fromId ? s.characters.find(p => p.id === fromId) : undefined;
  if (/who disagrees/.test(q)) {
    const rivals = s.characters.filter(p => p.diedAt === undefined && p.communityId === c.communityId && (p.cultural?.positions[node.id]?.rejection ?? 0) > 0.2);
    return { id: node.id, body: rivals.length ? `${rivals.map(p => characterName(p, 0)).join(', ')} have rejected this version. That is not proof that they are wrong.` : 'I know of no recorded rejection of this version among my neighbours.' };
  }
  if (follow || /^how did/.test(q)) {
    const chain = ancestryOf(s, node); const parents = node.parentIds.map(id => chain.find(n => n.id === id)).filter(n => n !== undefined);
    return { id: node.id, body: `${source ? `I received this version from ${characterName(source, 0)}. ` : node.parentIds.length > 1 ? 'I joined these received practices under strain. ' : 'This version begins with my own recorded practice or account. '}${parents.map(parent => `An earlier thread was: ${renderReplicator(s, parent)} `).join('')}Its recorded basis is ${originDescription(s, node).replace(/[.!]+$/, '')}.${node.domain === 'etiology' ? ' The explanation is a retelling, not evidence of its cause.' : ''}` };
  }
  return { id: node.id, body: `${renderReplicator(s, node)} ${source ? `I picked this version up from ${characterName(source, 0)}.` : 'This is the version I keep.'}${node.domain === 'etiology' ? ' I do not claim the explanation is proven.' : ''}` };
}