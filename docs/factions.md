# Lasting factions (`FAC.on`, `src/lib/native-factions.ts`; needs `EDGE.on`; audit `EDGES=1 FAC=1`)

Request: factions larger, five of over 100 each.

**Constraint found first.** A faction of 100 alive at once needs ~500 alive. The world holds 20-65 (`CAP.scale` 40 ends at 8 alive: capacity is not the limit). Births come from one pairwise encounter per tick (`kinStep` is called once per conversation receipt, native-civilization.ts), so the birth rate does not grow with the population. About 430-530 are born in a whole run, so five factions of 100 cannot be reached even cumulatively without people belonging to several. Hence: lasting factions now, counted two ways (alive now, ever belonged); population scale-up as a separate step.

**Mechanisms (nothing assigned).**
- *Founding*: a sanction coalition (native-edges.ts) founds a faction round its best-regarded member, or swells the leader's own (Boehm 1999; Wolf 1966).
- *Joining*: an unsided adult joins the faction whose members at her place she holds in best regard, weighted up with size (bandwagon, Henrich & Gil-White 2001).
- *Descent*: a child takes a parent's side with prob .85 (Barth 1969).
- *Switching*: rarely, toward the faction held in better regard than one's own (+.15).
- *Fission*: a faction of 10+ alive in which >= 3 hold the leader in less regard than the rest of the faction break away under the one they hold highest (Kopytoff 1987; Bailey 1969).
- *Amalgamation*: factions whose leaders hold each other in regard > .3 merge, smaller into larger (Carneiro 1970).

**First results** (seeds 26 / 13, one run each, 40 steps):

| | founded | splits | merges | standing at end | ever >= 100 | ever >= 50 | sided alive |
|---|---|---|---|---|---|---|---|
| 26 | 20 | 12 | 16 | 4 | 1 (109) | 2 | 17/23 |
| 13 | 26 | 23 | 23 | 3 | 1 (161) | 2 | 17/25 |

Without fission (first pass): 8 founded / 3 standing (26), 3 / 1 (13: one faction of 194 ever, 17 alive). Fission makes churn (many splits and merges) and keeps 3-4 standing; the largest are 109-161 ever, 5-12 alive; the others 55-86 ever. Factions span 4-7 sites. Dead-end factions of under 12 remain. Not 5 x 100.

## Contacts scale with population (`SCALE.on`, `CONTACTS=<max> N0=<n>` in the audit)

One contact a tick means that each person is met less often as the place fills (contact rate 1/N per tick) while ageing and mortality run per tick, so births stay flat and the world plateaus at 20-65. `SCALE` (native-civilization.ts, default off): each tick holds `round(alive / N0)` contacts, at most `MAX` (the cost guard); the clock, ageing and ecology still run once per tick; contact ids and the actor rotation take a sub-index, and with the switch off the run is unchanged (sub 0, one contact).

Seed 26, `EDGES=1 FAC=1 CAPSCALE=40`, 40 steps, one run each:
- `N0=24, MAX=6`: no effect (needs 36+ alive to start; the world never got there): alive 10, born 342.
- `N0=6, MAX=8`: **alive 119 on 5 sites** (before: 20-65), born 380, 11 minutes and about 2.4 GB at its peak (the earlier runs took ~4 minutes). Factions standing 6: 188 ever / 46 alive, 42 / 18, 21 / 1, 17 / 15, then two under 15. 80 of 119 alive are sided.

So the population can be grown, and factions grow with it (the largest alive faction went from 5-12 to 46), but five of 100 alive needs ~500 alive, about 4x this, at a cost that already approaches the limit (the same flat memory that hangs seed 23). Next: where the memory goes (episodes, stories, posits per contact) before raising `MAX`; then a longer run to see whether population keeps growing toward capacity; one run, one seed, no claim of stability.

## Memory profile of the 100+ world and compaction of the dead (`COMPACT.on`, `src/lib/native-compact.ts`; audit `COMPACT=1 PROFILE=1`)

