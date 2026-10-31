// Bodily habits are interpretations of one's own childhood, not inherited rules or universal proofs.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { BeliefNode } from './belief-web';
import { incidentsOf } from './upbringing';

export function incidentBeliefs(s: AmnesiacState, c: CharacterCard): BeliefNode[] {
  return incidentsOf(s, c).map((inc, i) => ({
    id: `incident:${c.id}:${i}`, layer: 'periphery', claim: inc.quirk.replace(/[.]+$/, ''),
    ground: { kind: 'witnessed', text: `when I was ${inc.age}, I ${inc.text.replace(/[.]+$/, '')}` },
    confidence: 0.85, dependsOn: [],
  }));
}

/** Only the closed incident grammar is inflected; source records and named peers stay untouched. */
export function bodilyClaim(claim: string): string {
  const verbs: Record<string, string> = { tests: 'test', sniffs: 'sniff', goes: 'go', owes: 'owe', keeps: 'keep', squints: 'squint', trusts: 'trust', smiles: 'smile', has: 'have', talks: 'talk', haggles: 'haggle', hoards: 'hoard', splits: 'split', notices: 'notice', counts: 'count', carries: 'carry', settles: 'settle', hesitates: 'hesitate', pauses: 'pause', repeats: 'repeat', 'over-pays': 'over-pay' };
  const personal = claim.replace(/\bthey\b/g, 'I').replace(/\btheir\b/g, 'my').replace(/\bthem\b/g, 'me').replace(/\bthemselves\b/g, 'myself');
  return 'I ' + personal.replace(/(^|\band |\band still |\band always |\band never |\band only )([a-z-]+)\b/g, (all, lead: string, verb: string) => `${lead}${verbs[verb] ?? verb}`)
    .replace(/^I quietly repeats\b/, 'I quietly repeat').replace(/^I still talks\b/, 'I still talk').replace(/^I always splits\b/, 'I always split');
}

const terms = (t: string) => [...new Set((t.toLowerCase().match(/[a-z]+/g) ?? []).filter(w => w.length >= 3 && !new Set(['why', 'how', 'what', 'when', 'who', 'does', 'you', 'your', 'that', 'this', 'with', 'the', 'any', 'and', 'before', 'always', 'still', 'habit', 'habits', 'quirk', 'quirks']).has(w)).map(w => w.replace(/s$/, '')))];
export interface BodilyReply { body: string; node: BeliefNode }

/** Explicit habits or a previously named incident only: no arbitrary childhood answer to bare "why?". */
export function bodilyReply(s: AmnesiacState, c: CharacterCard, input: string, prior?: { id?: string | undefined; reply?: string | undefined }): BodilyReply | undefined {
  const text = input.toLowerCase().replace(/[’‘]/g, "'").trim();
  const nodes = incidentBeliefs(s, c);
  const generic = /\b(your (habits?|quirks?)|do you have (any )?(habits?|quirks?)|what (habits?|quirks?)|why do you do that)\b/.test(text);
  const inquiry = /^(why|how|what|when|who|where|do you|did you|can you|would you|tell me)\b/.test(text);
  const follow = /^(why( is that| do you do that)?|how so|how do you know|what happened|who (was there|helped|was with you|taught you)|when( was that| did (it|that) happen)?|how old( were you)?)[?.!]*$/.test(text)
    || /^(what would change your mind|would you change|does that (prove|mean))\b/.test(text);
  if (!inquiry) return undefined;
  const query = terms(text);
  const scored = nodes.map(node => ({ node, score: query.filter(w => terms(node.claim).includes(w)).length })).sort((a, b) => b.score - a.score);
  const match = scored[0];
  const previous = nodes.find(n => n.id === prior?.id) ?? nodes.find(n => prior?.reply?.includes(n.claim) || prior?.reply?.includes(bodilyClaim(n.claim)));
  const node = match && match.score >= 2 ? match.node : follow && previous ? previous : generic && !/why do you do that/.test(text) ? nodes[0] : undefined;
  if (!node) return undefined;
  const incident = incidentsOf(s, c)[nodes.indexOf(node)];
  if (!incident) return undefined;
  const habit = bodilyClaim(node.claim);
  const event = node.ground.text.replace(/^./, ch => ch.toUpperCase());
  let body = `${habit}. ${event}. That stayed with me.`;
  if (/\b(change your mind|change|prove|everyone|always true|certain)\b/.test(text)) body = `${event}. That explains my habit, not what must happen to everyone. I would need to see for myself that doing things differently was safe.`;
  else if (/^(who|did .*teach)|\b(taught you|teach you)\b/.test(text)) {
    const peer = incident.withId ? s.characters.find(x => x.id === incident.withId) : undefined;
    const name = peer ? [...peer.entries].reverse().find(e => e.field === 'Name')?.value : undefined;
    body = `${name ? `${name} was there with me.` : 'I remember what happened better than everyone who was there.'} ${event}. Nobody taught me the habit; it followed from that.`;
  } else if (/^(when|how old)\b/.test(text)) body = `I was ${incident.age}, in year ${incident.year}. ${event}.`;
  else if (/^(why|how do you know|what happened)\b/.test(text)) body = `${event}. Since then, ${habit}. One childhood incident is not proof of a rule for everyone; it is why I do it.`;
  return { body, node };
}