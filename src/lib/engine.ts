import { STAT_KEYS, type Character, type GameState, type Stats, type Evidence, type Deduction } from './game-types';
import { drawPassages, hash, motifs, passageForMotif, rng, type Motif } from './library';
export const SAVE_KEY = 'exegesis.save.v2';
export const LEGACY_SAVE_KEY = 'exegesis.save.v1';
export const CAMPAIGNS = { kormoraunt: { name: 'Veins of Kormoraunt' }, random: { name: 'An Unwritten World' } } as const;
export type CampaignKey = keyof typeof CAMPAIGNS;
export const ASPECTS = ['agent', 'relic', 'site', 'motive'] as const;
const THEMES: Record<(typeof ASPECTS)[number], Motif> = { agent: 'power', relic: 'memory', site: 'water', motive: 'faith' };
const OPTIONS = {
 agent: ['The Tide Magistrate', 'The Maskmaker', 'The Ferryman'],
 relic: ['The Ashen Urn', 'The Mirror of Names', 'The Drowned Bell'],
 site: ['The Salt Archive', 'The Sunken Shrine', 'The Veins'],
 motive: ['To preserve a forgotten god', 'To erase a forbidden debt', 'To bind the city to the tides'],
};
export function emptyState(campaign: string, seed = Math.floor(Math.random() * 1e9)): GameState {
 return { version: 2, seed, campaign, worldName: '', protagonist: '', chapter: 0, chapterTitle: '', turn: 0, revelation: { type: '', truth: '', clues: [] }, revelationFound: false, proximity: 0, currentLocation: '', characters: [], places: [], knownFacts: [], falseTheories: [], playerTheories: [], annotations: [], consequences: [], transformation: null, suggestions: [], log: [], pastRevelations: [], evidence: [], pinned: [], mystery: null };
}
function character(name: string, kind: Character['kind'], role: string, seed: number): Character {
 const r = rng(seed); const stats = Object.fromEntries(STAT_KEYS.map(k => [k, 30 + Math.floor(r() * 45)])) as Stats;
 return { name, kind, role, traits: [kind === 'statue' ? 'ancient' : 'watchful', 'divided loyalties'], belief: 'The past belongs to whoever records it.', goal: 'Keep the city from repeating its mistakes.', secret: '', contradiction: 'Remembers the night, but distrusts its own memory.', memories: [], condition: kind === 'statue' ? 'Salt gathers in the eyes' : 'Waiting beneath a paper lantern', knows: 'One fragment of the disappearance', doesNotKnow: 'The whole chain of events', relationship: 'A stranger to you', bias: kind === 'statue' ? 'Stone remembers rituals better than faces.' : '', theory: 'Nothing lost is truly gone.', stats, history: [] };
}
export function beginChapter(prev: GameState): GameState {
 if (prev.chapter && !prev.revelationFound) return prev;
 const s = structuredClone(prev);
 const passages = drawPassages(7, hash(`${s.seed}:${s.chapter + 1}`));
 const seed = hash(passages.map(p => `${p.cite}:${motifs(p.text).join(',')}`).join('|')), r = rng(seed);
 if (s.chapter) s.pastRevelations.push({ chapter: s.chapter, title: s.chapterTitle, truth: s.revelation.truth });
 s.chapter++; s.turn++; s.revelationFound = false; s.proximity = 0; s.evidence = []; s.pinned = []; s.knownFacts = []; s.playerTheories = [];
 const choose = (k: keyof Deduction) => OPTIONS[k][Math.floor(r() * OPTIONS[k].length)] ?? OPTIONS[k][0] ?? '';
 const solution: Deduction = { agent: choose('agent'), relic: choose('relic'), site: choose('site'), motive: choose('motive') };
 s.mystery = { solution, options: structuredClone(OPTIONS) };
 s.worldName = s.campaign === 'kormoraunt' ? 'Kormoraunt' : `${['Nacre', 'Morrow', 'Vesper'][Math.floor(r() * 3)]} of the Black Water`;
 s.protagonist = s.protagonist || 'The Inkkeeper’s Child';
 s.chapterTitle = ['The Stain and the Witness', 'An Unburied Name', 'The Ministry of Lost Things'][Math.floor(r() * 3)] ?? 'The Stain';
 s.revelation = { type: 'conspiracy', truth: `${solution.agent} used ${solution.relic} at ${solution.site} ${solution.motive.toLowerCase()}.`, clues: [] };
 s.characters = [character('The Tide Magistrate', 'character', 'Keeper of the official account', seed), character('The Maskmaker', 'character', 'Dealer in borrowed faces', seed + 1), character('The Ferryman', 'character', 'Last boat on the black water', seed + 2), character('The Stone Grandmother', 'statue', 'Witness to the relic', seed + 3), character('The Lantern Saint', 'statue', 'Witness to the hidden motive', seed + 4), character('The Blind Heron', 'statue', 'An unreliable witness', seed + 5)];
 const names = ['Father’s Workshop', 'The Salt Archive', 'The Sunken Shrine', 'The Veins'];
 s.places = [{ name: s.worldName, scale: 'city', type: 'city', description: 'A cliff city of masks, rooftop gardens and speaking stone.', history: 'The city was built above a drowned settlement.', occupants: 'Guilds, pilgrims, and the Ministry of Tides', secret: '', x: 50, y: 50, parent: null, discoveredTurn: s.turn }, ...names.map((name, i) => ({ name, scale: 'building' as const, type: ['workshop', 'library', 'shrine', 'tunnel'][i] ?? 'building', description: ['A black stain spreads across the abandoned workbench.', 'Ledgers hang above a floor marked by the tide.', 'Lanterns burn beneath the waterline.', 'Narrow passages join the foundations of the city.'][i] ?? '', history: 'Its official history has been revised.', occupants: 'A witness waits nearby', secret: '', x: 20 + i * 20, y: 30 + (i % 2) * 35, parent: s.worldName, discoveredTurn: s.turn }))];
 s.currentLocation = names[0] ?? '';
 s.falseTheories = ['The Blind Heron insists your father sailed away. No boat is missing.', 'The Ministry calls the stain an accident. The locks were opened from within.'];
 s.suggestions = ['Inspect the stain', 'Question The Stone Grandmother', 'Visit The Salt Archive', 'Question The Lantern Saint'];
 s.log.push({ kind: 'system', text: `Chapter ${s.chapter} — ${s.chapterTitle}` }, ...passages.map(p => ({ kind: 'passage' as const, text: p.text, cite: p.cite })), { kind: 'narration', text: `Your father’s tools are still warm. A black stain fills the grain of his workbench; beside it, a strip of official sealing paper has been torn in two.\n\nBeyond the shutters, ${s.worldName} descends toward black water. The Stone Grandmother remembers an object; the Lantern Saint remembers a prayer. Neither remembers a whole night. Somewhere in the Salt Archive, a tide register survives.\n\nSeven scraps of old books lie on the bench. Their images will lend names and meanings to what you uncover, but a printed sentence is not, by itself, proof.` });
 return s;
}
function addEvidence(s: GameState, aspect: Evidence['aspect']) {
 if (!s.mystery || s.evidence.some(e => e.aspect === aspect)) return 'You return to the same fragment. Its evidence is already in your ledger.';
 const value = s.mystery.solution[aspect]; const passage = passageForMotif(THEMES[aspect], hash(`${s.seed}:${s.chapter}:${aspect}`));
 const facts = { agent: `The wax seal in the stain belongs to ${value}.`, relic: `The Stone Grandmother describes ${value}, carried beneath a covered lantern.`, site: `The tide register records a midnight delivery to ${value}.`, motive: `The Lantern Saint recalls the vow: “${value}.”` };
 const fact = facts[aspect]; s.evidence.push({ id: `${s.chapter}:${aspect}`, aspect, value, fact, passage }); s.knownFacts.push(fact);
 s.proximity = s.evidence.length * 20;
 s.log.push({ kind: 'passage', text: passage.text, cite: passage.cite });
 return `${fact}\n\nYou place this witness beside the book’s image of ${THEMES[aspect]}. The quotation is a lens; the ${aspect === 'agent' ? 'seal' : 'witness'} is the evidence.`;
}
export function takeTurn(prev: GameState, action: string): GameState {
 if (!action.trim() || !prev.mystery || prev.revelationFound) return prev;
 const s = structuredClone(prev); s.turn++; s.log.push({ kind: 'player', text: action }); const t = action.toLowerCase(); let text = '';
 const person = s.characters.find(c => t.includes(c.name.toLowerCase()));
 const destination = s.places.find(p => p.scale === 'building' && t.includes(p.name.toLowerCase()));
 if (person && /question|speak|talk|trust|threat|doubt|worship|bribe/.test(t)) {
  person.history = [...person.history, { ...person.stats }].slice(-12);
  const hostile = /threat|doubt|accuse/.test(t); person.stats.trust = Math.max(0, Math.min(100, person.stats.trust + (hostile ? -8 : 6))); person.stats.fear = Math.max(0, Math.min(100, person.stats.fear + (hostile ? 10 : -3)));
  person.relationship = hostile ? 'Wary of your accusations' : 'Recognises your patient attention';
  person.memories = [...person.memories, action].slice(-8);
  if (/worship/.test(t)) person.stats.spiritual = Math.min(100, person.stats.spiritual + 8);
  if (person.name === 'The Stone Grandmother') text = addEvidence(s, 'relic');
  else if (person.name === 'The Lantern Saint') text = addEvidence(s, 'motive');
  else if (person.name === 'The Blind Heron') text = '“He sailed away,” says the heron. “Or it was someone wearing his face.” Its tale contradicts the empty harbour ledger. You record testimony, not proof.';
  else text = person.stats.trust >= 55 ? `“Search the seal in the workshop. Read the tide register at the Salt Archive,” ${person.name} says. “Do not mistake a rumour for a witness.”` : `“I will not give you a name on a stranger’s word,” ${person.name} says. The covered lantern trembles. Another patient conversation may soften this refusal.`;
 } else if (destination && /travel|visit|go|enter/.test(t)) { s.currentLocation = destination.name; text = `You reach ${destination.name}. ${destination.description}`; }
 else if (/inspect|search|investigate|examine/.test(t)) { if (s.currentLocation === 'Father’s Workshop') text = addEvidence(s, 'agent'); else if (s.currentLocation === 'The Salt Archive') text = addEvidence(s, 'site'); else text = 'You find tide marks and old offerings, but no new witness. The Salt Archive keeps the delivery record; the two statues remember the relic and the vow.'; }
 else if (/become.*(stone|statue)/.test(t)) { s.transformation = 'Stone-skinned reader'; text = 'You press your palms against the shrine. Salt hardens beneath your skin. The statues now call you kin; your human witnesses keep their distance.'; s.characters.forEach(c => { c.stats.trust = Math.max(0, Math.min(100, c.stats.trust + (c.kind === 'statue' ? 12 : -12))); }); s.consequences.push('You took the stone vow.'); }
 else if (/worship|found.*religion/.test(t)) { text = 'You give the stain a shrine and a name. A handful of pilgrims gathers; the Ministry records your new cult.'; s.consequences.push('A cult of the black stain has been founded.'); }
 else if (/burn|destroy/.test(t)) { text = 'You burn a blank offering in the brazier. The witnesses recoil; the evidence already copied in your ledger survives.'; s.characters.forEach(c => { c.stats.fear = Math.min(100, c.stats.fear + 10); }); s.consequences.push('The witnesses remember your fire.'); }
 else if (/read aloud|interpret/.test(t)) { const themes = motifs(t); const theme = themes[0]; text = theme ? `Your reading lends the scene an image of ${theme}. ${theme === 'faith' ? 'The pilgrims bow their heads.' : theme === 'water' ? 'The ferryman listens from the stair.' : theme === 'memory' ? 'The statues turn toward the remembered name.' : 'The magistrate closes the ledger.'} No new evidence follows from a quotation alone.` : 'The words remain ambiguous. You copy the interpretation into the margin; it does not establish a new fact.'; s.characters.forEach(c => { c.stats.curiosity = Math.min(100, c.stats.curiosity + 3); }); }
 else { text = 'No witness can resolve that action. The stain can be inspected; the statues can be questioned; the Archive can be visited and searched. Your words remain in the chronicle, without changing the facts.'; }
 s.log.push({ kind: 'narration', text }); s.log = s.log.slice(-200); return s;
}
export function pinEvidence(prev: GameState, id: string): GameState { if (!prev.evidence.some(e => e.id === id)) return prev; return { ...prev, pinned: prev.pinned.includes(id) ? prev.pinned.filter(x => x !== id) : [...prev.pinned, id] }; }
export function submitDeduction(prev: GameState, deduction: Deduction): GameState {
 if (!prev.mystery || prev.revelationFound) return prev;
 const s = structuredClone(prev); s.turn++;
 const supported = ASPECTS.filter(k => deduction[k] === s.mystery?.solution[k] && s.evidence.some(e => e.aspect === k && e.value === deduction[k] && s.pinned.includes(e.id)));
 const theory = `${deduction.agent} / ${deduction.relic} / ${deduction.site} / ${deduction.motive}`;
 s.playerTheories.push(theory); s.log.push({ kind: 'player', text: `I submit my reading: ${theory}` });
 if (supported.length === 4) { s.revelationFound = true; s.proximity = 100; s.log.push({ kind: 'system', text: `REVELATION — ${s.revelation.truth}` }, { kind: 'narration', text: 'Seal, object, destination, vow: the four witnesses agree. The black stain opens like an eye. Your father’s disappearance was not an accident. Beyond this answer, another chapter waits.' }); }
 else s.log.push({ kind: 'narration', text: `${supported.length} of four claims are supported by pinned witnesses. The reading remains unproven. Revisit your evidence; a plausible story is not yet a revelation.` });
 return s;
}
