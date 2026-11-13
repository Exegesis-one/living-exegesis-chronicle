# Round 2: find out why rival camps share one settlement, then fix it

Probe first, fix second. The fix will be chosen from what the probe shows, not decided in advance.

## Step 1: the probe (read-only, nothing in the game changes)

A new probe test next to the survey harness, run on the six slow worlds (777, 11, 23, 2746, 3328, 3522), one world per process, in parallel. For each world at entry it prints:

1. **Practice overlap across settlements.** For every contested practice: which settlements perform it, how often each, and how many people at each site explain it.
2. **Where camp holders live.** For every school: each camp's holders grouped by settlement. This shows whether a world has 2+2 holders in one place, or 1+1 spread over several places (the suspected cause for seed 777).
3. **Where explanations are formed.** For every explanation a resident holds: whether the person they got it from lived at the same settlement or another one. Also counts of moves between settlements and exchanges between settlements during growth.
4. **Ground sameness.** For each pair of settlements that share a contested practice: their real site readings today (height, flow, moisture, nearness to sea or rock). This shows how much C2 is blocking C6 even once camps are spread out.

Output goes to a file of results, plus a one-page summary per world.

## Step 2: read the results against the three suspected causes

| If the probe shows | Cause | Smallest fix to try |
|---|---|---|
| Other settlements do the practice but never reach 2 holders | Too little practice elsewhere | A small nudge toward practices neighbours already do (shared material culture), never copying their explanations |
| Every explanation comes from someone at the same settlement | Disputes only happen within one site | Let encounters between settlements (trade, migration, shared harvest ground) start a dispute over a shared practice, with the coined explanation grounded in the speaker's own site |
| Holders are spread 1+1 over several sites (777) | Camps are counted per settlement | Count camp members across the whole world for C5, keep each holder's site for C6 |

More than one cause may hold. Each fix is tried alone, then together, with the same keep-or-undo rule as Round 1.

## Step 3: keep-or-undo

- Rerun all six slow worlds and the 40 fast worlds.
- Keep a fix only if the number of worlds passing C6 (or worlds with camps on different settlements, while C2 cannot yet be measured) goes up, and C1 and C5 do not get worse.
- Add a regression test pinning one world to camps in two settlements.
- Record faults in the trial log, worded exactly as before where they repeat; update the roadmap and write a round-2 report.

## Note on C6 and C2

C6 can only fully pass once settlements' ground actually differs (Round 3). So Round 2's success line is "camps stand at different settlements"; Round 3 then measures whether their ground differs.

## Technical details

- Probe file: `scripts/survey/round2.probe.test.ts`, run through the existing survey vitest config, using the environment-variable seed pattern already used by the survey probe.
- It reads `nativePhilosophy` / `theoriesOf` output and the native-civilization people/settlement data; it imports only, no edits.
- Guardrails unchanged: the world's starting conditions stay fixed, no invented evidence, offline and deterministic.
