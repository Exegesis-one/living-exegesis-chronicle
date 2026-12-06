import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import {
  ENV_KEYS,
  TUNE,
  resumeTree,
  runTree,
  serializeTreeCheckpoint,
  type TolEvent,
  type TolEnv,
  type TolResult,
  type TreeCheckpoint,
  type TreeCheckpointSpecies,
  type TreeTuning,
} from "../src/lib/tree-of-life";

interface BranchSpec {
  name: string;
  envOverrides?: Partial<TolEnv>;
  tuneOverrides?: Partial<TreeTuning>;
}

interface ExperimentSpec {
  name: string;
  protocol: { rung: string; hypothesis: string; primaryMeasure: string; persistenceRule: string };
  env: TolEnv;
  seed: number;
  epochs: number;
  checkpointAt: number;
  sampleAt?: number[];
  tuning?: Partial<TreeTuning>;
  branches: BranchSpec[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function numericOverrides<T extends object>(
  value: unknown,
  allowed: readonly string[],
  label: string,
): Partial<T> {
  if (value === undefined) return {};
  if (!isRecord(value)) throw new Error(`${label} must be an object`);
  const parsed: Record<string, number> = {};
  for (const [key, item] of Object.entries(value)) {
    if (!allowed.includes(key)) throw new Error(`${label} contains unknown key "${key}"`);
    if (typeof item !== "number" || !Number.isFinite(item))
      throw new Error(`${label}.${key} must be a finite number`);
    parsed[key] = item;
  }
  return parsed as Partial<T>;
}

function parseExperiment(value: unknown): ExperimentSpec {
  if (!isRecord(value)) throw new Error("Experiment input must be a JSON object");
  if (typeof value.name !== "string" || value.name.trim().length === 0)
    throw new Error("Experiment name is required");
  if (
    !isRecord(value.protocol) ||
    !["rung", "hypothesis", "primaryMeasure", "persistenceRule"].every(
      (key) => typeof value.protocol[key] === "string" && value.protocol[key].trim().length > 0,
    )
  )
    throw new Error(
      "Experiment protocol must define rung, hypothesis, primaryMeasure, and persistenceRule",
    );
  if (
    !isRecord(value.env) ||
    !ENV_KEYS.every((key) => typeof value.env[key] === "number" && Number.isFinite(value.env[key]))
  )
    throw new Error("Experiment env must contain every numeric environment field");
  if (
    "kill" in value.env &&
    value.env.kill !== undefined &&
    value.env.kill !== "pred" &&
    value.env.kill !== "par" &&
    value.env.kill !== "oxy"
  )
    throw new Error("Experiment env.kill is invalid");
  if (!Number.isInteger(value.seed)) throw new Error("Experiment seed must be an integer");
  if (!Number.isInteger(value.epochs) || Number(value.epochs) < 1)
    throw new Error("Experiment epochs must be a positive integer");
  if (
    !Number.isInteger(value.checkpointAt) ||
    Number(value.checkpointAt) < 1 ||
    Number(value.checkpointAt) >= Number(value.epochs)
  )
    throw new Error("checkpointAt must be an integer before the final epoch");
  if (
    value.sampleAt !== undefined &&
    (!Array.isArray(value.sampleAt) ||
      value.sampleAt.length === 0 ||
      !value.sampleAt.every(
        (epoch, index, epochs) =>
          Number.isInteger(epoch) &&
          Number(epoch) > Number(value.checkpointAt) &&
          Number(epoch) <= Number(value.epochs) &&
          (index === 0 || Number(epoch) > Number(epochs[index - 1])),
      ) ||
      Number(value.sampleAt[value.sampleAt.length - 1]) !== Number(value.epochs))
  )
    throw new Error("sampleAt must be strictly increasing after checkpointAt and end at epochs");
  if (!Array.isArray(value.branches) || value.branches.length === 0)
    throw new Error("At least one branch is required");

  const tuning = numericOverrides<TreeTuning>(value.tuning, Object.keys(TUNE), "tuning");
  const branches = value.branches.map((item, index): BranchSpec => {
    if (!isRecord(item) || typeof item.name !== "string" || item.name.trim().length === 0)
      throw new Error(`branches[${index}] requires a name`);
    let envOverrides: Partial<TolEnv> | undefined;
    if (item.envOverrides !== undefined) {
      if (!isRecord(item.envOverrides))
        throw new Error(`branches[${index}].envOverrides must be an object`);
      const allowedEnv = [...ENV_KEYS, "kill"];
      for (const [key, entry] of Object.entries(item.envOverrides)) {
        if (!allowedEnv.includes(key))
          throw new Error(`branches[${index}].envOverrides contains unknown key "${key}"`);
        if (key === "kill") {
          if (entry !== undefined && entry !== "pred" && entry !== "par" && entry !== "oxy")
            throw new Error(`branches[${index}].envOverrides.kill is invalid`);
        } else if (typeof entry !== "number" || !Number.isFinite(entry))
          throw new Error(`branches[${index}].envOverrides.${key} must be a finite number`);
      }
      envOverrides = item.envOverrides as Partial<TolEnv>;
    }
    return {
      name: item.name,
      envOverrides,
      tuneOverrides: numericOverrides<TreeTuning>(
        item.tuneOverrides,
        Object.keys(TUNE),
        `branches[${index}].tuneOverrides`,
      ),
    };
  });
  if (new Set(branches.map((branch) => branch.name)).size !== branches.length)
    throw new Error("Branch names must be unique");
  const control = branches.find((branch) => branch.name === "control");
  if (
    !control ||
    Object.keys(control.envOverrides ?? {}).length ||
    Object.keys(control.tuneOverrides ?? {}).length
  )
    throw new Error('A no-override "control" branch is required');

  return {
    name: value.name,
    protocol: {
      rung: value.protocol.rung as string,
      hypothesis: value.protocol.hypothesis as string,
      primaryMeasure: value.protocol.primaryMeasure as string,
      persistenceRule: value.protocol.persistenceRule as string,
    },
    env: value.env as TolEnv,
    seed: Number(value.seed),
    epochs: Number(value.epochs),
    checkpointAt: Number(value.checkpointAt),
    sampleAt: value.sampleAt as number[] | undefined,
    tuning,
    branches,
  };
}

function captureSnapshot(
  checkpoint: TreeCheckpoint,
  parts: TolResult["parts"],
  events: TolEvent[],
) {
  const liveSpecies = checkpoint.species.filter(
    (species): species is TreeCheckpointSpecies =>
      species !== null && species.alive && species.tot > 0.3,
  );
  const multicellularEvents = events.filter((event) => event.what === "multicellular");
  return {
    epoch: checkpoint.currentEpoch,
    parts,
    multicellularEvents,
    liveLineages: liveSpecies.map((species) => ({
      id: species.id,
      parent: species.parent,
      born: species.born,
      kind: species.kind,
      depth: species.depth,
      sym: species.sym,
      biomass: species.tot,
      traits: {
        auto: species.auto,
        chemo: species.chemo,
        het: species.het,
        pred: species.pred,
        par: species.par,
        ox: species.ox,
        cmp: species.cmp,
        mc: species.mc,
        mot: species.mot,
        def: species.def,
        size: species.size,
        niche: species.niche,
        tOpt: species.tOpt,
        tW: species.tW,
        gl: species.gl,
        sx: species.sx,
      },
    })),
  };
}

const [inputPath, outputPath] = process.argv.slice(2);
if (!inputPath || !outputPath)
  throw new Error("Usage: bun scripts/tree-checkpoint.ts <experiment.json> <output.json>");

const inputText = readFileSync(inputPath, "utf8");
const spec = parseExperiment(JSON.parse(inputText));
Object.assign(TUNE, spec.tuning);
const checkpointResult = runTree(spec.env, spec.seed, spec.epochs, true, undefined, {
  checkpointAt: spec.checkpointAt,
});
if (!checkpointResult.checkpoint)
  throw new Error("Simulator did not return the requested checkpoint");
const checkpoint = checkpointResult.checkpoint;
const serializedCheckpoint = serializeTreeCheckpoint(checkpoint);
const sourceHash = createHash("sha256")
  .update(readFileSync(new URL("../src/lib/tree-of-life.ts", import.meta.url)))
  .digest("hex");
const harnessHash = createHash("sha256")
  .update(readFileSync(new URL("./tree-checkpoint.ts", import.meta.url)))
  .digest("hex");
const initialSnapshot = spec.sampleAt
  ? captureSnapshot(checkpoint, checkpointResult.parts, checkpointResult.events)
  : undefined;

const report = {
  schemaVersion: 1,
  experiment: {
    name: spec.name,
    protocol: spec.protocol,
    seed: spec.seed,
    epochs: spec.epochs,
    checkpointAt: spec.checkpointAt,
    ...(spec.sampleAt ? { sampleAt: spec.sampleAt } : {}),
    env: spec.env,
    tuning: { ...TUNE },
    inputSha256: createHash("sha256").update(inputText).digest("hex"),
    engineSha256: sourceHash,
    harnessSha256: harnessHash,
    checkpointSha256: createHash("sha256").update(serializedCheckpoint).digest("hex"),
  },
  checkpoint,
  ...(initialSnapshot ? { initialSnapshot } : {}),
  branches: spec.branches.map((branch) => {
    let result: TolResult | undefined;
    let snapshots: ReturnType<typeof captureSnapshot>[] | undefined;
    if (spec.sampleAt) {
      let branchCheckpoint = checkpoint;
      let previousEventCount = checkpoint.events.length;
      snapshots = [];
      for (const epoch of spec.sampleAt) {
        result = resumeTree(branchCheckpoint, {
          checkpointAt: epoch,
          envOverrides: branch.envOverrides,
          tuneOverrides: branch.tuneOverrides,
        });
        if (!result.checkpoint)
          throw new Error(`Simulator did not return the requested checkpoint at epoch ${epoch}`);
        snapshots.push(
          captureSnapshot(result.checkpoint, result.parts, result.events.slice(previousEventCount)),
        );
        previousEventCount = result.events.length;
        branchCheckpoint = result.checkpoint;
      }
    } else {
      result = resumeTree(checkpoint, {
        envOverrides: branch.envOverrides,
        tuneOverrides: branch.tuneOverrides,
      });
    }
    if (!result) throw new Error(`Branch "${branch.name}" did not complete`);
    return {
      name: branch.name,
      interventions: { env: branch.envOverrides ?? {}, tuning: branch.tuneOverrides ?? {} },
      ...(snapshots ? { snapshots } : {}),
      outcome: {
        completedEpochs: result.completedEpochs,
        score: result.score,
        parts: result.parts,
        pressure: result.pressure,
        events: result.events,
        series: result.series,
        roster: result.roster,
        injected: result.injected,
      },
    };
  }),
};

writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(
  JSON.stringify({
    experiment: spec.name,
    checkpointSha256: report.experiment.checkpointSha256,
    branches: report.branches.map((branch) => ({
      name: branch.name,
      score: branch.outcome.score,
      parts: branch.outcome.parts,
    })),
  }),
);
