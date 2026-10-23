import type { GMOutput } from "./ai/gm.server";
import { STAT_KEYS, type Character, type GameState, type Stats } from "./game-types";
import { drawPassages, type Passage } from "./library";

export const SAVE_KEY = "exegesis.save.v1";

export const CAMPAIGNS = {
  kormoraunt: {
    name: "Veins of Kormoraunt",
    premise:
      "Kormoraunt: a Japanese-inspired cliff city overlooking black waters. Rooftop gardens, living statues that speak (each remembers differently), fishermen guilds, underground art circles, hidden tunnels called the Veins, labyrinthine bureaucratic ministries, a culture of disguise and masks, and forgotten gods beneath the water. The protagonist's father has vanished; only a strange black stain remains on the floor of his workshop. Start the protagonist at the stain.",
  },
  random: {
    name: "An Unwritten World",
    premise:
      "No premise. Let the drawn passages alone decide the world, its continent, cities, cultures, species, religions, trade routes, factions and mythology. The protagonist wakes holding a single torn page.",
  },
} as const;
export type CampaignKey = keyof typeof CAMPAIGNS;

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(Number.isFinite(v) ? v : 50)));
const uniq = (a: string[]) => Array.from(new Set(a.filter(Boolean)));

export function emptyState(campaign: string): GameState {
  return {
    version: 1, campaign, worldName: "", protagonist: "", chapter: 0, chapterTitle: "", turn: 0,
    revelation: { type: "", truth: "", clues: [] }, revelationFound: false, proximity: 0,
    currentLocation: "", characters: [], places: [], knownFacts: [], falseTheories: [],
    playerTheories: [], annotations: [], consequences: [], transformation: null, suggestions: [],
    log: [], pastRevelations: [],
  };
}

export function applyGM(prev: GameState, out: GMOutput, passages: Passage[], action: string | null, genesis: boolean): GameState {
  const s: GameState = structuredClone(prev);
  if (genesis) {
    if (s.chapter > 0 && s.revelation.truth) s.pastRevelations.push({ chapter: s.chapter, title: s.chapterTitle, truth: s.revelation.truth });
    s.chapter += 1;
    s.revelationFound = false;
    s.proximity = 0;
    s.knownFacts = [];
    s.falseTheories = [];
    if (out.revelation) s.revelation = out.revelation;
    s.log.push({ kind: "system", text: `Chapter ${s.chapter} — ${out.chapterTitle}` });
  }
  s.turn += 1;
  s.worldName = out.worldName || s.worldName;
  s.protagonist = out.protagonist || s.protagonist;
  s.chapterTitle = out.chapterTitle || s.chapterTitle;
  for (const p of passages) s.log.push({ kind: "passage", text: p.text, cite: p.cite });
  if (action) s.log.push({ kind: "player", text: action });
  if (out.interpretation) s.log.push({ kind: "system", text: out.interpretation });
  s.log.push({ kind: "narration", text: out.narration });
  s.log = s.log.slice(-200);

  for (const c of out.characters) {
    const stats = Object.fromEntries(STAT_KEYS.map((k) => [k, clamp(c[k])])) as Stats;
    const existing = s.characters.find((x) => x.name.toLowerCase() === c.name.toLowerCase());
    if (existing) {
      Object.assign(existing, {
        kind: c.kind, role: c.role || existing.role, traits: c.traits.length ? c.traits : existing.traits,
        belief: c.belief || existing.belief, goal: c.goal || existing.goal, secret: c.secret || existing.secret,
        contradiction: c.contradiction || existing.contradiction, condition: c.condition || existing.condition,
        knows: c.knows || existing.knows, doesNotKnow: c.doesNotKnow || existing.doesNotKnow,
        relationship: c.relationship || existing.relationship, bias: c.bias || existing.bias,
        theory: c.theory || existing.theory,
      });
      if (c.newMemory) existing.memories = [...existing.memories, c.newMemory].slice(-8);
      existing.history = [...existing.history, existing.stats].slice(-12);
      existing.stats = stats;
    } else {
      const ch: Character = {
        name: c.name, kind: c.kind, role: c.role, traits: c.traits, belief: c.belief, goal: c.goal,
        secret: c.secret, contradiction: c.contradiction, memories: c.newMemory ? [c.newMemory] : [],
        condition: c.condition, knows: c.knows, doesNotKnow: c.doesNotKnow, relationship: c.relationship,
        bias: c.bias, theory: c.theory, stats, history: [],
      };
      s.characters.push(ch);
    }
  }

  for (const p of out.newPlaces) {
    if (s.places.some((x) => x.name.toLowerCase() === p.name.toLowerCase())) continue;
    s.places.push({ ...p, x: clamp(p.x), y: clamp(p.y), discoveredTurn: s.turn });
  }
  s.currentLocation = out.currentLocation || s.currentLocation;
  s.knownFacts = uniq([...s.knownFacts, ...out.newKnownFacts]);
  s.falseTheories = uniq([...s.falseTheories, ...out.newFalseTheories]);
  s.consequences = uniq([...s.consequences, ...out.consequences]).slice(-30);
  if (out.transformation) s.transformation = out.transformation;
  s.suggestions = out.suggestedActions.slice(0, 5);
  s.proximity = clamp(out.proximity);
  if (out.revelationDiscovered && !genesis) {
    s.revelationFound = true;
    s.proximity = 100;
    s.log.push({ kind: "system", text: `REVELATION — ${s.revelation.truth}` });
  }
  return s;
}

/** Condensed state the Exegete sees (includes the hidden revelation). */
export function serializeState(s: GameState): string {
  const recent = s.log.filter((l) => l.kind === "narration" || l.kind === "player").slice(-8)
    .map((l) => `${l.kind === "player" ? "PLAYER" : "NARRATOR"}: ${l.text}`).join("\n");
  return JSON.stringify({
    world: s.worldName, protagonist: s.protagonist, transformation: s.transformation,
    chapter: s.chapter, chapterTitle: s.chapterTitle, turn: s.turn,
    HIDDEN_REVELATION: s.revelation, proximity: s.proximity, currentLocation: s.currentLocation,
    characters: s.characters.map((c) => ({
      name: c.name, kind: c.kind, role: c.role, traits: c.traits, belief: c.belief, goal: c.goal,
      secret: c.secret, contradiction: c.contradiction, condition: c.condition, relationship: c.relationship,
      bias: c.bias, theory: c.theory, memories: c.memories.slice(-3), ...c.stats,
    })),
    places: s.places.map((p) => `${p.name} (${p.scale}, ${p.type}${p.parent ? `, in ${p.parent}` : ""})`),
    knownFacts: s.knownFacts, falseTheories: s.falseTheories, playerTheories: s.playerTheories,
    annotations: s.annotations.slice(-5), consequences: s.consequences,
    pastRevelations: s.pastRevelations,
  }) + `\nRECENT:\n${recent}`;
}

export function passagesFor(count: number) {
  return drawPassages(count, Math.floor(Math.random() * 1e9));
}