Seed 26, `EDGES=1 FAC=1 CONTACTS=8 N0=6 CAPSCALE=40`, 40 steps (one run): 304 people ever, 102 alive, 34,674 episodes, 274,470 inputs, heap 1.36 GB, rss 3.1 GB, ~330 MB as JSON. By field (JSON size):
- world: people 201 MB, descent 42, inputs 20, episodes 17, records 15, lifeEvents 15, ontology 7.
- people: **posits 84 MB, ledger 59, stories 36** (180 of 201), then mem 9, known 5.
Two thirds of the people are dead; their ledgers are never read again by anyone (to be confirmed).

`COMPACT` (default off): a person dead for 400+ ticks keeps her identity, kin, skills, edges, faction and bonds, but her posits, ledger, stories, known, expect, mem and reasons are emptied (counts kept in `folded`). First attempt deleted the fields and crashed (`Object.values(p.known)` in native-showing.ts, `known`/`stories` are required): the fields are now emptied, not deleted. With it on: 208 people compacted (65,508 posits, 103,096 stories, 480,101 ledger entries), people data 201 MB -> 8 MB in the run that stopped near tick 4,100; in the full-length run heap 1,363 MB -> 598 MB (-56%) and rss 3.1 -> 2.4 GB, alive 104, born 332.
**Not verified identical**: the audit stops by wall time, so the runs ended at different ticks (8,704 vs 9,216) and cannot be compared at the end. A fixed-tick comparison (same `ticks`, same alive/born/factions) is the check still owed; until then treat the switch as untested for equivalence.
Remaining weight (not yet touched): `descent` 42 MB, `inputs` 20 MB (274k entries; `inscribe` folds them only past INSCRIBE_AT), `episodes`, `records`, `lifeEvents`. Next: fixed-tick equivalence test, then fold the recent ledgers of the living (posits keep only the last K per holder), then chunked checkpoint and resume.

### Compaction equivalence check (fixed ticks)

Seed 26, same switches, 17 steps (12,800 ticks), one run each, run alone: **identical** with and without `COMPACT=1`: alive 104, born 547, died under 15y 178, factions (49 founded, 80 joined, 231 inherited, 366 switched, 41 merged, 45 split, 8 standing, 2 with 100+ ever), same edge and politics lines. So nothing living reads the long-dead's posits, ledgers or stories (the earlier difference was only the wall-time stop). Memory: people data posits 160 / ledger 110 / stories 66 MB -> 24 / 25 / 12 MB; heap 1,142 -> 817 MB; rss 4,960 -> 2,674 MB (-46%). Run in parallel with the uncompacted run, the uncompacted one was killed by the machine's shared memory limit; the compacted one finished. The living still carry about 3x the ledger data per head that the dead's would have; the next folds are the living's old posits and the `inputs`, `episodes`, `records` and `descent` weight, then chunked checkpoint and resume.

### Folding the living's repeated posits (`COMPACT.KEEP`, audit `KEEP=6`): not equivalent, little gain, left off

Living people hold ~47 posits each of which only ~9 are distinct (about + state): the same reading repeated, each with its own episode. `KEEP=6` keeps the first and last five of each repeat (90,597 dropped from 9,930 living). Fixed-tick check (seed 26, 12,800 ticks, same switches), against compaction of the dead alone: **not identical**: alive 101 vs 104, born 515 vs 547, died under 15y 160 vs 178, factions 25 founded / 4 standing vs 49 / 8. Something living reads the count of repeated readings (credence grows with repeats). Memory: heap 820 vs 817 MB, rss 2,491 vs 2,674 MB (-7%): the dead's compaction already took most of it, and the living's posits are no longer the main weight. Rejected as a default; `KEEP` stays 0. If repeats are ever to be folded, they must be folded into a count the readers use (`n` on one posit), not dropped; that needs those readers found first.

### MAX 12, 26 steps, compaction on: did not finish

