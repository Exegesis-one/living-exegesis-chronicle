import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_ENV,
  POPTRACE,
  TUNE,
  parseTreeCheckpoint,
  resumeTree,
  runTree,
  serializeTreeCheckpoint,
} from "../lib/tree-of-life";

const originalTuning = { ...TUNE };

describe("tree-of-life checkpoints", () => {
  beforeEach(() => {
    Object.assign(TUNE, originalTuning);
    POPTRACE.on = false;
    POPTRACE.rows.clear();
  });

  it("resumes identically to an uninterrupted run after JSON serialization", () => {
    const uninterrupted = runTree(DEFAULT_ENV, 23, 120, true);
    const paused = runTree(DEFAULT_ENV, 23, 120, true, undefined, { checkpointAt: 47 });
    expect(paused.completedEpochs).toBe(47);
    expect(paused.checkpoint).toBeDefined();

    const serialized = serializeTreeCheckpoint(paused.checkpoint!);
    const restored = parseTreeCheckpoint(serialized);
    expect(resumeTree(restored)).toEqual(uninterrupted);
  });

  it("can pause repeatedly without changing the final trajectory", () => {
    const first = runTree(DEFAULT_ENV, 91, 150, false, undefined, { checkpointAt: 41 }).checkpoint!;
    const second = resumeTree(first, { checkpointAt: 103 }).checkpoint!;
    const direct = runTree(DEFAULT_ENV, 91, 150, false, undefined, {
      checkpointAt: 103,
    }).checkpoint!;

    expect(second.currentEpoch).toBe(103);
    expect(second).toEqual(direct);
    expect(resumeTree(second)).toEqual(runTree(DEFAULT_ENV, 91, 150, false));
  });

  it("isolates branches and applies explicit environment and tuning overrides", () => {
    const checkpoint = runTree(DEFAULT_ENV, 37, 100, true, undefined, {
      checkpointAt: 50,
    }).checkpoint!;
    const before = serializeTreeCheckpoint(checkpoint);

    const controlA = resumeTree(checkpoint);
    const controlB = resumeTree(checkpoint);
    const intervention = resumeTree(checkpoint, {
      envOverrides: { seasonNoise: 0.1 },
      tuneOverrides: { gape: 0.7 },
    });

    expect(controlA).toEqual(controlB);
    expect(intervention.env.seasonNoise).toBe(0.1);
    expect(serializeTreeCheckpoint(checkpoint)).toBe(before);
    expect(TUNE.gape).toBe(originalTuning.gape);
  });

  it("rejects unsupported and malformed checkpoints", () => {
    const checkpoint = runTree(DEFAULT_ENV, 52, 80, false, undefined, {
      checkpointAt: 30,
    }).checkpoint!;
    const unsupported = { ...checkpoint, version: 2 };
    const malformed = { ...checkpoint, field: [0] };

    expect(() => parseTreeCheckpoint(JSON.stringify(unsupported))).toThrow(
      "unsupported schema version",
    );
    expect(() => serializeTreeCheckpoint(malformed)).toThrow("invalid environment arrays");
  });
});
