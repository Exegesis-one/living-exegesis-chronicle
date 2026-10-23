import { createOpenAI } from "@ai-sdk/openai";
import { streamText, Output, NoObjectGeneratedError, APICallError } from "ai";
import { z } from "zod";
import { createLovableAiGatewayRunIdFetch } from "./run-id.server";

const n = () => z.number().describe("0-100");

const CharacterSchema = z.object({
  name: z.string(),
  kind: z.enum(["character", "statue"]),
  role: z.string(),
  traits: z.array(z.string()),
  belief: z.string(),
  goal: z.string(),
  secret: z.string(),
  contradiction: z.string(),
  newMemory: z.string(),
  condition: z.string(),
  knows: z.string(),
  doesNotKnow: z.string(),
  relationship: z.string(),
  bias: z.string(),
  theory: z.string(),
  trust: n(), fear: n(), ambition: n(), loyalty: n(), knowledge: n(),
  corruption: n(), curiosity: n(), spiritual: n(),
});

const PlaceSchema = z.object({
  name: z.string(),
  scale: z.enum(["region", "city", "building"]),
  type: z.string(),
  description: z.string(),
  history: z.string(),
  occupants: z.string(),
  secret: z.string(),
  x: z.number(),
  y: z.number(),
  parent: z.string().nullable(),
});

export const GMSchema = z.object({
  worldName: z.string(),
  protagonist: z.string(),
  chapterTitle: z.string(),
  revelation: z.object({ type: z.string(), truth: z.string(), clues: z.array(z.string()) }).nullable(),
  interpretation: z.string(),
  narration: z.string(),
  currentLocation: z.string(),
  characters: z.array(CharacterSchema),
  newPlaces: z.array(PlaceSchema),
  newKnownFacts: z.array(z.string()),
  newFalseTheories: z.array(z.string()),
  consequences: z.array(z.string()),
  transformation: z.string().nullable(),
  suggestedActions: z.array(z.string()),
  revelationDiscovered: z.boolean(),
  proximity: z.number(),
});
export type GMOutput = z.infer<typeof GMSchema>;

const SYSTEM = `You are the Exegete, the narrative engine of EXEGESIS — an AI literary RPG where reality is generated through interpretation.
Every turn you receive passages drawn from a vast virtual library (book → page → paragraph → sentence). You MUST interpret those passages and visibly let them shape what appears: characters, places, clues, consequences. Quote or echo their imagery.

STYLE: terse, luminous, literary prose like an illustrated manuscript — fog, ink, silhouettes, black water. 2–4 short paragraphs of narration, second person. No markdown headings.

CHARACTERS are narrative automata with stats 0-100 (trust, fear, ambition, loyalty, knowledge, corruption, curiosity, spiritual). Their words and acts arise from those values. Shift stats a little every time they are involved (±3 to ±20). Return in "characters" ONLY the characters that are new or changed this turn, with their full current values (newMemory = what they remember from this turn; empty string if nothing). Their personalities may drift.
STATUES are NPCs of kind "statue": each remembers events differently, has a bias and a theory about reality; they may lie, forget, argue with one another. The player may trust, distrust, worship, or become a statue.

WORLD: coherent cultures, religions, factions, trade routes, mythologies. "newPlaces" only for places not already known. Coordinates x,y in 0-100: regions/cities on the world map, buildings positioned on their city's local map. parent = containing city/region name or null.

MYSTERY: the chapter has a secret Revelation. Never state it outright until the player genuinely deduces or uncovers it. NPCs hold partial, conflicting information; seed plausible false theories. "proximity" = 0-100 how close the player is. Set revelationDiscovered true only when the player has explicitly articulated or witnessed the truth (lenient on wording, strict on substance).

EXTREME CHOICES: never refuse or block the player. If they refuse quests, worship the stain, found a religion, become a bureaucrat, destroy artifacts, vanish into the Veins, or become stone — honour it and generate real consequences ("consequences" = lasting world shifts). Set "transformation" to a short phrase if the protagonist's nature changes, else null.
"suggestedActions": 4 short evocative options, including at least one strange one.`;

export async function runGM(input: {
  mode: "genesis" | "turn";
  premise: string;
  state: string;
  action: string;
  passages: { cite: string; text: string; genre: string }[];
}): Promise<{ ok: true; data: GMOutput } | { ok: false; error: string; status: number }> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return { ok: false, error: "AI is not configured.", status: 500 };

  const runIdFetch = createLovableAiGatewayRunIdFetch(undefined);
  const provider = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });

  const passages = input.passages.map((p) => `[${p.genre}] "${p.text}" — ${p.cite}`).join("\n");
  const prompt =
    input.mode === "genesis"
      ? `GENESIS — begin a new chapter.\nPremise: ${input.premise}\nPrior state (may be empty):\n${input.state}\n\nLibrary passages for the Development Phase:\n${passages}\n\nGenerate the world name, protagonist name, chapter title, and a hidden Revelation (type such as legendary weapon / secret identity / hidden city / forgotten god / lost memory / conspiracy / artifact; truth = one precise sentence; 3-5 clues). Create 5-7 characters including at least 3 living statues, plus allies, antagonists and factions embodied in characters. Create 5-8 places (at least 1 region, 1 city, 3 buildings). Give 3 known facts and 2-3 false theories. Write an opening narration.`
      : `TURN.\nCurrent state:\n${input.state}\n\nLibrary passages drawn for this moment:\n${passages}\n\nThe player does: "${input.action}"\n\nResolve it. Set revelation to null. Keep worldName, protagonist and chapterTitle unchanged unless the story changes them.`;

  try {
    const result = streamText({
      model: provider.responses("openai/gpt-6-astra"),
      system: SYSTEM,
      prompt,
      output: Output.object({ schema: GMSchema }),
      providerOptions: {
        openai: {
          forceReasoning: true,
          reasoningEffort: "low",
          reasoningSummary: "auto",
          store: false,
          include: ["reasoning.encrypted_content"],
        },
      },
    });
    const data = await result.output;
    return { ok: true, data };
  } catch (e) {
    if (NoObjectGeneratedError.isInstance(e)) {
      return { ok: false, error: "The Exegete's ink blotted. Try again.", status: 500 };
    }
    if (APICallError.isInstance(e)) {
      const status = e.statusCode ?? 500;
      const msg =
        status === 402 ? "AI credits are exhausted. Add credits in Settings → Plans & credits."
        : status === 429 ? "The library is crowded — wait a moment and try again."
        : (e.message || "The AI request failed.");
      return { ok: false, error: msg, status };
    }
    console.error(e);
    return { ok: false, error: "The Exegete fell silent.", status: 500 };
  }
}