`CONTACTS=12 N0=6 COMPACT=1`, seed 26, 26 steps (about 17,000 ticks): killed at my 56-minute limit, printing nothing past step 0 (progress is only printed with `EVERY=<n>`); rss was still climbing, 1.9 -> 2.9 GB over the last 45 minutes. So: no population number for MAX 12, and cost per tick rises faster than the population (MAX 8, 17 steps took ~12 minutes; MAX 12, 26 steps took over 56). A run this long needs the chunked checkpoint and resume, with `EVERY=1` progress, so that a killed or timed-out run loses one chunk and not everything. That is the next piece, not started.

## Checkpoint and resume (`scripts/ckpt.ts`, `scripts/run-long.sh`; audit `CKPT=<file> CKEVERY=<n> RESUME=<file> STOPAT=<n>`)

The world is saved as line-delimited JSON (one line per top-level field, long arrays in parts of 400, typed arrays tagged, written to `.tmp` then renamed) plus a `meta` line with the step count, the per-site faction cooldown (`edgeState()`) and the statistics objects. A killed run loses at most one chunk; `run-long.sh <seed> <steps> <chunk>` loops chunks, each in a fresh process, so memory is released between them.
**Equivalence (seed 26, 8 steps, EDGES FAC COMPACT)**: 4 steps + save + resume 4 steps is identical to 8 uninterrupted (49 alive, 142 born, 33 child deaths, same factions). Found on the way: (1) `flora.litter` holds typed arrays, which JSON turns into plain objects: now tagged and restored; (2) **`native-showing.ts` draws a random number only once its log holds 80 entries (`SHSTATS.log.length < 80 || r() < 0.01`), so reporting state changes the rng stream**: a resumed process with an empty log diverged (45 alive, not 49). The statistics objects are now saved and restored with the checkpoint (SHSTATS, ASTATS, SSTATS, JSTATS, ESTATS, FSTATS, PSTATS, CSTATS). Any other stats object that gates a random draw would do the same; this one test did not find another. A JSON round trip of the world after every step does not change a run, so shared references are not relied on. The 8-step world is 57 MB on disk.

### First large chunked run (seed 26, 40 steps, `CONTACTS=12 N0=6 CAPSCALE=40`, EDGES FAC COMPACT; `run-long.sh 26 40 4`)

Ten chunks of ~8-20 minutes each (total ~2.5 hours), peak rss 4.8 GB per chunk, one killed-and-fixed wrapper bug (the step count was parsed from the wrong `"done"`; fixed). 24,576 ticks.
- **Population: 160 alive** (peak 155 near the end; 83 at step 4, 131 at 12, 112-145 between; before: 20-65), **1,667 born** (3x), 612 died under 15; 4 sites. It plateaus at 110-160: with `MAX` 12 and 160 alive the world gets 12 contacts a tick against the 27 that `N0=6` asks for, so the cap, not the world, is holding it.
- **Factions: 151 founded, 19 standing, 3 with 100+ ever belonged, 4 with 50+**; sided 132 of 160 alive. Largest: 937 ever / **57 alive**, 6 sites (absorbed 3); then 134 / 6, 125 / **39**, 58 / 0, 49 / 4, 33 / 12. So not five of 100 alive: one of 57, one of 39, the rest under 15. Fission and merging churn is heavy (147 splits, 132 merges, 1,643 switches); the largest has absorbed rivals and is a majority-sized block, not one of several equals.
- Edges at scale: 20,168 acts, 18% seen, taken 974, 47 sanctions; **short-weighing the count in the common stock is again 52% of acts** (saturation spreads acts less in a big place because defences are copied slowly across 4 sites); corr(acts, repute) +0.39.
- Compaction folded 1,491 dead people (591,874 posits, 726,440 stories, 3.2M ledger entries); heap 1.1 GB, rss 3.7 GB at the end.
To see five of 100 alive: raise `MAX` (cost climbs faster than the population), or let the contact rate fall less steeply with place size; and give factions something that keeps the largest from absorbing the rest (the amalgamation rule merges any two whose leaders hold each other above .3).
