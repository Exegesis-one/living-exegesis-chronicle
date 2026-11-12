// The two generators joined: a whole telos seed for a world is a pair of KINDS of people (kind-seeds.ts)
// and a STORY (narrative-grammar.ts) told about the first kind, whose actants are those kinds. The
// story is checked against that kind's OWN body and birth, not a world-wide default, so two kinds in
// one world can stand on opposite poles of the same opposition (one hears, one sees) and the story
// differs with who it is about. The second kind is the opponent actant: it brings the contrary.
// Standalone; wired into nothing. Same caveats on sources as narrative-grammar.ts.
import { fillFree } from '../free-attributes';
import { generateSeed, historyOf, type GeneratedSeed, type History } from './narrative-grammar';
import { generateKindScenario, joinKinds, type Join, type JoinedKind } from './kind-seeds';

export interface WorldSeed { id: string; kinds: Join; story: GeneratedSeed; subject: string; opponentKind: string; statement: string; revisions: string[] }

/** The history as one kind of people lives it: its own body and its own birth. */
export function historyForKind(h: History, k: JoinedKind): History {
  const free = fillFree(h.worldSeed, undefined, { world: h.world, body: k.body, pav: h.pav }, { birth: k.birth.value }, ['birth']);
  return { ...h, body: k.body, free };
}
export function generateWorldSeed(worldSeed: number, index: number, h: History = historyOf(worldSeed)): WorldSeed {
  const kinds = joinKinds(h, generateKindScenario(worldSeed, index));
  const [A, B] = kinds.kinds as [JoinedKind, JoinedKind];
  const story = generateSeed(historyForKind(h, A), index);
  const told = story.statement.replace(/\bthe people\b/g, A.name).replace(/Set against it is/, `Set against it by ${B.name} is`);
  return { id: `${worldSeed}:${index}`, kinds, story, subject: A.name, opponentKind: B.name, statement: `${kinds.statement} ${told}`,
    revisions: [...kinds.revisions, ...story.revisions.map(r => `story: ${r}`)] };
}
export function renderWorldSeed(w: WorldSeed): string {
  return [`WORLD SEED ${w.id}`, `  ${w.statement}`, `  subject: ${w.subject}; opponent: ${w.opponentKind}; story shape ${w.story.shape}, ${w.story.reachable}`,
    ...(w.revisions.length ? ['  REVISED:', ...w.revisions.map(r => `    ${r}`)] : ['  held as written'])].join('\n');
}
