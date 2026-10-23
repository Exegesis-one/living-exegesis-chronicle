import type { Passage } from './library';

export interface Deduction { agent: string; relic: string; site: string; motive: string }
export interface Evidence { id: string; aspect: keyof Deduction; value: string; fact: string; passage: Passage }

export const STAT_KEYS = [
  "trust", "fear", "ambition", "loyalty", "knowledge", "corruption", "curiosity", "spiritual",
] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export type Stats = Record<StatKey, number>;

export interface Character {
  name: string;
  kind: "character" | "statue";
  role: string;
  traits: string[];
  belief: string;
  goal: string;
  secret: string;
  contradiction: string;
  memories: string[];
  condition: string;
  knows: string;
  doesNotKnow: string;
  relationship: string;
  bias: string;
  theory: string;
  stats: Stats;
  history: Stats[];
}

export interface Place {
  name: string;
  scale: "region" | "city" | "building";
  type: string;
  description: string;
  history: string;
  occupants: string;
  secret: string;
  x: number;
  y: number;
  parent: string | null;
  discoveredTurn: number;
}

export interface LogEntry {
  kind: "narration" | "player" | "passage" | "system";
  text: string;
  cite?: string;
}

export interface Revelation { type: string; truth: string; clues: string[] }

export interface GameState {
  version: 2;
  seed: number;
  evidence: Evidence[];
  pinned: string[];
  mystery: { solution: Deduction; options: Record<keyof Deduction, string[]> } | null;
  campaign: string;
  worldName: string;
  protagonist: string;
  chapter: number;
  chapterTitle: string;
  turn: number;
  revelation: Revelation;
  revelationFound: boolean;
  proximity: number;
  currentLocation: string;
  characters: Character[];
  places: Place[];
  knownFacts: string[];
  falseTheories: string[];
  playerTheories: string[];
  annotations: { cite: string; text: string; note: string }[];
  consequences: string[];
  transformation: string | null;
  suggestions: string[];
  log: LogEntry[];
  pastRevelations: { chapter: number; title: string; truth: string }[];
}
